import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';

const HomeScreen = () => {
  const [searchText, setSearchText] = useState('');
  const [toggleSearch, settoggleSearch] = useState(false)
  // useEffect(() => {
  //   if (true) {
  //     router.replace('/welcome');
  //   }
  // }, []);
  // Mock data for recent contacts and calls
  const recentContacts = [
    { id: 1, name: 'Templer💖', status: 'online', lastSeen: 'Active now', avatar: null },
    { id: 2, name: 'Abdul Wahab', status: 'away', lastSeen: '2 hours ago', avatar: null },
    { id: 3, name: 'Collins💪', status: 'offline', lastSeen: 'Yesterday', avatar: null },
    { id: 4, name: 'Nyanba👌', status: 'online', lastSeen: 'Active now', avatar: null },
    { id: 5, name: 'Riri💕', status: 'online', lastSeen: 'Active now', avatar: null },
  ];

  const recentCalls: Call[] = [
    { id: 1, name: 'Templer💖', type: 'video', direction: 'incoming', time: '2 min ago', missed: false },
    { id: 2, name: 'Abdul Wahab', type: 'audio', direction: 'outgoing', time: '1 hour ago', missed: false },
    { id: 3, name: 'Riri💕', type: 'video', direction: 'incoming', time: '3 hours ago', missed: true },
  ];

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return '#4CAF50';
      case 'away': return '#FF9800';
      case 'offline': return '#9E9E9E';
      default: return '#9E9E9E';
    }
  };

  type Contact = {
    id: number;
    name: string;
    status: string;
    lastSeen: string;
    avatar: string | null;
  };

  const ContactItem = ({ contact }: { contact: Contact }) => (
    <Pressable style={styles.contactItem}>
      <View style={styles.contactInfo}>
        <View style={styles.avatarContainer}>
          <View style={[styles.avatar, { backgroundColor: contact.avatar ? 'transparent' : '#E3F2FD' }]}>
            <Text style={styles.avatarText}>{contact.name.charAt(0)}</Text>
          </View>
          <View style={[styles.statusIndicator, { backgroundColor: getStatusColor(contact.status) }]} />
        </View>
        <View style={styles.contactDetails}>
          <Text style={styles.contactName}>{contact.name}</Text>
          <Text style={styles.contactStatus}>{contact.lastSeen}</Text>
        </View>
      </View>
      <View style={styles.contactActions}>
        <Pressable style={styles.actionButton}>
          <Ionicons name="videocam" size={20} color="#2196F3" />
        </Pressable>
        <Pressable style={styles.actionButton}>
          <Feather name="phone" size={18} color="#2196F3" />
        </Pressable>
      </View>
    </Pressable>
  );

  type Call = {
    id: number;
    name: string;
    type: 'video' | 'audio';
    direction: 'incoming' | 'outgoing';
    time: string;
    missed: boolean;
  };

  const CallItem = ({ call }: { call: Call }) => (
    <Pressable style={styles.callItem}>
    
      <View style={styles.callInfo}>
        <View style={styles.callIconContainer}>
          <MaterialIcons 
            name={call.direction === 'incoming' ? 'call-received' : 'call-made'} 
            size={20} 
            color={call.missed ? '#F44336' : '#4CAF50'} 
          />
        </View>
        <View style={styles.callDetails}>
          <Text style={[styles.callName, call.missed && styles.missedCall]}>{call.name}</Text>
          <View style={styles.callMeta}>
            <Ionicons 
              name={call.type === 'video' ? 'videocam' : 'call'} 
              size={14} 
              color="#666" 
            />
            <Text style={styles.callTime}>{call.time}</Text>
          </View>
        </View>
      </View>
      <Pressable style={styles.callBackButton}>
        <Feather name="phone" size={18} color="#2196F3" />
      </Pressable>
    </Pressable>
  );

  const handleSearch = () => {
    settoggleSearch(!toggleSearch)
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>VoxSynq</Text>
        <View style={styles.headerActions}>
          <Pressable onPress={handleSearch} style={styles.headerButton}>
            <Ionicons name="search" size={24} color="#2196F3" />
          </Pressable>
          <Pressable style={styles.headerButton}>
            <Ionicons name="add" size={24} color="#2196F3" />
          </Pressable>
          <Pressable style={styles.headerButton} onPress={()=> router.replace("/welcome")}>
            <Ionicons name="ellipsis-horizontal" size={24} color="#2196F3" />
          </Pressable>
        </View>
      </View>

      {/* Search Bar */}
      {toggleSearch && <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search contacts..."
          value={searchText}
          onChangeText={setSearchText}
          placeholderTextColor="#999"
        />
      </View>}

      <ScrollView style={styles.scrollContainer} showsVerticalScrollIndicator={false}>
        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <Pressable style={styles.quickActionButton}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#E8F5E8' }]}>
              <Feather name="phone" size={24} color="#4CAF50" />
            </View>
            <Text style={styles.quickActionText}>New Call</Text>
          </Pressable>
          
          <Pressable style={styles.quickActionButton}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#E3F2FD' }]}>
              <Ionicons name="videocam" size={24} color="#2196F3" />
            </View>
            <Text style={styles.quickActionText}>Video Call</Text>
          </Pressable>
          
          <Pressable style={styles.quickActionButton}>
            <View style={[styles.quickActionIcon, { backgroundColor: '#FFF3E0' }]}>
              <Ionicons name="chatbubble" size={24} color="#FF9800" />
            </View>
            <Text style={styles.quickActionText}>New Chat</Text>
          </Pressable>
        </View>

        {/* Recent Contacts */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent</Text>
            <Pressable>
              <Text style={styles.seeAllText}>See all</Text>
            </Pressable>
          </View>
          {recentContacts.map((contact) => (
            <ContactItem key={contact.id} contact={contact} />
          ))}
        </View>

        {/* Recent Calls */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Calls</Text>
            <Pressable>
              <Text style={styles.seeAllText}>See all</Text>
            </Pressable>
          </View>
          {recentCalls.map((call) => (
            <CallItem key={call.id} call={call} />
          ))}
        </View>
      </ScrollView>

      {/* Bottom Tab Placeholder */}
      {/* <View style={styles.bottomTab}>
        <Pressable style={[styles.tabItem, styles.activeTab]}>
          <Ionicons name="home" size={24} color="#2196F3" />
          <Text style={[styles.tabText, styles.activeTabText]}>Home</Text>
        </Pressable>
        <Pressable style={styles.tabItem}>
          <Ionicons name="people" size={24} color="#666" />
          <Text style={styles.tabText}>Contacts</Text>
        </Pressable>
        <Pressable style={styles.tabItem}>
          <Ionicons name="call" size={24} color="#666" />
          <Text style={styles.tabText}>Calls</Text>
        </Pressable>
        <Pressable style={styles.tabItem}>
          <Ionicons name="chatbubbles" size={24} color="#666" />
          <Text style={styles.tabText}>Chats</Text>
        </Pressable>
      </View> */}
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
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  headerActions: {
    flexDirection: 'row',
  },
  headerButton: {
    marginLeft: 15,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    marginHorizontal: 20,
    marginVertical: 15,
    paddingHorizontal: 15,
    borderRadius: 25,
    height: 45,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  scrollContainer: {
    flex: 1,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  quickActionButton: {
    alignItems: 'center',
  },
  quickActionIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  quickActionText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  seeAllText: {
    fontSize: 14,
    color: '#2196F3',
    fontWeight: '500',
  },
  contactItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 15,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2196F3',
  },
  statusIndicator: {
    width: 14,
    height: 14,
    borderRadius: 7,
    position: 'absolute',
    bottom: 2,
    right: 2,
    borderWidth: 2,
    borderColor: '#fff',
  },
  contactDetails: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  contactStatus: {
    fontSize: 14,
    color: '#666',
  },
  contactActions: {
    flexDirection: 'row',
  },
  actionButton: {
    marginLeft: 15,
    padding: 8,
  },
  callItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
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
    backgroundColor: '#f8f9fa',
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
    color: '#333',
    marginBottom: 2,
  },
  missedCall: {
    color: '#F44336',
  },
  callMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  callTime: {
    fontSize: 14,
    color: '#666',
    marginLeft: 5,
  },
  callBackButton: {
    padding: 8,
  },
  bottomTab: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingBottom: 20,
    paddingTop: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 5,
  },
  activeTab: {
    // Active tab styling
  },
  tabText: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  activeTabText: {
    color: '#2196F3',
    fontWeight: '600',
  },
});

export default HomeScreen;