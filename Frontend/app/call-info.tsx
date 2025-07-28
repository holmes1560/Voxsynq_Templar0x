import Avatar from '@/components/Avatar';
import { useAuth } from '@/context/AuthContext';
import { callService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';

const mockCalls = [
  // Example mock data for development
  {
    id: 1,
    caller: { id: 1, username: 'Mum 💕', profilePictureUrl: '' },
    callee: { id: 2, username: 'Me', profilePictureUrl: '' },
    type: 'VOICE',
    status: 'MISSED',
    startTime: '2024-07-28T10:00:00Z',
    endTime: '2024-07-28T10:00:30Z',
  },
  {
    id: 2,
    caller: { id: 1, username: 'Mum 💕', profilePictureUrl: '' },
    callee: { id: 2, username: 'Me', profilePictureUrl: '' },
    type: 'VOICE',
    status: 'CONNECTED',
    startTime: '2024-07-28T11:00:00Z',
    endTime: '2024-07-28T11:05:00Z',
  },
];

function getDuration(start: string, end: string) {
  if (!start || !end) return '';
  const startDate = new Date(start);
  const endDate = new Date(end);
  if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return '';
  const diff = (endDate.getTime() - startDate.getTime()) / 1000;
  const min = Math.floor(diff / 60);
  const sec = Math.floor(diff % 60);
  return `${min}:${sec.toString().padStart(2, '0')}`;
}

const statusColor = {
  MISSED: '#F44336',
  CONNECTED: '#4CAF50',
  DECLINED: '#888',
  NO_ANSWER: '#888',
  CANCELLED: '#888',
  ENDED: '#888',
};

const statusLabel = {
  MISSED: 'Missed',
  CONNECTED: 'Connected',
  DECLINED: 'Declined',
  NO_ANSWER: 'No Answer',
  CANCELLED: 'Cancelled',
  ENDED: 'Ended',
};

const CallInfoScreen = () => {
  const router = useRouter();
  const { groupId, contactId, callIds } = useLocalSearchParams();
  const { authData } = useAuth();
  const [calls, setCalls] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let id = contactId || groupId;
    if (!id && calls.length === 0) {
      setCalls(mockCalls);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    callService.getCallHistory(id as string)
      .then((data: any[]) => {
        // If callIds param is present, filter to only those calls
        let filtered = data;
        if (callIds) {
          try {
            const ids = JSON.parse(callIds);
            filtered = data.filter(call => ids.includes(call.id));
          } catch (e) {
            // fallback: show all
          }
        }
        setCalls(filtered);
        setLoading(false);
      })
      .catch((e) => {
        setError('Failed to load call history');
        setCalls(mockCalls);
        setLoading(false);
      });
  }, [contactId, groupId, callIds]);

  const contact = calls[0]?.caller || {};

  // Summary
  const summary = useMemo(() => {
    const counts: Record<string, number> = {};
    calls.forEach(call => {
      counts[call.status] = (counts[call.status] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([status, count]) => `${count} ${statusLabel[status as keyof typeof statusLabel]}`)
      .join(', ');
  }, [calls]);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={28} color="#007AFF" />
        </Pressable>
        <Text style={styles.headerTitle}>Call Info</Text>
      </View>
      {/* Contact photo and name */}
      <View style={styles.contactSection}>
        <Avatar imageUrl={contact.profilePictureUrl} name={contact.username} size={90} />
        <Text style={styles.contactName}>{contact.username}</Text>
      </View>
      {/* Summary */}
      <Text style={styles.summary}>{summary}</Text>
      {/* Call history list */}
      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 40 }} />
      ) : error ? (
        <Text style={{ color: '#F44336', textAlign: 'center', marginTop: 40 }}>{error}</Text>
      ) : (
        <FlatList
          data={calls}
          keyExtractor={item => item.id.toString()}
          style={{ flex: 1, width: '100%' }}
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 24 }}
          renderItem={({ item }) => {
            const isOutgoing = item.caller.id === authData?.user?.id;
            return (
              <View style={styles.callRow}>
                <Ionicons
                  name={item.type === 'VIDEO' ? 'videocam' : 'call'}
                  size={22}
                  color={statusColor[item.status] || '#888'}
                  style={{ marginRight: 12 }}
                />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '600', color: statusColor[item.status] || '#222' }}>
                    {statusLabel[item.status] || item.status} {isOutgoing ? 'Outgoing' : 'Incoming'}
                  </Text>
                  <Text style={{ color: '#888', fontSize: 13 }}>
                    {new Date(item.startTime).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}
                    {item.endTime && item.status === 'CONNECTED' ? `  •  ${getDuration(item.startTime, item.endTime)}` : ''}
                  </Text>
                </View>
              </View>
            );
          }}
          ListHeaderComponent={<Text style={styles.sectionTitle}>Details</Text>}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  backButton: {
    marginRight: 12,
    padding: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#222',
  },
  contactSection: {
    alignItems: 'center',
    marginTop: 24,
    marginBottom: 8,
  },
  contactName: {
    fontSize: 22,
    fontWeight: '600',
    color: '#007AFF',
    marginTop: 10,
  },
  summary: {
    textAlign: 'center',
    color: '#888',
    fontSize: 15,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#666',
    marginTop: 16,
    marginBottom: 8,
  },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  separator: {
    height: 1,
    backgroundColor: '#f0f0f0',
  },
});

export default CallInfoScreen; 