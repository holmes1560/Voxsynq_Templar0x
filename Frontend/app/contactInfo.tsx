import Avatar from '@/components/Avatar';
import StatusIndicator from '@/components/StatusIndicator';
import UserStatusText from '@/components/UserStatusText';
import { useAuth } from '@/context/AuthContext';
import { useCallSignal } from '@/context/CallSignalContext';
import { useUserStatus } from '@/hooks/useUserStatus';
import { callService, userService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

interface ActionButtonProps {
  icon: string;
  label: string;
  onPress: () => void;
}

const ActionButton: React.FC<ActionButtonProps> = ({ icon, label, onPress }) => (
  <Pressable style={styles.actionButton} onPress={onPress}>
    <Ionicons name={icon as any} size={24} color="#007AFF" />
    <Text style={styles.actionLabel}>{label}</Text>
  </Pressable>
);

// Info item component for displaying user details
const InfoItem = ({ icon, label, value, placeholder = "Not set" }: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  placeholder?: string;
}) => (
  <View style={styles.infoItem}>
    <Ionicons name={icon} size={20} color="#666" style={styles.infoIcon} />
    <View style={styles.infoContent}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={[styles.infoValue, !value && styles.infoPlaceholder]}>
        {value || placeholder}
      </Text>
    </View>
  </View>
);

