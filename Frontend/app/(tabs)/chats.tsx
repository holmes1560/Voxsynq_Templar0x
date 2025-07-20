import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, FlatList, Pressable, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { messageService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';

const ConversationItem = ({ item, currentUser, router }) => {
  if (!currentUser) return null; // Don't render if we don't know the current user yet

  const otherUser = item.senderId === currentUser.id
    ? { id: item.recipientId, name: item.recipientUsername }
    : { id: item.senderId, name: item.senderUsername };

  const openChat = () => {
    router.push({
      pathname: `/chat/${otherUser.id}`,
      params: { contactName: otherUser.name }
    });
  };

  return (
    <Pressable style={styles.itemContainer} onPress={openChat}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{otherUser.name.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.itemContent}>
        <View style={styles.itemHeader}>
          <Text style={styles.itemName}>{otherUser.name}</Text>
          <Text style={styles.itemTimestamp}>{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
        </View>
        <Text style={styles.itemPreview} numberOfLines={1}>{item.content}</Text>
      </View>
    </Pressable>
  );
};

const ChatsListScreen = () => {
  const router = useRouter();
  const { authData } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchConversations = async () => {
      // Guard clause: Wait until authData is available.
      if (!authData) return;

      try {
        setLoading(true);
        const convos = await messageService.getConversations();
        setConversations(convos);
      } catch (error) {
        console.error("Failed to fetch conversations", error);
      } finally {
        setLoading(false);
      }
    };

    fetchConversations();
  }, [authData]); // This effect now correctly depends on authData

  // If loading the auth state OR fetching conversations, show a spinner.
  if (loading || !authData) {
    return <ActivityIndicator style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }} size="large" />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Chats</Text>
      </View>
      <FlatList
        data={conversations}
        renderItem={({ item }) => <ConversationItem item={item} currentUser={authData.user} router={router} />}
        keyExtractor={(item) => item.id.toString()}
        ListEmptyComponent={<View style={{ flex: 1, justifyContent: 'center', alignItems: 'center'}}><Text style={styles.emptyText}>No chats yet. Start a conversation!</Text></View>}
      />
    </SafeAreaView>
  );
};

// Styles remain the same
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  itemContainer: { flexDirection: 'row', padding: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', alignItems: 'center' },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center', marginRight: 15 },
  avatarText: { fontSize: 20, color: '#666' },
  itemContent: { flex: 1 },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  itemName: { fontSize: 16, fontWeight: 'bold' },
  itemTimestamp: { fontSize: 12, color: '#888' },
  itemPreview: { color: '#666' },
  emptyText: { textAlign: 'center', marginTop: 50, color: '#888' },
});


export default ChatsListScreen;