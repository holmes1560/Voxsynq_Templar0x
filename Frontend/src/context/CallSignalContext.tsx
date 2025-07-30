import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useCallWebSocket } from '../services/useWebSocket';
import { useAuth, useSafeUser } from './AuthContext';

export interface CallSignal {
  type: 'CALL_OFFER' | 'CALL_ANSWER' | 'CALL_ICE' | 'CALL_END' | 'CALL_REJECT' | 'SWITCH_TO_VIDEO';
  fromUserId: number;
  toUserId: number;
  sdp?: string;
  iceCandidate?: string;
  callId?: number;
  fromUserName?: string;
  callStartTime?: number;
  callType?: 'VOICE' | 'VIDEO';
}

export interface CallState {
  isInCall: boolean;
  callId?: number;
  callType?: 'VOICE' | 'VIDEO';
  remoteUserId?: number;
  remoteUserName?: string;
  isCaller: boolean;
  callStartTime?: number;
  isConnected: boolean;
  isMuted: boolean;
  isCameraOn: boolean;
  isSpeakerOn: boolean;
  shouldNavigateToCall?: boolean;
  callAnswerMessage?: CallSignal;
}

interface CallSignalContextType {
  sendCallSignal: (signal: CallSignal) => void;
  callState: CallState;
  setCallState: React.Dispatch<React.SetStateAction<CallState>>;
  endCall: () => void;
  toggleMute: () => void;
  toggleCamera: () => void;
  toggleSpeaker: () => void;
  isConnected: boolean;
  incomingCall: CallSignal | null;
  setIncomingCall: React.Dispatch<React.SetStateAction<CallSignal | null>>;
  clearNavigationFlags: () => void;
}

const CallSignalContext = createContext<CallSignalContextType | undefined>(undefined);

