import { API_CONFIG } from '@/config/api';
import { useAuth } from '@/context/AuthContext';
import { Client } from '@stomp/stompjs';
import { useEffect, useRef } from 'react';
import SockJS from 'sockjs-client';

export interface UserStatusUpdate {
  userId: number;
  username: string;
  isOnline: boolean;
  statusText: string;
  statusColor: string;
  lastSeen: string;
  statusUpdatedAt: string;
}

export const useStatusWebSocket = (onStatusUpdate: (update: UserStatusUpdate) => void) => {
  const { authData } = useAuth();
  const stompClientRef = useRef<Client | null>(null);

  useEffect(() => {
    if (!authData?.user?.username) {
      return;
    }

    const client = new Client({
      brokerURL: API_CONFIG.WEBSOCKET_URL,
      webSocketFactory: () => new SockJS(API_CONFIG.WEBSOCKET_URL),
      reconnectDelay: 5000,
    });

    client.onConnect = (frame) => {
      console.log('[STATUS WEBSOCKET] Connected to status updates');

      // Subscribe to user status updates
      client.subscribe('/topic/user.status', (message) => {
        try {
          const statusUpdate = JSON.parse(message.body);
          onStatusUpdate(statusUpdate);
        } catch (error) {
          console.error('Failed to parse status update:', error);
        }
      });

      // Send an activity ping immediately on connect
      if (client.connected) {
        client.publish({
          destination: '/app/user.activity',
          body: JSON.stringify({ timestamp: Date.now() }),
        });
      }

      // Send periodic activity updates to keep user online
      const activityInterval = setInterval(() => {
        if (client.connected) {
          client.publish({
            destination: '/app/user.activity',
            body: JSON.stringify({ timestamp: Date.now() }),
          });
        }
      }, 30000); // Send activity every 30 seconds

      // Store interval for cleanup
      (client as any).activityInterval = activityInterval;
    };

    client.onStompError = (frame) => {
      console.error('Status WebSocket STOMP Error:', frame.headers['message'], frame.body);
    };

    client.onDisconnect = () => {
      console.log('[STATUS WEBSOCKET] Disconnected from status updates');
    };

    client.activate();
    stompClientRef.current = client;

    return () => {
      if (client?.active) {
        // Clear activity interval
        if ((client as any).activityInterval) {
          clearInterval((client as any).activityInterval);
        }
        client.deactivate();
      }
    };
  }, [authData?.user?.username, onStatusUpdate]);

  return {
    isConnected: stompClientRef.current?.connected || false,
  };
}; 