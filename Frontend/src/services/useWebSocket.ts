import { useAuth } from '@/context/AuthContext';
import { Client } from '@stomp/stompjs';
import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useRef, useState } from 'react';
import SockJS from 'sockjs-client';
import { API_CONFIG } from '../config/api';

// Use a relative path. Expo's dev server will proxy this to your backend.
const WEBSOCKET_URL = API_CONFIG.WEBSOCKET_URL;

// Unified WebSocket Manager
class WebSocketManager {
  private static instance: WebSocketManager;
  private client: Client | null = null;
  private subscriptions: Map<string, (message: any) => void> = new Map();
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;
  private reconnectDelay = 5000;
  private isConnecting = false;

  static getInstance(): WebSocketManager {
    if (!WebSocketManager.instance) {
      WebSocketManager.instance = new WebSocketManager();
    }
    return WebSocketManager.instance;
  }

  async connect(token?: string | null): Promise<void> {
    if (this.isConnecting || this.client?.connected) {
      console.log('[WebSocket] Already connecting or connected, skipping');
      return;
    }

    this.isConnecting = true;
    console.log('[WebSocket] Starting connection process');
    
    try {
      const socketUrl = token ? `${WEBSOCKET_URL}?token=${token}` : WEBSOCKET_URL;
      console.log('[WebSocket] Connecting to:', socketUrl);
      
      this.client = new Client({
        brokerURL: WEBSOCKET_URL,
        webSocketFactory: () => new SockJS(socketUrl),
        reconnectDelay: this.reconnectDelay,
        heartbeatIncoming: 4000,
        heartbeatOutgoing: 4000,
        debug: (str) => { console.log('STOMP: ' + str); },
      });

      this.client.onConnect = () => {
        console.log('[WebSocket] Connected successfully');
        this.reconnectAttempts = 0;
        this.isConnecting = false;
        
        // Resubscribe to all topics after connection is established
        console.log('[WebSocket] Resubscribing to topics:', this.subscriptions.size);
        this.subscriptions.forEach((callback, topic) => {
          console.log('[WebSocket] Resubscribing to topic:', topic);
          this.subscribe(topic, callback);
        });
      };

      this.client.onStompError = (frame) => {
        console.error('[WebSocket] STOMP Error:', frame.headers['message'], frame.body);
        this.handleReconnect();
      };

      this.client.onWebSocketError = (error) => {
        console.error('[WebSocket] WebSocket Error:', error);
        this.handleReconnect();
      };

      this.client.onWebSocketClose = () => {
        console.log('[WebSocket] Connection closed');
        this.isConnecting = false;
        this.handleReconnect();
      };

      console.log('[WebSocket] Activating client');
      await this.client.activate();
    } catch (error) {
      console.error('[WebSocket] Connection failed:', error);
      this.isConnecting = false;
      this.handleReconnect();
    }
  }

  private handleReconnect(): void {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('[WebSocket] Max reconnection attempts reached');
      return;
    }

    this.reconnectAttempts++;
    const delay = this.reconnectDelay * Math.pow(2, this.reconnectAttempts - 1);
    
