import StatusIndicator from '@/components/StatusIndicator';
import { useAuth } from '@/context/AuthContext';
import { fileService, messageService } from '@/services/api';
import { useWebSocket } from '@/services/useWebSocket';
import { useActionSheet } from '@expo/react-native-action-sheet';
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Image,
    KeyboardAvoidingView, Platform,
    Pressable,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    View
} from "react-native";
import ImageViewing from 'react-native-image-viewing';

type ChatMessage = any;

const ChatDetailScreen = () => {
  const router = useRouter();
  const { authData } = useAuth();

  const { id: contactId, contactName } = useLocalSearchParams<{ id: string, contactName: string }>();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [inputText, setInputText] = useState("");
  const [isUploading, setIsUploading] = useState(false);

  const { showActionSheetWithOptions } = useActionSheet();
  const [visible, setIsVisible] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  const onMessageReceived = useCallback((newMessage: ChatMessage) => {
    setMessages(previousMessages => {
        const isOptimisticDuplicate =
            newMessage.senderId === Number(authData?.user?.id) &&
            previousMessages.some(msg => msg.id.toString().startsWith('temp-') && msg.content === newMessage.content);

        if (isOptimisticDuplicate) {
            return previousMessages.map(msg =>
                (msg.id.toString().startsWith('temp-') && msg.content === newMessage.content) ? newMessage : msg
            );
        } else {
            return [newMessage, ...previousMessages];
        }
    });
  }, [authData]);

  const { isConnected, sendMessage: sendWsMessage } = useWebSocket(onMessageReceived);

  useEffect(() => {
    if (contactId && authData) {
      setLoadingHistory(true);
      messageService.getChatHistory(Number(contactId))
        .then(history => { setMessages(history.reverse()); })
        .catch(err => console.error("Failed to fetch history:", err))
        .finally(() => setLoadingHistory(false));
    }
  }, [contactId, authData]);

  const sendMessage = () => {
    if (inputText.trim().length === 0 || !contactId || !contactName || !authData?.user) {
      return;
    }

    const optimisticMessage = {
      id: `temp-${Date.now()}`,
      content: inputText,
      senderId: Number(authData.user.id),
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [optimisticMessage, ...prev]);

    sendWsMessage({
      content: inputText,
      recipientId: contactId,
      recipientUsername: contactName,
    });

    setInputText('');
  };

  const handleVoiceNote = () => Alert.alert("Feature Coming Soon", "Voice messaging is under development.");
  const handleImageSelection = () => {
    const options = ['Take Photo', 'Choose from Gallery', 'Cancel'];
    const cancelButtonIndex = 2;
    showActionSheetWithOptions(
      {
        options,
        cancelButtonIndex,
      },
      async (buttonIndex) => {
        if (!authData?.user) return;
        if (buttonIndex === 0) {
          // Take Photo
          const { status } = await ImagePicker.requestCameraPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Camera permissions are required.');
            return;
          }
          const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.8,
          });
          if (!result.canceled && result.assets[0]) {
            handleImageUpload(result.assets[0].uri);
          }
        } else if (buttonIndex === 1) {
          // Choose from Gallery
          const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
          if (status !== 'granted') {
            Alert.alert('Permission Denied', 'Camera roll permissions are required.');
            return;
          }
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
          });
          if (!result.canceled && result.assets[0]) {
            handleImageUpload(result.assets[0].uri);
          }
        }
      }
    );
  };

  const handleImageUpload = async (selectedImageUri: string) => {
    const optimisticMessage = {
      id: `temp-img-${Date.now()}`,
      imageUrl: selectedImageUri,
      content: null,
      senderId: Number(authData?.user?.id),
      timestamp: new Date().toISOString(),
    };
    setMessages(prev => [optimisticMessage, ...prev]);
    setIsUploading(true);
    try {
      const uploadedUrl = await fileService.upload(selectedImageUri);
      sendWsMessage({
        content: null,
        imageUrl: uploadedUrl,
        recipientId: contactId,
        recipientUsername: contactName,
      });
    } catch (error: any) {
      Alert.alert('Upload Failed', error.message);
      setMessages(prev => prev.filter(msg => msg.id !== optimisticMessage.id));
    } finally {
      setIsUploading(false);
    }
  };
  const handleLongPress = (message: ChatMessage) => Alert.alert("Message Options", `Replying/deleting message (ID: ${message.id}) is coming soon.`);

  const renderMessage = ({ item: message }: { item: ChatMessage }) => {
    if (!authData?.user) return null;
    const isMyMessage = message.senderId === Number(authData.user.id);
    return (
      <Pressable
        onLongPress={() => handleLongPress(message)}
        onPress={() => message.imageUrl ? (setSelectedImage(message.imageUrl), setIsVisible(true)) : null}
        style={[ styles.messageBubble, isMyMessage ? styles.fromMe : styles.fromThem ]}
      >
        {message.imageUrl ? (
          <Image source={{ uri: message.imageUrl }} style={{ width: 180, height: 180, borderRadius: 12, marginBottom: 6 }} />
        ) : (
          <Text style={ isMyMessage ? styles.myMessageText : styles.otherMessageText }>{message.content}</Text>
        )}
        <View style={styles.messageTimeContainer}>
          <Text style={[styles.messageTime, !isMyMessage && { color: '#888' }]}> 
            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit'})}
          </Text>
          {isMyMessage && (
            <Ionicons name="checkmark-done" size={14} color="#a0cfff" style={styles.readIcon}/>
          )}
        </View>
      </Pressable>
    );
  };

  if (loadingHistory) {
      return (
          <SafeAreaView style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
              <ActivityIndicator size="large" />
          </SafeAreaView>
      )
  }

  return (
    <>
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color="#007AFF" />
          </Pressable>
          <View style={styles.headerMain}>
           <View style={styles.headerAvatarContainer}>
                 <View style={styles.headerAvatar}>
                   <Text style={styles.headerAvatarText}>{contactName ? contactName.charAt(0).toUpperCase() : '?'}</Text>
                 </View>
                 <StatusIndicator isOnline={true} />
           </View>
              <View style={styles.headerTitleContainer}>
                <Text style={styles.headerTitle} numberOfLines={1}>{contactName || 'Chat'}</Text>
                <Text style={styles.headerStatus}>Online</Text>
              </View>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.headerIcon}>
              <Ionicons name="videocam" size={24} color="#007AFF" />
            </Pressable>
            <Pressable style={styles.headerIcon}>
              <Ionicons name="call" size={24} color="#007AFF" />
            </Pressable>
          </View>
        </View>

        {/* Message List */}
        <FlatList
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id.toString()}
          style={styles.messagesListStyle}
          contentContainerStyle={styles.messagesContainer}
          inverted
        />

        {/* Input Toolbar */}
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
        >
          <View style={styles.inputContainer}>
            <Pressable style={styles.inputIcon} onPress={handleVoiceNote}>
              <Ionicons name={"mic"} size={24} color="#007AFF" />
            </Pressable>
            <Pressable style={styles.inputIcon} onPress={handleImageSelection}>
              <Ionicons name="camera" size={24} color="#007AFF" />
            </Pressable>
            <TextInput
              style={styles.input}
              value={inputText}
              onChangeText={setInputText}
              placeholder="Type a message..."
              placeholderTextColor="#999"
              multiline
            />
            {inputText.trim().length > 0 && (
              <Pressable style={styles.sendButton} onPress={sendMessage}>
                <Ionicons name="send" size={20} color="#fff" />
              </Pressable>
            )}
            {isUploading && (
              <ActivityIndicator style={{ marginLeft: 10 }} color="#007AFF" />
            )}
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
      <ImageViewing
        images={selectedImage ? [{ uri: selectedImage }] : []}
        imageIndex={0}
        visible={visible}
        onRequestClose={() => setIsVisible(false)}
      />
    </>
  );
};

