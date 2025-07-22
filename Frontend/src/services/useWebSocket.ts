import { useEffect, useState, useRef } from 'react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuth } from '@/context/AuthContext';

// Use a relative path. Expo's dev server will proxy this to your backend.
const WEBSOCKET_URL = 'http://192.168.0.151:8080/ws';

export const useWebSocket = (onMessageReceived: (message: any) => void) => {
  const { authData } = useAuth();
  const [isConnected, setIsConnected] = useState(false);
  const stompClientRef = useRef<Client | null>(null);

  useEffect(() => {
    if (!authData?.user?.username) {
      return;
    }

    const client = new Client({
      brokerURL: WEBSOCKET_URL,
      webSocketFactory: () => new SockJS(WEBSOCKET_URL),
      // debug: (str) => { console.log('STOMP: ' + str); },
      reconnectDelay: 5000,
    });

    client.onConnect = (frame) => {
      setIsConnected(true);

      const myUsername = authData.user.username;
      const subscriptionDestination = `/topic/messages.${myUsername}`;
      // Log exactly which topic this client is listening to.
      console.log(`[FRONTEND] User [${myUsername}] is SUBSCRIBING TO: ${subscriptionDestination}`);
      
      client.subscribe(subscriptionDestination, (message) => {
        const receivedMessage = JSON.parse(message.body);
        onMessageReceived(receivedMessage);
      });
    };

    client.onStompError = (frame) => {
      console.error('STOMP Error:', frame.headers['message'], frame.body);
    };

    client.activate();
    stompClientRef.current = client;

    return () => {
      if (client?.active) {
        client.deactivate();
        setIsConnected(false);
      }
    };
  }, [authData, onMessageReceived]);

  const sendMessage = (messagePayload: { content: string; recipientId: string; recipientUsername: string; }) => {
    if (stompClientRef.current?.connected && authData?.user) {
      const fullMessage = {
        senderId: authData.user.id,
        senderUsername: authData.user.username,
        ...messagePayload
      };

      stompClientRef.current.publish({
        destination: '/app/chat.privateMessage',
        body: JSON.stringify(fullMessage),
      });
    }
  };

  return { isConnected, sendMessage };
};