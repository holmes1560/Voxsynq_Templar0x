import { MoodRecommendationItem } from '@/components/home/MoodRecommendationItem';
import { useAuth } from '@/context/AuthContext';
import { useUnreadCount } from '@/hooks/useUnreadCount';
import { userService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Pressable,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    View
} from 'react-native';

interface QuickStatProps {
  title: string;
  value: string;
  icon: string;
  color: string;
  onPress: () => void;
}

const QuickStat: React.FC<QuickStatProps> = ({ title, value, icon, color, onPress }) => (
    <Pressable style={styles.statsCard} onPress={onPress}>
        <View style={[styles.statsIcon, { backgroundColor: `${color}20` }]}>
            <Ionicons name={icon as any} size={24} color={color} />
        </View>
        <Text style={styles.statsValue}>{value}</Text>
        <Text style={styles.statsTitle}>{title}</Text>
    </Pressable>
);

const HomeScreen = () => {
  const router = useRouter();
  const { authData } = useAuth();
  const { totalUnreadCount, loading: unreadLoading, refreshUnreadCount } = useUnreadCount();

  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const loadData = async () => {
      if (!authData?.user) return;
      try {
        setLoading(true);
        const onlineChatContacts = await userService.getOnlineChatContacts();
        setContacts(onlineChatContacts);
      } catch (err) { console.error("Failed to load home screen data", err); }
      finally { setLoading(false); }
    };
    loadData();
  }, [authData]);

  // Refresh unread count when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refreshUnreadCount();
    }, [refreshUnreadCount])
  );

  const onRefresh = useCallback(async () => {
      setIsRefreshing(true);
      if (!authData?.user) return;
      try {
        const onlineChatContacts = await userService.getOnlineChatContacts();
        setContacts(onlineChatContacts);
        // Also refresh unread count on pull-to-refresh
        await refreshUnreadCount();
      } catch (err) { console.error(err); }
      setIsRefreshing(false);
  }, [authData, refreshUnreadCount]);

  const handleSendMessage = (contactId: string, contactName: string) => {
    router.push({ pathname: `/chat/${contactId}` as any, params: { contactName } });
  };

  const handleOnlineContactClick = (contactId: string, contactName: string) => {
    if (contactId === 'new-chat') {
      router.push('/new-chat');
    } else if (contactId === 'browse-contacts') {
      router.push('/(tabs)/contacts');
    } else {
      router.push({ pathname: '/(tabs)/chats', params: { filter: 'online' } });
    }
  };

  const moodRecommendations = contacts.length > 0 
    ? contacts.slice(0, 2).map((user: any, index: number) => {
        const today = new Date();
        const dayOfWeek = today.toLocaleDateString('en-US', { weekday: 'long' });
        
        return {
          id: user.id.toString(),
          contact: user.username,
          contactId: user.id.toString(),
          type: 'message' as 'message' | 'call' | 'video',
          reason: index === 0 ? "They're online and active" : `You usually chat on ${dayOfWeek}s`,
          icon: index === 0 ? 'wifi' : 'calendar',
        };
      })
    : [
        {
          id: 'new-chat',
          contact: 'Start a new chat',
          contactId: 'new-chat',
          type: 'message' as 'message' | 'call' | 'video',
          reason: 'Connect with friends',
          icon: 'add-circle',
        },
        {
          id: 'browse-contacts',
          contact: 'Browse contacts',
          contactId: 'browse-contacts',
          type: 'message' as 'message' | 'call' | 'video',
          reason: 'Find people to chat with',
          icon: 'people',
        }
      ];

  // Get the display value for unread count
  const getUnreadDisplayValue = () => {
    if (unreadLoading) {
      return "...";
    }
    return totalUnreadCount.toString();
  };

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>VoxSynq</Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{ paddingBottom: 120 }} // Add padding to bottom
      >
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
          <View style={styles.statsContainer}>
            <QuickStat title="Missed Calls" value="0" icon="call" color="#F44336" onPress={() => router.push({ pathname: '/(tabs)/calls', params: { filter: 'missed' } })} />
            <QuickStat title="Unread" value={getUnreadDisplayValue()} icon="chatbubbles" color="#FF9800" onPress={() => router.push({ pathname: '/(tabs)/chats', params: { filter: 'unread' } })} />
            <QuickStat title="Online Friends" value={contacts.length.toString()} icon="people" color="#007AFF" onPress={() => router.push({ pathname: '/(tabs)/chats', params: { filter: 'online' } })} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Smart Suggestions</Text>
          {moodRecommendations.map((recommendation) => (
            <MoodRecommendationItem
                key={recommendation.id}
                recommendation={recommendation}
                onSendMessage={() => handleOnlineContactClick(recommendation.contactId, recommendation.contact)}
            />
          ))}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Upcoming Calls</Text>
          <Text style={styles.placeholderText}>No upcoming calls scheduled.</Text>
        </View>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Birthday Alerts</Text>
          <Text style={styles.placeholderText}>No birthdays today.</Text>
        </View>
      </ScrollView>

      {/* --- MOVED THE FAB CONTAINER HERE, OUTSIDE OF THE SCROLLVIEW --- */}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 15,
  },
  headerTitle: { fontSize: 28, fontWeight: 'bold' },
  section: { paddingHorizontal: 20, marginTop: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  statsContainer: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  statsCard: {
    flex: 1, backgroundColor: '#f0f4f8', borderRadius: 12, padding: 15,
    alignItems: 'center',
  },
  statsIcon: {
    width: 40, height: 40, borderRadius: 20,
    justifyContent: 'center', alignItems: 'center', marginBottom: 8,
  },
  statsValue: { fontSize: 20, fontWeight: 'bold', marginBottom: 4 },
  statsTitle: { fontSize: 12, color: '#666', textAlign: 'center' },
  placeholderText: {
    padding: 20, backgroundColor: '#f0f4f8', borderRadius: 12,
    textAlign: 'center', color: '#888'
  },
  // --- UPDATED STYLE FOR fabContainer ---
  fabContainer: {
    position: 'absolute', // This is the key to making it "float"
    bottom: 40, // Position from the bottom of the screen
    right: 20,   // Position from the right of the screen
    alignItems: 'center',
    gap: 15,
  },
  fab: {
      width: 56, height: 56, borderRadius: 28,
      justifyContent: 'center', alignItems: 'center',
      elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2},
      shadowOpacity: 0.2, shadowRadius: 4
  },
  fabCall: { backgroundColor: '#007AFF' },
  fabVideo: { backgroundColor: '#E91E63' },
});

export default HomeScreen;