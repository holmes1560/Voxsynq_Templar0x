import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, Pressable } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

// A reusable component for the action buttons
const ActionButton = ({ icon, label, onPress }) => (
  <Pressable style={styles.actionButton} onPress={onPress}>
    <Ionicons name={icon} size={24} color="#007AFF" />
    <Text style={styles.actionLabel}>{label}</Text>
  </Pressable>
);

const ContactInfoScreen = () => {
  const router = useRouter();
  const params = useLocalSearchParams();

  const { contactId, contactName, contactEmail, createdAt } = params as {
    contactId: string;
    contactName: string;
    contactEmail: string;
    createdAt?: string;
  };

  // --- THIS IS THE CORRECTED FUNCTION ---
  const navigateToChat = () => {
    // We navigate to the dynamic route `app/chat/[id].tsx`
    // The `contactId` becomes the `[id]` part of the URL.
    // The `contactName` is passed as an extra param for the header.
    router.push({
      pathname: `/chat/${contactId}`,
      params: {
        contactName: contactName
      },
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Configure the header for this screen. We make it transparent. */}
      <Stack.Screen
        options={{
          title: '', // No title text
          headerBackTitle: 'Contacts', // Text for the back button on iOS
          headerTransparent: true,
          headerTintColor: '#000', // Color of the back arrow
        }}
      />

      <View style={styles.profileContainer}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{contactName?.charAt(0).toUpperCase() || '?'}</Text>
        </View>
        <Text style={styles.name}>{contactName}</Text>
        <Text style={styles.status}>Online</Text>
      </View>

      <View style={styles.actionsContainer}>
        <ActionButton icon="chatbubble" label="Chat" onPress={navigateToChat} />
        <ActionButton icon="call" label="Voice Call" onPress={() => alert('Voice Call feature coming soon!')} />
        <ActionButton icon="videocam" label="Video Call" onPress={() => alert('Video Call feature coming soon!')} />
      </View>

      <View style={styles.detailsContainer}>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Email</Text>
          <Text style={styles.detailValue}>{contactEmail}</Text>
        </View>
        <View style={styles.detailItem}>
          <Text style={styles.detailLabel}>Username</Text>
          <Text style={styles.detailValue}>{contactName}</Text>
        </View>
        {createdAt && (
          <View style={styles.detailItem}>
            <Text style={styles.detailLabel}>Date Joined</Text>
            <Text style={styles.detailValue}>{new Date(createdAt).toLocaleDateString()}</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f0f4f8',
  },
  profileContainer: {
    paddingTop: 100, // Adjusted for the header
    alignItems: 'center',
    paddingBottom: 30,
    backgroundColor: '#fff',
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  avatarText: {
    fontSize: 50,
    fontWeight: 'bold',
    color: '#666',
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#000',
  },
  status: {
    fontSize: 16,
    color: '#4CAF50',
    marginTop: 5,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e5e5e5',
  },
  actionButton: {
    alignItems: 'center',
  },
  actionLabel: {
    marginTop: 5,
    fontSize: 14,
    color: '#007AFF',
  },
  detailsContainer: {
    marginTop: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e5e5e5',
  },
  detailItem: {
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#888',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    color: '#000',
  },
});

export default ContactInfoScreen;