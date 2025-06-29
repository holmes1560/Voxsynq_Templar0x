import { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TextInput,
  Pressable,
  FlatList,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

const ChatScreen = () => {
  // State to store the message the user is typing
  const [currentMessage, setCurrentMessage] = useState('');
  
  // State to store all messages in the chat
  const [messages, setMessages] = useState([
    // Some sample messages to start with
    {
      id: 1,
      text: "Hey! How are you doing?",
      sender: "other", // "other" means the other person sent it
      time: "10:30 AM"
    },
    {
      id: 2,
      text: "I'm doing great! Thanks for asking 😊",
      sender: "me", // "me" means I sent it
      time: "10:32 AM"
    },
    {
      id: 3,
      text: "That's awesome! what about the Project Manager, by the way i Want to have a video call later?",
      sender: "other",
      time: "10:33 AM"
    },
    {
      id: 4,
      text: "Oh man she fine, i want to even call her later ",
      sender: "me",
      time: "10:33 AM"
    }
  ]);

  // Function to send a new message
  const sendMessage = () => {
    // Check if there's actually text to send
    if (currentMessage.trim() === '') {
      return; // Don't send empty messages
    }

    // Create a new message object
    const newMessage = {
      id: messages.length + 1, // Simple ID system
      text: currentMessage,
      sender: "me",
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    // Add the new message to our messages list
    setMessages([...messages, newMessage]);
    
    // Clear the input field
    setCurrentMessage('');
  };

  // Function to render each message
  const renderMessage = ({ item }) => {
    // Check if this message is from me or the other person
    const isMyMessage = item.sender === "me";
    
    return (
      <View style={[
        styles.messageContainer,
        isMyMessage ? styles.myMessage : styles.otherMessage
      ]}>
        <Text style={[
          styles.messageText,
          isMyMessage ? styles.myMessageText : styles.otherMessageText
        ]}>
          {item.text}
        </Text>
        <Text style={styles.messageTime}>
          {item.time}
        </Text>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with contact name and call buttons */}
      <View style={styles.header}>
        {/* Back button */}
        <Pressable style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color="#2196F3" />
        </Pressable>
        
        {/* Contact info */}
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>Templer💖</Text>
          <Text style={styles.contactStatus}>Online</Text>
        </View>
        
        {/* Call buttons */}
        <View style={styles.callButtons}>
          <Pressable style={styles.callButton}>
            <Ionicons name="call" size={20} color="#2196F3" />
          </Pressable>
          <Pressable style={styles.callButton}>
            <Ionicons name="videocam" size={20} color="#2196F3" />
          </Pressable>
        </View>
      </View>

      {/* Messages list */}
      <FlatList
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id.toString()}
        style={styles.messagesList}
        contentContainerStyle={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
      />

      {/* Message input area */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.inputContainer}
      >
        <View style={styles.inputRow}>
          {/* Text input for typing messages */}
          <TextInput
            style={styles.textInput}
            placeholder="Type a message..."
            placeholderTextColor="#999"
            value={currentMessage}
            onChangeText={setCurrentMessage}
            multiline={true}
            maxLength={500} // Limit message length
          />
          
          {/* Send button */}
          <Pressable
            style={[
              styles.sendButton,
              currentMessage.trim() === '' && styles.sendButtonDisabled
            ]}
            onPress={sendMessage}
            disabled={currentMessage.trim() === ''}
          >
            <Ionicons 
              name="send" 
              size={20} 
              color={currentMessage.trim() === '' ? "#ccc" : "#fff"} 
            />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// All the styling for our chat screen
const styles = StyleSheet.create({
  // Main container
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  
  // Header styles
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  backButton: {
    marginRight: 10,
  },
  contactInfo: {
    flex: 1,
  },
  contactName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  contactStatus: {
    fontSize: 14,
    color: '#4CAF50',
    marginTop: 2,
  },
  callButtons: {
    flexDirection: 'row',
  },
  callButton: {
    marginLeft: 15,
    padding: 8,
  },
  
  // Messages list styles
  messagesList: {
    flex: 1,
  },
  messagesContainer: {
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  
  // Individual message styles
  messageContainer: {
    maxWidth: '80%',
    marginVertical: 4,
    padding: 12,
    borderRadius: 18,
  },
  // My messages (right side, blue)
  myMessage: {
    backgroundColor: '#2196F3',
    alignSelf: 'flex-end',
    borderBottomRightRadius: 4,
  },
  // Other person's messages (left side, white)
  otherMessage: {
    backgroundColor: '#fff',
    alignSelf: 'flex-start',
    borderBottomLeftRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  
  // Message text styles
  messageText: {
    fontSize: 16,
    lineHeight: 22,
  },
  myMessageText: {
    color: '#fff',
  },
  otherMessageText: {
    color: '#333',
  },
  messageTime: {
    fontSize: 12,
    color: '#999',
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  
  // Input area styles
  inputContainer: {
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  textInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 10,
    marginRight: 10,
    fontSize: 16,
    maxHeight: 100, // Limit input height
    backgroundColor: '#f9f9f9',
  },
  
  // Send button styles
  sendButton: {
    backgroundColor: '#2196F3',
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButtonDisabled: {
    backgroundColor: '#e0e0e0',
  },
});

export default ChatScreen;