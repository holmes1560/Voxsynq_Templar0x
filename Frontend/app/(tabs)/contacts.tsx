import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, SafeAreaView, ActivityIndicator, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { userService } from '@/services/api';
import { useRouter } from 'expo-router';
import { useAuth } from '@/context/AuthContext';

const ContactItem = ({ contact, router }) => {
  const openInfo = () => {
    router.push({
      pathname: '/contactInfo',
      params: {
        contactId: contact.id,
        contactName: contact.username,
        contactEmail: contact.email,
        createdAt: contact.createdAt,
      },
    });
  };

  const openChat = () => {
    router.push({
      pathname: `/chat/${contact.id}`,
      params: { contactName: contact.username },
    });
  };

  return (
    // We use a View as the main row container.
    <View style={styles.contactItemContainer}>
      {/* Pressable area for the contact info */}
      <Pressable style={styles.infoContainer} onPress={openInfo}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{contact.username.charAt(0).toUpperCase()}</Text>
        </View>
        <View style={styles.contactInfo}>
          <Text style={styles.contactName}>{contact.username}</Text>
          <Text style={styles.contactEmail}>{contact.email}</Text>
        </View>
      </Pressable>

      {/* Separate pressable area for the chat icon */}
      <Pressable style={styles.chatIconContainer} onPress={openChat} hitSlop={20}>
        <Ionicons name="chatbubble-ellipses-outline" size={24} color="#007AFF" />
      </Pressable>
    </View>
  );
};

const ContactsScreen = () => {
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const { authData } = useAuth();

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        setLoading(true);
        setError(null);
        const allUsers = await userService.getAllUsers();
        if (authData?.user) {
          const filteredUsers = allUsers.filter(user => user.id !== Number(authData.user.id));
          setContacts(filteredUsers);
        } else {
          setContacts(allUsers);
        }
      } catch (e: any) {
        setError(e.message || "Failed to fetch contacts.");
      } finally {
        setLoading(false);
      }
    };

    fetchContacts();
  }, [authData]);

  if (loading) { /* ... render loading indicator ... */ }
  if (error) { /* ... render error message ... */ }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Contacts</Text>
      </View>
      <FlatList
        data={contacts}
        renderItem={({ item }) => <ContactItem contact={item} router={router} />}
        keyExtractor={(item) => item.id.toString()}
      />
    </SafeAreaView>
  );
};

// --- CORRECTED STYLES ---
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: { backgroundColor: '#fff', padding: 15, borderBottomWidth: 1, borderBottomColor: '#f0f0f0', alignItems: 'center' },
  headerTitle: { fontSize: 20, fontWeight: 'bold' },
  // Container for the whole row
  contactItemContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
    alignItems: 'center',
  },
  // Pressable area for the left side (info)
  infoContainer: {
    flex: 1, // Take up all available space
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingLeft: 15,
  },
  avatar: { width: 50, height: 50, borderRadius: 25, backgroundColor: '#e0e0e0', justifyContent: 'center', alignItems: 'center', marginRight: 15, },
  avatarText: { fontSize: 20, color: '#666' },
  contactInfo: { flex: 1, },
  contactName: { fontSize: 16, fontWeight: '600', },
  contactEmail: { fontSize: 14, color: '#888', marginTop: 2, },
  // Pressable area for the right side (chat icon)
  chatIconContainer: {
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  // ... (you can add back center and errorText styles if needed)
});

export default ContactsScreen;