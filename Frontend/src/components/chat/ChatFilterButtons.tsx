import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

interface ChatFilterButtonsProps {
  activeFilter: string;
  onFilterChange: (filter: string) => void;
  unreadCount: number;
  groupsCount: number;
  privateCount: number;
  onlineCount: number;
}

const ChatFilterButtons: React.FC<ChatFilterButtonsProps> = ({
  activeFilter,
  onFilterChange,
  unreadCount,
  groupsCount,
  privateCount,
  onlineCount
}) => {
  return (
    <View style={styles.filterContainer}>
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScrollContent}
      >
        <Pressable 
          style={[styles.filterButton, activeFilter === 'all' && styles.filterButtonActive]}
          onPress={() => onFilterChange('all')}
        >
          <Text style={[styles.filterButtonText, activeFilter === 'all' && styles.filterButtonTextActive]}>
            All
          </Text>
        </Pressable>
        
        <Pressable 
          style={[styles.filterButton, activeFilter === 'unread' && styles.filterButtonActive]}
          onPress={() => onFilterChange('unread')}
        >
          <Text style={[styles.filterButtonText, activeFilter === 'unread' && styles.filterButtonTextActive]}>
            Unread {unreadCount > 0 ? `(${unreadCount})` : ''}
          </Text>
        </Pressable>
        
        <Pressable 
          style={[styles.filterButton, activeFilter === 'groups' && styles.filterButtonActive]}
          onPress={() => onFilterChange('groups')}
        >
          <Text style={[styles.filterButtonText, activeFilter === 'groups' && styles.filterButtonTextActive]}>
            Groups ({groupsCount})
          </Text>
        </Pressable>
        
        <Pressable 
          style={[styles.filterButton, activeFilter === 'private' && styles.filterButtonActive]}
          onPress={() => onFilterChange('private')}
        >
          <Text style={[styles.filterButtonText, activeFilter === 'private' && styles.filterButtonTextActive]}>
            Private ({privateCount})
          </Text>
        </Pressable>

        <Pressable 
          style={[styles.filterButton, activeFilter === 'online' && styles.filterButtonActive]}
          onPress={() => onFilterChange('online')}
        >
          <Text style={[styles.filterButtonText, activeFilter === 'online' && styles.filterButtonTextActive]}>
            Online ({onlineCount})
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  filterContainer: { 
    paddingVertical: 8, 
    borderBottomWidth: 1, 
    borderBottomColor: '#f0f0f0',
    backgroundColor: '#fff'
  },
  filterScrollContent: { 
    paddingHorizontal: 16, 
    gap: 8 
  },
  filterButton: { 
    paddingHorizontal: 16, 
    paddingVertical: 8, 
    borderRadius: 20, 
    backgroundColor: '#f0f0f0',
    minWidth: 80,
    alignItems: 'center'
  },
  filterButtonActive: { 
    backgroundColor: '#007AFF' 
  },
  filterButtonText: { 
    fontSize: 14, 
    fontWeight: '500', 
    color: '#666' 
  },
  filterButtonTextActive: { 
    color: '#fff' 
  },
});

export default ChatFilterButtons; 