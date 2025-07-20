import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  Pressable, TextInput, FlatList // <-- ADD IT HERE
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';

// Using a slightly modified HighlightedText component locally for simplicity.
const HighlightedText = ({ text = '', highlight = '' }) => {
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
  const [searchText, setSearchText] = useState('');
  const [isSearchVisible, setIsSearchVisible] = useState(false);

  // --- MOCK DATA: Kept from the new UI. This is our placeholder. ---
  // In the future, this data will be fetched from a backend API endpoint.
  const callHistory = [
    { id: 1, name: 'Templar', type: 'video', direction: 'incoming', time: '2 min ago', missed: false, duration: '15:30' },
    { id: 2, name: 'Abdul Wahab', type: 'audio', direction: 'outgoing', time: '1 hour ago', missed: false, duration: '8:45' },
    { id: 3, name: 'Riri', type: 'video', direction: 'incoming', time: '3 hours ago', missed: true, duration: '0:00' },
    { id: 4, name: 'Collins', type: 'audio', direction: 'outgoing', time: 'Yesterday', missed: false, duration: '12:20' },
  ];

  const getCallIconColor = (call) => {
    if (call.missed) return '#F44336';
    return call.direction === 'incoming' ? '#4CAF50' : '#007AFF';
  };

  const CallHistoryItem = ({ call }) => (
    <Pressable style={styles.callItem}>
      <View style={styles.callInfo}>
        <View style={styles.callIconContainer}>
          <MaterialIcons
            name={call.direction === 'incoming' ? 'call-received' : 'call-made'}
            size={20}
            color={getCallIconColor(call)}
          />
        </View>
        <View style={styles.callDetails}>
          <Text style={[styles.callName, call.missed && styles.missedCall]}>
            <HighlightedText text={call.name} highlight={searchText} />
          </Text>
          <View style={styles.callMeta}>
            <Ionicons
              name={call.type === 'video' ? 'videocam' : 'call'}
              size={14}
              color="#666"
            />
            <Text style={styles.callTime}><HighlightedText text={call.time} highlight={searchText} /></Text>
            {!call.missed && <Text style={styles.callDuration}> • {call.duration}</Text>}
          </View>
        </View>
      </View>
      <Pressable style={styles.callBackButton} onPress={() => alert(`Calling back ${call.name}...`)}>
        <Ionicons name="call" size={22} color="#007AFF" />
      </Pressable>
    </Pressable>
  );

  // Filter logic adapted for just call history
  const filteredCallHistory = useMemo(() => {
      if (!searchText.trim()) return callHistory;
      const lowerSearch = searchText.toLowerCase();
      return callHistory.filter(call =>
        call.name.toLowerCase().includes(lowerSearch) ||
        call.time.toLowerCase().includes(lowerSearch)
      );
  }, [searchText, callHistory]);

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

      {/* Since we are not fetching data, we can use a FlatList directly.
          We also remove the "Recent Activity" section for now to keep the focus on call history. */}
      <FlatList
          data={filteredCallHistory}
          renderItem={({ item }) => <CallHistoryItem call={item} />}
          keyExtractor={item => item.id.toString()}
          ListHeaderComponent={<Text style={styles.sectionTitle}>Recent</Text>}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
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
    justifyContent: 'space-between',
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