// --- STYLES with the visibility fix ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f0f2f5" },
  header: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 10,
    paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: "#e5e5e5",
    backgroundColor: "#fff",
  },
  backButton: { padding: 5 },
  headerMain: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      marginLeft: 10
  },
  headerAvatarContainer: { // New container for positioning
    width: 36,
    height: 36,
     marginRight: 10,
  },
  headerAvatar: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: "#eef5ff",
    justifyContent: "center", alignItems: "center", marginRight: 10,
  },
  headerAvatarText: { fontSize: 18, color: "#007AFF", fontWeight: "bold" },
  headerTitleContainer: { flex: 1 },
  headerTitle: { fontSize: 17, fontWeight: "bold" },
  headerStatus: { fontSize: 12, color: '#4CAF50' },
  headerActions: { flexDirection: "row", alignItems: "center" },
  headerIcon: { padding: 6, marginLeft: 10 },

  messagesListStyle: {
    flex: 1,
    paddingHorizontal: 10,
  },
  messagesContainer: {
    paddingVertical: 10,
  },
  messageBubble: {
    maxWidth: "80%", borderRadius: 20, padding: 12, marginBottom: 10,
  },
  fromMe: {
    backgroundColor: "#007AFF", alignSelf: "flex-end", borderBottomRightRadius: 5,
  },
  // CORRECTED STYLE for visibility
  fromThem: {
    backgroundColor: "#fff",
    alignSelf: "flex-start",
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: '#e5e5e5',
  },
  myMessageText: {
      color: "#fff",
      fontSize: 16,
  },
  otherMessageText: {
      color: "#000",
      fontSize: 16,
  },
  messageTimeContainer: {
    flexDirection: "row", alignItems: "center", marginTop: 5, alignSelf: 'flex-end',
  },
  messageTime: { fontSize: 11, color: "#a0cfff" }, // Default light color for 'fromMe'
  readIcon: { marginLeft: 5 },
  inputContainer: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: 10,
    paddingVertical: 8, borderTopWidth: 1, borderTopColor: "#e5e5e5",
    backgroundColor: "#fff",
  },
  inputIcon: { padding: 8, marginRight: 4 },
  input: {
    flex: 1, backgroundColor: "#f0f2f5", borderRadius: 20, paddingHorizontal: 15,
    paddingVertical: Platform.OS === 'ios' ? 10 : 8, fontSize: 16, maxHeight: 100,
  },
  sendButton: {
    marginLeft: 10, backgroundColor: "#007AFF", borderRadius: 20,
    width: 40, height: 40, justifyContent: "center", alignItems: "center",
  },
});

export default ChatDetailScreen;