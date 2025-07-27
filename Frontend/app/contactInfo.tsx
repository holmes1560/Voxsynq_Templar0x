import Avatar from '@/components/Avatar';
import StatusIndicator from '@/components/StatusIndicator';
import UserStatusText from '@/components/UserStatusText';
import { useAuth } from '@/context/AuthContext';
import { useCallSignal } from '@/context/CallSignalContext';
import { useUserStatus } from '@/hooks/useUserStatus';
import { callService, userService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React from 'react';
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

const ContactInfoScreen = () => {
  const router = useRouter();
  const { authData } = useAuth();
  const { sendCallSignal } = useCallSignal();
  const params = useLocalSearchParams();

  const { contactId, contactName, contactEmail, profilePictureUrl: paramProfilePictureUrl, createdAt } = params as {
    contactId: string;
    contactName: string;
    contactEmail: string;
    profilePictureUrl?: string;
    createdAt?: string;
  };

  const [profilePictureUrl, setProfilePictureUrl] = React.useState(paramProfilePictureUrl || '');

  // Use the new status hook
  const { statusData, status, loading: statusLoading } = useUserStatus(parseInt(contactId));

  React.useEffect(() => {
    if (!profilePictureUrl && contactId) {
      // Fetch user data if profilePictureUrl not passed
      userService.getAllUsers().then((users: any[]) => {
        const user = users.find((u: any) => u.id?.toString() === contactId?.toString());
        if (user && user.profilePictureUrl) setProfilePictureUrl(user.profilePictureUrl);
      });
    }
  }, [profilePictureUrl, contactId]);

  const navigateToChat = () => {
    router.push({
      pathname: `/chat/${contactId}` as any,
      params: { contactName },
    });
  };

  const onVoiceCall = async () => {
    if (!authData?.user?.id) return;
    
    try {
      const startedCall = await callService.startCall(authData.user.id, contactId, 'VOICE');
      sendCallSignal({
        type: 'CALL_OFFER',
        fromUserId: authData.user.id,
        toUserId: contactId,
        callId: startedCall.id,
        fromUserName: authData.user.username,
      });
      router.push({
        pathname: '/call-background',
        params: {
          name: contactName,
          avatar: '',
          callId: startedCall.id,
          toUserId: contactId,
        },
      });
    } catch (e) {
      alert('Failed to start call');
    }
  };

  const onVideoCall = async () => {
    if (!authData?.user?.id) return;
    
    try {
      const startedCall = await callService.startCall(authData.user.id, contactId, 'VIDEO');
      sendCallSignal({
        type: 'CALL_OFFER',
        fromUserId: authData.user.id,
        toUserId: contactId,
        callId: startedCall.id,
        fromUserName: authData.user.username,
        callType: 'VIDEO',
      });
      router.push({
        pathname: '/video-call-background',
        params: {
          name: contactName,
          avatar: '',
          callId: startedCall.id,
          toUserId: contactId,
        },
      });
    } catch (e) {
      alert('Failed to start video call');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.profileContainer}>
        <View style={styles.avatarWrapper}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Avatar imageUrl={profilePictureUrl} name={contactName} size={120} />
            </View>
            <StatusIndicator 
              status={status} 
              size="large" 
              showIndicator={!statusLoading}
            />
          </View>
        </View>

        <Text style={styles.name}>{contactName}</Text>
        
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

      <View style={styles.actionsContainer}>
        <ActionButton icon="chatbubble" label="Chat" onPress={navigateToChat} />
        <ActionButton icon="call" label="Voice Call" onPress={onVoiceCall} />
        <ActionButton icon="videocam" label="Video Call" onPress={onVideoCall} />
      </View>

      <View style={styles.infoContainer}>
        <View style={styles.infoRow}>
          <Ionicons name="mail" size={20} color="#666" />
          <Text style={styles.infoText}>{contactEmail}</Text>
        </View>
        {createdAt && (
          <View style={styles.infoRow}>
            <Ionicons name="calendar" size={20} color="#666" />
            <Text style={styles.infoText}>
              Member since {new Date(createdAt).toLocaleDateString()}
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  profileContainer: {
    alignItems: 'center',
    paddingVertical: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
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
  infoContainer: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    gap: 15,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 15,
  },
  infoText: {
    fontSize: 16,
    color: '#333',
  },
});

export default ContactInfoScreen;