    setTimeout(() => {
      console.log(`[WebSocket] Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      this.connect();
    }, delay);
  }

  subscribe(topic: string, callback: (message: any) => void): void {
    if (!this.client?.connected) {
      console.warn('[WebSocket] Cannot subscribe: not connected');
      return;
    }

    try {
      const subscription = this.client.subscribe(topic, (message) => {
        try {
          const body = JSON.parse(message.body);
          console.log(`[WebSocket] Received message on ${topic}:`, body);
          callback(body);
        } catch (error) {
          console.error('[WebSocket] Failed to parse message:', error);
        }
      });
      
      this.subscriptions.set(topic, callback);
      console.log(`[WebSocket] Subscribed to ${topic}`);
    } catch (error) {
      console.error('[WebSocket] Failed to subscribe:', error);
    }
  }

  unsubscribe(topic: string): void {
    if (!this.client?.connected) {
      console.warn('[WebSocket] Cannot unsubscribe: not connected');
      return;
    }

    try {
      this.subscriptions.delete(topic);
      console.log(`[WebSocket] Unsubscribed from ${topic}`);
    } catch (error) {
      console.error('[WebSocket] Failed to unsubscribe:', error);
    }
  }

  sendMessage(destination: string, message: any): void {
    if (!this.client?.connected) {
      console.warn('[WebSocket] Cannot send message: not connected');
      return;
    }

    try {
      this.client.publish({
        destination,
        body: JSON.stringify(message),
      });
      console.log(`[WebSocket] Sent message to ${destination}:`, message);
    } catch (error) {
      console.error('[WebSocket] Failed to send message:', error);
    }
  }

  disconnect(): void {
    if (this.client?.active) {
      this.client.deactivate();
    }
    this.subscriptions.clear();
    this.reconnectAttempts = 0;
    this.isConnecting = false;
  }

  isConnected(): boolean {
    return this.client?.connected || false;
  }
}

// Hook for private chat messages
export const useWebSocket = (onMessageReceived: (message: any) => void) => {
  const { authData } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const manager = useRef(WebSocketManager.getInstance());

  useEffect(() => {
    if (!authData?.user?.username) return;

    const connectAndSubscribe = async () => {
      try {
        const token = await SecureStore.getItemAsync('authToken');
        await manager.current.connect(token);
        
        const topic = `/topic/messages.${authData.user?.username}`;
        manager.current.subscribe(topic, onMessageReceived);
        
        setIsConnected(true);
      } catch (error) {
        console.error('[useWebSocket] Connection failed:', error);
      }
    };

    connectAndSubscribe();

    return () => {
      manager.current.unsubscribe(`/topic/messages.${authData.user?.username}`);
    };
  }, [authData?.user?.username, onMessageReceived]);

  const sendMessage = useCallback((messagePayload: any) => {
    if (!authData?.user) return;
    
    const fullMessage = {
      senderId: authData.user.id,
      senderUsername: authData.user.username,
      ...messagePayload
    };

    manager.current.sendMessage('/app/chat.privateMessage', fullMessage);
  }, [authData?.user]);

  return { isConnected, sendMessage };
};

// Hook for group chat messages
export const useGroupWebSocket = (onGroupUpdate: (group: any) => void) => {
  const { authData } = useAuth();
  const manager = useRef(WebSocketManager.getInstance());

  useEffect(() => {
    if (!authData?.user?.username) return;

    const topic = `/topic/group.${authData.user?.username}`;
    manager.current.subscribe(topic, onGroupUpdate);

    return () => {
      manager.current.unsubscribe(topic);
    };
  }, [authData?.user?.username, onGroupUpdate]);
};

// Hook for call signaling
export const useCallWebSocket = (userId: number, onCallMessage: (message: any) => void) => {
  const { authData } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const manager = useRef(WebSocketManager.getInstance());

  useEffect(() => {
    console.log('[useCallWebSocket] Effect triggered - userId:', userId, 'authData.user.id:', authData?.user?.id);
    
    if (!userId || !authData?.user?.id) {
      console.log('[useCallWebSocket] Missing userId or authData, disconnecting');
      // Disconnect if we don't have valid auth data
      if (isConnected) {
        setIsConnected(false);
        manager.current.disconnect();
      }
      return;
    }

    const connectAndSubscribe = async () => {
      try {
        console.log('[useCallWebSocket] Attempting to connect with userId:', userId);
        const token = await SecureStore.getItemAsync('authToken');
        if (!token) {
          console.warn('[useCallWebSocket] No token available, skipping connection');
          return;
        }
        
        console.log('[useCallWebSocket] Token found, connecting to WebSocket');
        await manager.current.connect(token);
        
        // Wait a bit for the connection to be fully established
        setTimeout(() => {
          if (manager.current.isConnected()) {
            const topic = `/topic/call/${userId}`;
            console.log('[useCallWebSocket] Subscribing to topic:', topic);
            manager.current.subscribe(topic, onCallMessage);
            console.log('[useCallWebSocket] Successfully connected and subscribed');
            setIsConnected(true);
          } else {
            console.warn('[useCallWebSocket] WebSocket not connected, retrying subscription later');
            // Retry subscription after a delay
            setTimeout(() => {
              if (manager.current.isConnected()) {
                const topic = `/topic/call/${userId}`;
                console.log('[useCallWebSocket] Retrying subscription to topic:', topic);
                manager.current.subscribe(topic, onCallMessage);
                setIsConnected(true);
              }
            }, 1000);
          }
        }, 500);
        
      } catch (error) {
        console.error('[useCallWebSocket] Connection failed:', error);
        setIsConnected(false);
      }
    };

    connectAndSubscribe();

    return () => {
      if (userId) {
        console.log('[useCallWebSocket] Cleaning up subscription for userId:', userId);
        manager.current.unsubscribe(`/topic/call/${userId}`);
      }
    };
  }, [userId, authData?.user?.id, onCallMessage]);

  // Cleanup effect when auth data becomes null
  useEffect(() => {
    if (!authData?.user?.id && isConnected) {
      console.log('[useCallWebSocket] Auth data cleared, disconnecting');
      setIsConnected(false);
      manager.current.disconnect();
    }
  }, [authData?.user?.id, isConnected]);

  const sendCallSignal = useCallback((signal: any) => {
    if (!authData?.user) {
      console.warn('[useCallWebSocket] Cannot send signal: no auth data');
      return;
    }
    console.log('[useCallWebSocket] Sending signal:', signal);
    manager.current.sendMessage('/app/call.signal', signal);
  }, [authData?.user]);

  return { isConnected, sendCallSignal };
};

// Hook for group read status updates
export const useGroupReadStatusWebSocket = (groupId: number, onReadStatusUpdate: (statuses: Record<number, number>) => void) => {
  const { authData } = useAuth();
  const manager = useRef(WebSocketManager.getInstance());

  useEffect(() => {
    if (!authData?.user?.id || !groupId) return;

    const topic = `/topic/read-status.group.${groupId}.user.${authData.user.id}`;
    manager.current.subscribe(topic, onReadStatusUpdate);

    return () => {
      manager.current.unsubscribe(topic);
    };
  }, [authData?.user?.id, groupId, onReadStatusUpdate]);
};

// Hook for private chat read status updates
export const usePrivateReadStatusWebSocket = (otherUserId: number, onReadStatusUpdate: (payload: { userId: number, otherUserId: number, lastReadTimestamp: number }) => void) => {
  const { authData } = useAuth();
  const manager = useRef(WebSocketManager.getInstance());

  useEffect(() => {
    if (!authData?.user?.id || !otherUserId) return;

    const topic = `/topic/read-status.private.user.${authData.user.id}.other.${otherUserId}`;
    manager.current.subscribe(topic, onReadStatusUpdate);

    return () => {
      manager.current.unsubscribe(topic);
    };
  }, [authData?.user?.id, otherUserId, onReadStatusUpdate]);
};