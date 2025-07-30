import { useAuth } from '@/context/AuthContext';
import { chatService, groupService, messageService } from '@/services/api';
import { useWebSocket } from '@/services/useWebSocket';
import { useEffect, useState } from 'react';

export const useUnreadCount = () => {
  const { authData } = useAuth();
  const [totalUnreadCount, setTotalUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);

  const fetchUnreadCount = async (isUpdate = false) => {
    if (!authData?.user) {
      setTotalUnreadCount(0);
      setLoading(false);
      setIsInitialized(true);
      return;
    }

    try {
      // Only show loading state on initial load, not on updates
      if (!isUpdate) {
        setLoading(true);
      }
      
      // Get all conversations and groups
      const [conversations, groups] = await Promise.all([
        messageService.getConversations(),
        groupService.getGroups()
      ]);

      // Calculate unread count for private chats
      const privateUnreadCounts = await Promise.all(
        conversations.map(async (convo) => {
          try {
            if (!authData?.user?.id) return 0;
            const otherUserId = convo.senderId === authData.user.id ? convo.recipientId : convo.senderId;
            return await chatService.getPrivateUnreadCount(otherUserId);
          } catch {
            return 0;
          }
        })
      );

      // Calculate unread count for group chats
      const groupUnreadCounts = await Promise.all(
        groups.map(async (group) => {
          try {
            return await chatService.getGroupUnreadCount(group.id);
          } catch {
            return 0;
          }
        })
      );

      // Sum all unread counts
      const totalPrivate = privateUnreadCounts.reduce((sum, count) => sum + count, 0);
      const totalGroup = groupUnreadCounts.reduce((sum, count) => sum + count, 0);
      const total = totalPrivate + totalGroup;

      setTotalUnreadCount(total);
    } catch (error) {
      console.error('Error fetching unread count:', error);
      setTotalUnreadCount(0);
    } finally {
      setLoading(false);
      setIsInitialized(true);
    }
  };

  // Listen for new messages via WebSocket to update unread count
  const onMessageReceived = (newMessage: any) => {
    // Only update if the message is not from the current user
    if (newMessage.senderId !== authData?.user?.id) {
      // Immediately increment the unread count for better UX
      setTotalUnreadCount(prev => prev + 1);
      // Then refresh the actual count from server
      fetchUnreadCount(true);
    }
  };

  useWebSocket(onMessageReceived);

  useEffect(() => {
    fetchUnreadCount(false); // Initial load
  }, [authData]);

  return {
    totalUnreadCount,
    loading: loading && !isInitialized, // Only show loading if not initialized
    refreshUnreadCount: () => fetchUnreadCount(false)
  };
}; 