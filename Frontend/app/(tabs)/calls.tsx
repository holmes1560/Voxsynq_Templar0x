import Avatar from '@/components/Avatar';
import { useAuth } from '@/context/AuthContext';
import { useCallSignal } from '@/context/CallSignalContext';
import { useEndedCall } from '@/context/EndedCallContext';
import { callService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
    Animated,
    Easing,
    FlatList,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    View
} from 'react-native';

// Using a slightly modified HighlightedText component locally for simplicity.
const HighlightedText = ({ text = '', highlight = '' }: { text: string, highlight: string }) => {
  if (!highlight.trim()) {
    return text; // Return text directly, not wrapped in <Text>
  }
  const regex = new RegExp(`(${highlight})`, 'gi');
  const parts = text.split(regex);
  return (
    <Text>
      {parts.map((part, i) =>
        part.toLowerCase() === highlight.toLowerCase() ? (
          <Text key={i} style={styles.highlighted}>{part}</Text>
        ) : (
          part
        )
      )}
    </Text>
  );
};

const CallsScreen = () => {
  const [searchText, setSearchText] = useState<string>('');
  const [isSearchVisible, setIsSearchVisible] = useState<boolean>(false);
  const [callHistory, setCallHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [optimisticCalls, setOptimisticCalls] = useState<any[]>([]);
  const { authData } = useAuth();
  const router = useRouter();
  const params = useLocalSearchParams();
  const { sendCallSignal } = useCallSignal();
  const endedCallContext = useEndedCall();
  const [activeFilter, setActiveFilter] = useState('all');
  const filterAnim = React.useRef(new Animated.Value(0)).current; // 0 for 'all', 1 for 'missed'
  const listOpacity = React.useRef(new Animated.Value(1)).current;

  // Handle initial filter from URL parameters
  useEffect(() => {
    const filterFromParams = params.filter as string;
    if (filterFromParams && (filterFromParams === 'missed' || filterFromParams === 'all')) {
      setActiveFilter(filterFromParams);
      animateFilter(filterFromParams === 'missed');
    }
  }, [params.filter]);

  // Animate filter indicator
  const animateFilter = (toMissed: boolean) => {
    Animated.timing(filterAnim, {
      toValue: toMissed ? 1 : 0,
      duration: 250,
      useNativeDriver: false,
      easing: Easing.out(Easing.ease),
    }).start();
  };

  // Animate list fade
  const animateList = (cb: () => void) => {
    Animated.timing(listOpacity, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      cb();
      Animated.timing(listOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }).start();
    });
  };

  const handleFilterChange = (filter: string) => {
    if (filter === activeFilter) return;
    animateFilter(filter === 'missed');
    animateList(() => setActiveFilter(filter));
  };

  useEffect(() => {
    const loadCallHistory = async () => {
      if (!authData?.user?.id) return;
      
      try {
        setLoading(true);
        const data = await callService.getCallHistory(authData.user.id);
        setCallHistory(data);
      } catch (error) {
        console.error('Error loading call history:', error);
      } finally {
        setLoading(false);
      }
    };

    loadCallHistory();
  }, [authData?.user?.id]);

  const getCallColor = (call: any) => {
    if (!authData?.user?.id) return '#666';
    return call.caller.id === authData.user.id ? '#007AFF' : '#4CAF50';
  };

  const handleCall = async (callee: any, type: 'VOICE' | 'VIDEO') => {
    if (!authData?.user?.id) return;
    
    try {
      const startedCall = await callService.startCall(authData.user.id, callee.id, type);
      sendCallSignal({
        type: 'CALL_OFFER',
        fromUserId: authData.user.id,
        toUserId: callee.id,
        callId: startedCall.id,
        fromUserName: authData.user.username,
        callType: type,
      });
      router.push({
        pathname: type === 'VIDEO' ? '/video-call-background' : '/call-background',
        params: {
          name: callee.username,
          avatar: '',
          callId: startedCall.id,
          toUserId: callee.id,
        },
      });
    } catch (e) {
      alert('Failed to start call');
    }
  };

  // Group consecutive calls (same user, type, direction, within 15 minutes)
  function groupCalls(calls: any[], userId: string | undefined) {
    if (!userId) return [];
    const grouped = [];
    const FIFTEEN_MIN = 15 * 60 * 1000;
    for (let i = 0; i < calls.length; i++) {
      const call = calls[i];
      const isOutgoing = call.caller.id === userId;
      const otherUser = isOutgoing ? call.callee : call.caller;
      const type = call.type;
      const direction = isOutgoing ? 'outgoing' : 'incoming';
      const status = call.status;
      const startTime = call.startTime ? new Date(String(call.startTime || '')).getTime() : 0;
      // Try to group with previous
      if (grouped.length > 0) {
        const prev = grouped[grouped.length - 1];
        const prevCall = prev.calls[0]; // Most recent call in group
        const prevIsOutgoing = prevCall.caller.id === userId;
        const prevOtherUser = prevIsOutgoing ? prevCall.callee : prevCall.caller;
        const prevType = prevCall.type;
        const prevDirection = prevIsOutgoing ? 'outgoing' : 'incoming';
        const prevStatus = prevCall.status;
        const prevStartTime = prevCall.startTime ? new Date(String(prevCall.startTime || '')).getTime() : 0;
        // Group if same user, type, direction, status, and within 15 min
        if (
          otherUser.id === prevOtherUser.id &&
          type === prevType &&
          direction === prevDirection &&
          status === prevStatus &&
          Math.abs(Number(prevStartTime) - Number(startTime)) <= FIFTEEN_MIN
        ) {
          prev.calls.push(call); // Add to group (oldest last)
          prev.count++;
          continue;
        }
      }
      // Start new group
      grouped.push({ calls: [call], count: 1 });
    }
    // For rendering, flatten to one call per group (the most recent), add count
    return grouped.map(group => ({ ...group.calls[0], count: group.count }));
  }

  // Optimistic update for outgoing call
  const addOptimisticOutgoingCall = (callee: any, type: any) => {
    const now = new Date();
    setOptimisticCalls(prev => [
      {
        id: 'temp-' + now.getTime(),
        caller: authData.user,
        callee,
        type,
        status: 'OUTGOING',
        startTime: now.toISOString(),
        count: 1,
        optimistic: true,
      },
      ...prev
    ]);
  };

  // Optimistic update for incoming call
  const addOptimisticIncomingCall = (caller: any, type: any) => {
    const now = new Date();
    setOptimisticCalls(prev => [
      {
        id: 'temp-' + now.getTime(),
        caller,
        callee: authData.user,
        type,
        status: 'INCOMING',
        startTime: now.toISOString(),
        count: 1,
        optimistic: true,
      },
      ...prev
    ]);
  };

  // Remove optimistic calls that have been replaced by real backend data
  useEffect(() => {
    if (!callHistory.length) return;
    setOptimisticCalls(prev => prev.filter(opt =>
      !callHistory.some(real => {
        // Match by startTime, type, and user ids (within 1 min)
        const realTime = real.startTime ? new Date(String(real.startTime || '')).getTime() : 0;
        const optTime = opt.startTime ? new Date(String(opt.startTime || '')).getTime() : 0;
        return (
          real.type === opt.type &&
          real.caller.id === opt.caller.id &&
          real.callee.id === opt.callee.id &&
          Math.abs(realTime - optTime) < 60000
        );
      })
    ));
  }, [callHistory]);

  // Patch outgoing call start to add optimistic entry
  const patchedStartCall = async (callee: any, type: any) => {
    if (!authData || !authData.user) return;
    addOptimisticOutgoingCall(callee, type);
    try {
      const startedCall = await callService.startCall(authData.user.id, callee.id, type);
      // The backend will update callHistory, which will remove the optimistic entry
      return startedCall;
    } catch (e) {
      // Optionally remove the optimistic entry on failure
      setOptimisticCalls(prev => prev.filter(opt => opt.callee.id !== callee.id || opt.type !== type));
      throw e;
    }
  };

  const CallHistoryItem = ({ call }: { call: any }) => {
    if (!authData || !authData.user) return null;
    const userId = Number(authData.user.id);
    const isOutgoing = Number(call.caller.id) === userId;
    const isReceiver = !isOutgoing;
    const callee = isOutgoing ? call.callee : call.caller;
    const calleeName = callee?.username ?? '';
    const calleeAvatar = callee?.profilePictureUrl ?? '';
    const isVideo = call.type === 'VIDEO';
    const isMissed = call.status === 'MISSED' && isReceiver;
    // Helper for icon
    const getDirectionOrMissedIcon = () => {
      if (isMissed) {
        // Use 'close-circle' as a fallback missed call icon
        return <Ionicons name="close-circle" size={16} color="#F44336" style={{ marginRight: 4 }} />;
      }
      // Outgoing/incoming arrow
      return (
        <Ionicons
          name={isOutgoing ? 'arrow-redo' : 'arrow-undo'}
          size={16}
          color="#888"
          style={{ marginRight: 4 }}
        />
      );
    };
    // Label
    const directionLabel = isMissed ? 'Missed' : isOutgoing ? 'Outgoing' : 'Incoming';
    const handleCall = async () => {
      try {
        const startedCall = await patchedStartCall(callee, isVideo ? 'VIDEO' : 'VOICE');
        sendCallSignal({
          type: 'CALL_OFFER',
          fromUserId: userId,
          toUserId: Number(callee.id),
          callId: startedCall.id,
          fromUserName: authData!.user!.username ?? '',
          ...(isVideo ? { callType: 'VIDEO' } : { callType: 'VOICE' }),
        });
        router.push({
          pathname: isVideo ? '/video-call-background' : '/call-background',
          params: {
            name: calleeName,
            avatar: calleeAvatar,
            callId: startedCall.id,
            toUserId: Number(callee.id),
          },
        });
      } catch (e) {
        alert('Failed to start call');
      }
    };
    const handleInfo = () => {
      // Pass the array of call IDs in this group
      const callIds = call.calls ? call.calls.map((c: any) => c.id) : [call.id];
      router.push({ pathname: '/call-info', params: { callIds: JSON.stringify(callIds) } });
    };
    return (
      <Pressable style={styles.callItem} onPress={handleCall}>
        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
          {/* Avatar */}
          <View style={{ marginRight: 12 }}>
            <Avatar imageUrl={calleeAvatar} name={calleeName} size={44} />
          </View>
          {/* Main content */}
          <View style={{ flex: 1, justifyContent: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={[styles.callName, isMissed && { color: '#F44336' }]} numberOfLines={1}>{calleeName}</Text>
              {call.count > 1 && (
                <View style={{ backgroundColor: '#007AFF', borderRadius: 10, marginLeft: 8, paddingHorizontal: 7, paddingVertical: 2 }}>
                  <Text style={{ color: '#fff', fontWeight: 'bold', fontSize: 13 }}>{call.count}</Text>
                </View>
              )}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
              {getDirectionOrMissedIcon()}
              <Ionicons
                name={isVideo ? 'videocam' : 'call'}
                size={16}
                color="#888"
                style={{ marginRight: 4 }}
              />
              <Text style={{ fontSize: 13, color: isMissed ? '#F44336' : '#888', fontWeight: isMissed ? 'bold' : 'normal' }}>{directionLabel}</Text>
            </View>
          </View>
          {/* Date/time */}
          <View style={{ minWidth: 70, alignItems: 'flex-end', justifyContent: 'center' }}>
            <Text style={{ fontSize: 13, color: '#888' }}>{call.startTime ? new Date(String(call.startTime || '')).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' }) : ''}</Text>
          </View>
          {/* Info icon at far right */}
          <Pressable onPress={handleInfo} style={{ marginLeft: 12, padding: 6, alignSelf: 'center' }}>
            <Ionicons name="information-circle-outline" size={20} color="#007AFF" />
          </Pressable>
        </View>
      </Pressable>
    );
  };

  function getDuration(start: string | undefined, end: string | undefined) {
    if (!start || !end) return '';
    const startDate = start ? new Date(String(start)) : null;
    const endDate = end ? new Date(String(end)) : null;
    if (!startDate || !endDate || isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return '';
    const diff = (endDate.getTime() - startDate.getTime()) / 1000;
    const min = Math.floor(diff / 60);
    const sec = Math.floor(diff % 60);
    return `${min}:${sec.toString().padStart(2, '0')}`;
  }

  // Filter logic adapted for just call history
  const filteredCallHistory = useMemo(() => {
      if (!authData || !authData.user) return [];
      let sorted = [...optimisticCalls, ...callHistory];
      sorted.sort((a, b) => {
        const aTime = a.startTime ? new Date(String(a.startTime || '')).getTime() : 0;
        const bTime = b.startTime ? new Date(String(b.startTime || '')).getTime() : 0;
        return bTime - aTime;
      }); // Latest first
      if (!searchText.trim()) return groupCalls(sorted, authData.user.id);
      const lowerSearch = searchText.toLowerCase();
      const filtered = sorted.filter(call => {
        const name = call.caller.id === authData.user.id ? call.callee.username : call.caller.username;
        return name.toLowerCase().includes(lowerSearch) ||
          (call.startTime && new Date(String(call.startTime || '')).toLocaleString().toLowerCase().includes(lowerSearch));
      });
      return groupCalls(filtered, authData.user.id);
  }, [searchText, callHistory, optimisticCalls, authData, authData.user]);

  // Filtered by missed if needed
  const filteredAndMissed = useMemo(() => {
    if (activeFilter === 'missed') {
      return filteredCallHistory.filter(call => call.status === 'MISSED');
    }
    return filteredCallHistory;
  }, [filteredCallHistory, activeFilter]);

  // Count missed calls for the filter badge
  const missedCount = filteredCallHistory.filter(call => call.status === 'MISSED').length;

  // Debug: log grouped calls
  useEffect(() => {
    console.log('Grouped calls:', filteredCallHistory);
  }, [filteredCallHistory]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Search Toggle */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Calls</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={() => setIsSearchVisible(!isSearchVisible)}>
            <Ionicons name="search" size={24} color="#007AFF" />
          </Pressable>
        </View>
      </View>

      {/* Filter Tabs */}
      <View style={{ alignItems: 'center', marginVertical: 8 }}>
        <View style={{ width: 248, height: 40, backgroundColor: '#f0f0f0', borderRadius: 20, flexDirection: 'row', alignItems: 'center', position: 'relative', overflow: 'hidden' }}>
          {/* Animated indicator */}
          <Animated.View
            style={{
              position: 'absolute',
              top: 4,
              left: 4,
              width: 120,
              height: 32,
              borderRadius: 16,
              backgroundColor: '#007AFF',
              transform: [{ translateX: filterAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 124] }) }],
              zIndex: 1,
            }}
          />
          {/* All filter */}
          <Pressable
            style={{ width: 120, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', zIndex: 2 }}
            onPress={() => handleFilterChange('all')}
          >
            <Text style={{ color: activeFilter === 'all' ? '#fff' : '#666', fontWeight: '600', fontSize: 16 }}>All</Text>
          </Pressable>
          {/* Missed filter */}
          <Pressable
            style={{ width: 120, height: 32, borderRadius: 16, justifyContent: 'center', alignItems: 'center', zIndex: 2, flexDirection: 'row' }}
            onPress={() => handleFilterChange('missed')}
          >
            <Text style={{ color: activeFilter === 'missed' ? '#fff' : '#666', fontWeight: '600', fontSize: 16 }}>Missed</Text>
            <View style={{
              backgroundColor: activeFilter === 'missed' ? '#fff' : '#F44336',
              borderRadius: 10,
              marginLeft: 6,
              paddingHorizontal: 6,
              paddingVertical: 1,
              minWidth: 18,
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <Text style={{ color: activeFilter === 'missed' ? '#F44336' : '#fff', fontWeight: 'bold', fontSize: 13 }}>{missedCount}</Text>
            </View>
          </Pressable>
        </View>
      </View>

      {/* Conditionally Rendered Search Bar */}
      {isSearchVisible && (
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#8e8e93" style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search call history..."
            value={searchText}
            onChangeText={setSearchText}
            autoFocus={true}
          />
        </View>
      )}

      {loading ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <Text>Loading...</Text>
        </View>
      ) : (
        <Animated.View style={{ flex: 1, opacity: listOpacity }}>
          <FlatList
              data={filteredAndMissed}
              renderItem={({ item }) => <CallHistoryItem call={item} />}
              keyExtractor={item => item.id.toString()}
              ListHeaderComponent={<Text style={styles.sectionTitle}>Recent</Text>}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
          />
        </Animated.View>
      )}
    </SafeAreaView>
  );
};

// --- KEPT & REFINED STYLES ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  headerActions: {
    flexDirection: 'row',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f2f5',
    borderRadius: 10,
    marginHorizontal: 16,
    marginTop: 10,
    paddingHorizontal: 10,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    paddingHorizontal: 16,
    paddingTop: 20,
    paddingBottom: 10,
    backgroundColor: '#f7f7f7'
  },
  callItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  callInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  callIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#f0f2f5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  callDetails: {
    flex: 1,
  },
  callName: {
    fontSize: 16,
    fontWeight: '600',
  },
  missedCall: {
    color: '#F44336',
  },
  callMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  callTime: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  callDuration: {
    fontSize: 14,
    color: '#666',
  },
  callBackButton: {
    padding: 8,
  },
  separator: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginLeft: 70
  },
  highlighted: {
    backgroundColor: 'yellow'
  }
});

export default CallsScreen;