const ContactInfoScreen = () => {
  const router = useRouter();
  const { authData } = useAuth();
  const { sendCallSignal, setCallState } = useCallSignal();
  const params = useLocalSearchParams();

  const { contactId, contactName, contactEmail, profilePictureUrl: paramProfilePictureUrl, createdAt } = params as {
    contactId: string;
    contactName: string;
    contactEmail: string;
    profilePictureUrl?: string;
    createdAt?: string;
  };

  const [profilePictureUrl, setProfilePictureUrl] = React.useState(paramProfilePictureUrl || '');
  const [userData, setUserData] = useState({
    firstName: '',
    lastName: '',
    birthday: '',
    country: '',
    timezone: '',
    bio: '',
    gender: '',
    email: contactEmail || '',
    createdAt: createdAt || '',
  });

  // Use the new status hook
  const { statusData, status, loading: statusLoading } = useUserStatus(parseInt(contactId));

  // Helper function to format gender display
  const formatGender = (gender: string) => {
    if (!gender) return '';
    const genderMap: { [key: string]: string } = {
      'male': 'Male',
      'female': 'Female',
      'other': 'Other',
      'prefer-not-to-say': 'Prefer not to say'
    };
    return genderMap[gender] || gender;
  };

  // Helper function to get display name
  const getDisplayName = () => {
    if (userData.firstName && userData.lastName) {
      return `${userData.firstName} ${userData.lastName}`;
    } else if (userData.firstName) {
      return userData.firstName;
    } else if (userData.lastName) {
      return userData.lastName;
    } else {
      return contactName || 'User';
    }
  };

  useEffect(() => {
    if (contactId) {
      // Fetch complete user data
      userService.getAllUsers().then((users: any[]) => {
        const user = users.find((u: any) => u.id?.toString() === contactId?.toString());
        if (user) {
          if (user.profilePictureUrl) setProfilePictureUrl(user.profilePictureUrl);
          setUserData({
            firstName: user.firstName || '',
            lastName: user.lastName || '',
            birthday: user.birthday ? new Date(user.birthday).toLocaleDateString() : '',
            country: user.country || '',
            timezone: user.timezone || '',
            bio: user.bio || '',
            gender: user.gender || '',
            email: user.email || contactEmail || '',
            createdAt: user.createdAt ? new Date(user.createdAt).toLocaleDateString() : createdAt || '',
          });
        }
      });
    }
  }, [contactId, contactEmail, createdAt]);

  const navigateToChat = () => {
    router.push({
      pathname: `/chat/${contactId}` as any,
      params: { contactName: getDisplayName() },
    });
  };

  const onVoiceCall = async () => {
    if (!authData?.user?.id) return;
    
    try {
      const startedCall = await callService.startCall(authData.user.id, parseInt(contactId), 'VOICE');
      
      // Set up call state for the caller
      setCallState({
        isInCall: true,
        isCaller: true,
        callId: startedCall.id,
        callType: 'VOICE',
        remoteUserId: parseInt(contactId),
        remoteUserName: getDisplayName(),
        isConnected: false,
        isMuted: false,
        isCameraOn: true,
        isSpeakerOn: false,
      });
      
      sendCallSignal({
        type: 'CALL_OFFER',
        fromUserId: authData.user.id,
        toUserId: parseInt(contactId),
        callId: startedCall.id,
        fromUserName: authData.user.username,
      });
      
      // Don't navigate immediately - wait for CALL_ANSWER
    } catch (e) {
      alert('Failed to start call');
    }
  };

  const onVideoCall = async () => {
    if (!authData?.user?.id) return;
    
    try {
      const startedCall = await callService.startCall(authData.user.id, parseInt(contactId), 'VIDEO');
      
      // Set up call state for the caller
      setCallState({
        isInCall: true,
        isCaller: true,
        callId: startedCall.id,
        callType: 'VIDEO',
        remoteUserId: parseInt(contactId),
        remoteUserName: getDisplayName(),
        isConnected: false,
        isMuted: false,
        isCameraOn: true,
        isSpeakerOn: false,
      });
      
      sendCallSignal({
        type: 'CALL_OFFER',
        fromUserId: authData.user.id,
        toUserId: parseInt(contactId),
        callId: startedCall.id,
        fromUserName: authData.user.username,
        callType: 'VIDEO',
      });
      
      // Don't navigate immediately - wait for CALL_ANSWER
    } catch (e) {
      alert('Failed to start video call');
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Profile Header */}
      <View style={styles.profileContainer}>
        <View style={styles.avatarWrapper}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Avatar imageUrl={profilePictureUrl} name={getDisplayName()} size={120} />
            </View>
            <StatusIndicator 
              status={status} 
              size="large" 
              showIndicator={!statusLoading}
            />
          </View>
        </View>

        <Text style={styles.name}>{getDisplayName()}</Text>
        
        {statusData && (
          <UserStatusText
            statusText={statusData.statusText}
            statusColor={statusData.statusColor}
            size="large"
          />
        )}
        
        {statusLoading && (
          <Text style={styles.loadingStatus}>Loading status...</Text>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actionsContainer}>
        <ActionButton icon="chatbubble" label="Chat" onPress={navigateToChat} />
        <ActionButton icon="call" label="Voice Call" onPress={onVoiceCall} />
        <ActionButton icon="videocam" label="Video Call" onPress={onVideoCall} />
      </View>

      {/* Account Information Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account Information</Text>
        <View style={styles.infoSection}>
          <InfoItem 
            icon="mail-outline" 
            label="Email" 
            value={userData.email} 
          />
          <InfoItem 
            icon="calendar-outline" 
            label="Member Since" 
            value={userData.createdAt} 
          />
        </View>
      </View>

      {/* Personal Information Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>
        <View style={styles.infoSection}>
          <InfoItem 
            icon="person-outline" 
            label="First Name" 
            value={userData.firstName} 
          />
          <InfoItem 
            icon="person-outline" 
            label="Last Name" 
            value={userData.lastName} 
          />
          <InfoItem 
            icon="calendar-outline" 
            label="Birthday" 
            value={userData.birthday} 
          />
          <InfoItem 
            icon="male-female-outline" 
            label="Gender" 
            value={formatGender(userData.gender)} 
          />
        </View>
      </View>

      {/* Location Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location</Text>
        <View style={styles.infoSection}>
          <InfoItem 
            icon="location-outline" 
            label="Country" 
            value={userData.country} 
          />
          <InfoItem 
            icon="time-outline" 
            label="Timezone" 
            value={userData.timezone} 
          />
        </View>
      </View>

      {/* Bio Section */}
      {userData.bio && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={styles.bioContainer}>
            <Ionicons name="chatbubble-outline" size={20} color="#666" style={styles.bioIcon} />
            <Text style={styles.bioText}>{userData.bio}</Text>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  profileContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  avatarWrapper: {
    marginBottom: 20,
  },
  avatarContainer: {
    position: 'relative',
  },
  avatar: {
    borderRadius: 60,
    overflow: 'hidden',
  },
  name: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  loadingStatus: {
    fontSize: 16,
    color: '#666',
    fontStyle: 'italic',
  },
  actionsContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 15,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    gap: 15,
  },
  actionLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#007AFF',
  },
  section: {
    marginTop: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    marginHorizontal: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 15,
  },
  infoSection: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
  },
  infoIcon: {
    marginRight: 15,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
  },
  infoPlaceholder: {
    color: '#bbb',
  },
  bioContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 15,
    paddingBottom: 20,
  },
  bioIcon: {
    marginRight: 10,
    marginTop: 2,
  },
  bioText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
    flex: 1,
  },
});

export default ContactInfoScreen;