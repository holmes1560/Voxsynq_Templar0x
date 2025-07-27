import { useAuth } from '@/context/AuthContext';
import { userService } from '@/services/api';
import { useCallback, useEffect, useState } from 'react';
import { useStatusWebSocket } from './useStatusWebSocket';

export interface UserStatusData {
  userId: number;
  username: string;
  isOnline: boolean;
  statusText: string;
  statusColor: string;
  lastSeen: string;
  statusUpdatedAt: string;
}

export type UserStatus = 'online' | 'offline' | 'away';

export const useUserStatus = (userId?: number) => {
  const [statusData, setStatusData] = useState<UserStatusData | null>(null);
  const [loading, setLoading] = useState(true);
  const { authData } = useAuth();

  // Convert backend status to frontend status
  const getStatusFromData = (data: UserStatusData): UserStatus => {
    if (data.isOnline) {
      return 'online';
    }
    
    // Check if user was seen recently (within 24 hours)
    const lastSeen = new Date(data.lastSeen);
    const now = new Date();
    const diffInHours = (now.getTime() - lastSeen.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return 'away';
    } else {
      return 'offline';
    }
  };

  // Fetch user status
  const fetchUserStatus = useCallback(async () => {
    if (!userId) return;
    
    try {
      setLoading(true);
      const status = await userService.getUserStatus(userId);
      setStatusData(status);
    } catch (error) {
      console.error('Failed to fetch user status:', error);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  // Update last seen for current user
  const updateLastSeen = useCallback(async () => {
    if (!authData?.user?.id) return;
    
    try {
      await userService.updateLastSeen();
    } catch (error) {
      console.error('Failed to update last seen:', error);
    }
  }, [authData?.user?.id]);

  // Listen for real-time status updates
  useStatusWebSocket((data) => {
    if (userId && data.userId === userId) {
      setStatusData(data);
    }
  });

  // Initial fetch
  useEffect(() => {
    fetchUserStatus();
  }, [fetchUserStatus]);

  // Update last seen periodically for current user
  useEffect(() => {
    if (!authData?.user?.id) return;

    const interval = setInterval(() => {
      updateLastSeen();
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, [authData?.user?.id, updateLastSeen]);

  return {
    statusData,
    status: statusData ? getStatusFromData(statusData) : 'offline',
    loading,
    refetch: fetchUserStatus,
    updateLastSeen,
  };
}; 