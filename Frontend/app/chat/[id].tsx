import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TextInput, Pressable, FlatList, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { messageService } from '@/services/api';
import { useWebSocket } from '@/services/useWebSocket';

const ChatScreen = () => {
  const router = useRouter();
  const { authData } = useAuth();

  const { id: contactId, contactName } = useLocalSearchParams<{ id: string, contactName: string }>();

  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');

  const onMessageReceived = useCallback((newMessage: any) => {
    // This is the callback that runs when the WebSocket hook receives a new message.
    setMessages(previousMessages => {
        // De-duplication logic to handle our "optimistic" message
        const isOptimisticDuplicate =
            newMessage.senderId === Number(authData?.user?.id) &&
            previousMessages.some(msg => msg.id.toString().startsWith('temp-') && msg.content === newMessage.content);

        if (isOptimisticDuplicate) {
            // Replace the temporary message with the real one from the server
            return previousMessages.map(msg =>
                (msg.id.toString().startsWith('temp-') && msg.content === newMessage.content) ? newMessage : msg
            );
        } else {
            // It's a message from the other person, add it to the top.
            return [newMessage, ...previousMessages];
        }
    });
  }, [authData]);

  // The hook is initialized, but its internal useEffect will wait for `authData`.
  const { isConnected, sendMessage } = useWebSocket(onMessageReceived);

  // This effect fetches the initial chat history from the backend.
  useEffect(() => {
    // **GUARD CLAUSE:** Only run if we have both the contact's ID and our own auth data.
    if (contactId && authData) {
      setLoading(true);
      messageService.getChatHistory(Number(contactId))
        .then(history => {
          setMessages(history.reverse());
        })
        .catch(err => console.error("Failed to fetch history:", err))
        .finally(() => setLoading(false));
    }
  }, [contactId, authData]); // Re-run if either of these changes.

  const onSend = () => {
    // Guard against sending without necessary info.
    if (text.trim().length === 0 || !contactId || !contactName || !authData?.user) {
      return;
    }

    const optimisticMessage = {
      id: `temp-${Date.now()}`,
      content: text,
      senderId: Number(authData.user.id),
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [optimisticMessage, ...prev]);

    sendMessage({
      content: text,
      recipientId: contactId,
      recipientUsername: contactName,
    });

    setText('');
  };

  const renderMessage = ({ item }) => {
    const isMyMessage = item.senderId === Number(authData?.user?.id);
    return (
      <View style={[styles.messageContainer, isMyMessage ? styles.myMessage : styles.otherMessage]}>
        <Text style={[styles.messageText, isMyMessage ? styles.myMessageText : styles.otherMessageText]}>
          {item.content}
        </Text>
        <Text style={[styles.messageTime, isMyMessage ? styles.myMessageText : styles.otherMessageText]}>
          {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </Text>
      </View>
    );
  };

  // **GUARD RENDER:** While `authData` is still being loaded from our context,
  // we show a loading indicator. This prevents the WebSocket hook from running too early.
  if (!authData) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator style={{ flex: 1 }} size="large" color="#007AFF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#2196F3" />
        </Pressable>
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{contactName || 'Chat'}</Text>
          <Text style={isConnected ? styles.contactStatus : styles.statusOffline}>
            {isConnected ? 'Online' : 'Connecting...'}
          </Text>
        </View>
        <View style={styles.callButtons} />
      </View>

      {loading ? (
        <ActivityIndicator style={{ flex: 1 }} color="#007AFF" />
      ) : (
        <FlatList
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id?.toString()}
          style={styles.messagesList}
          inverted
        />
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={90}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.textInput}
            value={text}
            onChangeText={setText}
            placeholder="Type a message..."
            placeholderTextColor="#999" />
          <Pressable style={styles.sendButton} onPress={onSend} disabled={!isConnected}>
            <Ionicons name="send" size={20} color="#fff" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f0f4f8' },
    header: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', paddingHorizontal: 15, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#e0e0e0' },
    backButton: { marginRight: 10, padding: 5 },
    contactInfo: { flex: 1 },
    contactName: { fontSize: 18, fontWeight: 'bold', color: '#333' },
    contactStatus: { fontSize: 14, color: '#4CAF50', marginTop: 2 },
    statusOffline: { fontSize: 14, color: '#F44336', marginTop: 2 },
    callButtons: { width: 50 },
    messagesList: { flex: 1, paddingHorizontal: 10 },
    messageContainer: { maxWidth: '80%', marginVertical: 5, padding: 12, borderRadius: 18, },
    myMessage: { backgroundColor: '#007AFF', alignSelf: 'flex-end', borderBottomRightRadius: 4 },
    otherMessage: { backgroundColor: '#fff', alignSelf: 'flex-start', borderBottomLeftRadius: 4, borderWidth: 1, borderColor: '#e5e5e5' },
    messageText: { fontSize: 16, color: '#000' },
    myMessageText: { color: '#fff' },
    otherMessageText: { color: '#000' },
    messageTime: { fontSize: 10, alignSelf: 'flex-end', marginTop: 4, opacity: 0.7 },
    inputRow: { flexDirection: 'row', alignItems: 'center', padding: 8, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#e0e0e0' },
    textInput: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 20, paddingHorizontal: 15, paddingVertical: 10, fontSize: 16, backgroundColor: '#f9f9f9' },
    sendButton: { marginLeft: 10, backgroundColor: '#007AFF', width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center' },
});

export default ChatScreen;