export const CallSignalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { authData } = useAuth();
  const { user, userId } = useSafeUser();
  const [callState, setCallState] = useState<CallState>({
    isInCall: false,
    isCaller: false,
    isConnected: false,
    isMuted: false,
    isCameraOn: true,
    isSpeakerOn: false,
  });
  const [incomingCall, setIncomingCall] = useState<CallSignal | null>(null);

  const pendingSignals = useRef<CallSignal[]>([]);
  const reconnectTimeout = useRef<NodeJS.Timeout | null>(null);

  // Add debugging for userId
  React.useEffect(() => {
    console.log('[CallSignal] UserId changed:', userId);
  }, [userId]);

  const handleCallMessage = useCallback((message: CallSignal) => {
    console.log('[CallSignal] Received message:', message);

    switch (message.type) {
      case 'CALL_OFFER':
        // Handle incoming call offer
        if (message.toUserId === userId) {
          // Show incoming call UI by setting the incoming call state
          console.log('[CallSignal] Incoming call from:', message.fromUserName);
          setIncomingCall(message);
        }
        break;

      case 'CALL_ANSWER':
        // Handle call answer
        if (message.callId === callState.callId) {
          setCallState(prev => ({
            ...prev,
            isConnected: true,
            callStartTime: message.callStartTime,
          }));
        } else {
          // This is for the caller receiving the answer
          // The caller should navigate to the call screen with synchronized start time
          console.log('[CallSignal] Call answered, navigating to call screen');
          // We'll use a callback to navigate from the layout
          // For now, we'll set a flag that the layout can check
          setCallState(prev => ({
            ...prev,
            isConnected: true,
            callStartTime: message.callStartTime,
            shouldNavigateToCall: true,
            callAnswerMessage: message,
          }));
        }
        break;

      case 'CALL_END':
      case 'CALL_REJECT':
      case 'NO_ANSWER':
      case 'MISSED':
        // Handle call end/reject/timeout/missed
        if (message.callId === callState.callId) {
          // Optionally show an alert for timeout/missed
          if (message.type === 'NO_ANSWER') {
            Alert.alert('Call Ended', 'The call was not answered.');
          } else if (message.type === 'MISSED') {
            Alert.alert('Missed Call', 'You missed a call.');
          }
          endCall();
        }
        // Clear incoming call if it exists
        setIncomingCall(null);
        break;

      case 'CALL_ICE':
        // Handle ICE candidate
        console.log('[CallSignal] ICE candidate received');
        break;

      case 'SWITCH_TO_VIDEO':
        // Handle switch to video call
        if (message.callId === callState.callId) {
          setCallState(prev => ({
            ...prev,
            callType: 'VIDEO',
          }));
        }
        break;

      default:
        console.warn('[CallSignal] Unknown message type:', message.type);
    }
  }, [userId, callState.callId]);

  // Only connect to WebSocket if we have a valid userId
  const { sendCallSignal: sendSignal, isConnected } = useCallWebSocket(
    userId && userId > 0 ? userId : 0,
    handleCallMessage
  );

  // Add debugging for WebSocket connection
  React.useEffect(() => {
    console.log('[CallSignal] WebSocket connection status:', isConnected, 'userId:', userId);
  }, [isConnected, userId]);

  const sendCallSignal = useCallback((signal: CallSignal) => {
    if (!isConnected) {
      // Queue signal for when connection is restored
      pendingSignals.current.push(signal);
      console.warn('[CallSignal] Connection not available, queuing signal');
      return;
    }

    try {
      sendSignal(signal);
      console.log('[CallSignal] Sent signal:', signal);
    } catch (error) {
      console.error('[CallSignal] Failed to send signal:', error);
      Alert.alert('Error', 'Failed to send call signal. Please try again.');
    }
  }, [isConnected, sendSignal]);

  const endCall = useCallback(() => {
    if (callState.isInCall && callState.callId && callState.remoteUserId && userId) {
      sendCallSignal({
        type: 'CALL_END',
        fromUserId: userId,
        toUserId: callState.remoteUserId,
        callId: callState.callId,
      });
    }

    setCallState({
      isInCall: false,
      isCaller: false,
      isConnected: false,
      isMuted: false,
      isCameraOn: true,
      isSpeakerOn: false,
    });
  }, [callState.isInCall, callState.callId, callState.remoteUserId, userId, sendCallSignal]);

  const toggleMute = useCallback(() => {
    setCallState(prev => ({
      ...prev,
      isMuted: !prev.isMuted,
    }));
  }, []);

  const toggleCamera = useCallback(() => {
    setCallState(prev => ({
      ...prev,
      isCameraOn: !prev.isCameraOn,
    }));
  }, []);

  const toggleSpeaker = useCallback(() => {
    setCallState(prev => ({
      ...prev,
      isSpeakerOn: !prev.isSpeakerOn,
    }));
  }, []);

  const clearNavigationFlags = useCallback(() => {
    setCallState(prev => ({
      ...prev,
      shouldNavigateToCall: false,
      callAnswerMessage: undefined,
    }));
  }, []);

  // Handle reconnection and send pending signals
  React.useEffect(() => {
    if (isConnected && pendingSignals.current.length > 0) {
      console.log('[CallSignal] Sending pending signals:', pendingSignals.current.length);
      pendingSignals.current.forEach(signal => {
        sendSignal(signal);
      });
      pendingSignals.current = [];
    }
  }, [isConnected, sendSignal]);

  // Auto-end call if connection is lost
  React.useEffect(() => {
    if (callState.isInCall && !isConnected) {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
      
      reconnectTimeout.current = setTimeout(() => {
        if (!isConnected) {
          console.warn('[CallSignal] Connection lost, ending call');
          endCall();
        }
      }, 10000); // 10 second timeout
    }

    return () => {
      if (reconnectTimeout.current) {
        clearTimeout(reconnectTimeout.current);
      }
    };
  }, [isConnected, callState.isInCall, endCall]);

  // Heartbeat: send every 30 seconds while in a call
  React.useEffect(() => {
    let heartbeatInterval: NodeJS.Timeout | null = null;
    if (callState.isInCall && callState.callId && callState.remoteUserId && userId) {
      heartbeatInterval = setInterval(() => {
        if (userId) { // Double check in case authData becomes null
          sendCallSignal({
            type: 'CALL_HEARTBEAT',
            fromUserId: userId,
            toUserId: callState.remoteUserId,
            callId: callState.callId,
          });
        }
      }, 30000); // 30 seconds
    }
    return () => {
      if (heartbeatInterval) clearInterval(heartbeatInterval);
    };
  }, [callState.isInCall, callState.callId, callState.remoteUserId, userId, sendCallSignal]);

  // Clear call state when auth data becomes null (logout)
  React.useEffect(() => {
    if (!userId && callState.isInCall) {
      console.log('[CallSignal] Auth data cleared, ending call');
      setCallState({
        isInCall: false,
        isCaller: false,
        isConnected: false,
        isMuted: false,
        isCameraOn: true,
        isSpeakerOn: false,
      });
    }
  }, [userId, callState.isInCall]);

  const contextValue: CallSignalContextType = {
    sendCallSignal,
    callState,
    setCallState,
    endCall,
    toggleMute,
    toggleCamera,
    toggleSpeaker,
    isConnected,
    incomingCall,
    setIncomingCall,
    clearNavigationFlags,
  };

  return (
    <CallSignalContext.Provider value={contextValue}>
      {children}
    </CallSignalContext.Provider>
  );
};

export const useCallSignal = () => {
  const context = useContext(CallSignalContext);
  if (context === undefined) {
    throw new Error('useCallSignal must be used within a CallSignalProvider');
  }
  return context;
}; 