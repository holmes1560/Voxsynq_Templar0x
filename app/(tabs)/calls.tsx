import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
  Text,
  SafeAreaView,
  StatusBar,
  Animated,
  Image,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import CallActionBox from '../../components/CallActionBox';

const CallScreen = ({ 
  contactName = "Unknown Caller",
  contactAvatar = null,
  isIncoming = false,
  onEndCall,
  onAcceptCall,
  onDeclineCall 
}) => {
  const [isCameraOn, setIsCameraOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [callTimer, setCallTimer] = useState(0);
  const [isCallActive, setIsCallActive] = useState(!isIncoming);
  
  // Animation values
  const pulseAnim = React.useRef(new Animated.Value(1)).current;
  const fadeAnim = React.useRef(new Animated.Value(1)).current;

  // Call timer effect
  useEffect(() => {
    let interval;
    if (isCallActive) {
      interval = setInterval(() => {
        setCallTimer(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isCallActive]);

  // Pulse animation for incoming call
  useEffect(() => {
    if (isIncoming) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.1,
            duration: 1000,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1000,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      return () => pulse.stop();
    }
  }, [isIncoming]);

  const formatCallDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAcceptCall = () => {
    setIsCallActive(true);
    onAcceptCall?.();
  };

  const handleDeclineCall = () => {
    onDeclineCall?.();
  };

  const handleEndCall = () => {
    setIsCallActive(false);
    onEndCall?.();
  };

  return (
    <SafeAreaView style={styles.page}>
      <StatusBar barStyle="light-content" backgroundColor="#7b4e80" />
      
      {/* Background Gradient Effect */}
      <View style={styles.backgroundGradient} />
      
      {/* Call Info Section */}
      <View style={styles.callInfoContainer}>
        {/* Contact Avatar */}
        <Animated.View style={[
          styles.avatarContainer,
          { transform: [{ scale: pulseAnim }] }
        ]}>
          {contactAvatar ? (
            <Image source={{ uri: contactAvatar }} style={styles.contactAvatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarText}>
                {contactName.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Contact Name */}
        <Text style={styles.contactName}>{contactName}</Text>
        
        {/* Call Status */}
        <Text style={styles.callStatus}>
          {isIncoming ? "Incoming call..." : 
           isCallActive ? formatCallDuration(callTimer) : "Connecting..."}
        </Text>
      </View>

      {/* Camera Preview */}
      {isCameraOn && (
        <Animated.View style={[styles.cameraPreview, { opacity: fadeAnim }]}>
          <View style={styles.cameraContent}>
            <Text style={styles.cameraLabel}>You</Text>
          </View>
          
          {/* Camera Controls Overlay */}
          <View style={styles.cameraControls}>
            <Pressable style={styles.minimizeButton}>
              <Ionicons name="remove" size={16} color="white" />
            </Pressable>
          </View>
        </Animated.View>
      )}

      {/* Call Actions */}
      {isIncoming ? (
        // Incoming Call Actions
        <View style={styles.incomingCallActions}>
          <Pressable onPress={handleDeclineCall} style={styles.declineButton}>
            <MaterialCommunityIcons name="phone-hangup" size={30} color="white" />
          </Pressable>
          
          <Pressable onPress={handleAcceptCall} style={styles.acceptButton}>
            <MaterialCommunityIcons name="phone" size={30} color="white" />
          </Pressable>
        </View>
      ) : (
        // Active Call Actions
        <CallActionBox
          onEndCall={handleEndCall}
          onToggleCamera={setIsCameraOn}
          onToggleMicrophone={setIsMicOn}
          onReverseCamera={() => console.log('Reverse camera')}
          isCameraOn={isCameraOn}
          isMicOn={isMicOn}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: '#2196F3',
  },
  backgroundGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#2196F3',
    opacity: 0.9,
  },
  callInfoContainer: {
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 40,
  },
  avatarContainer: {
    marginBottom: 20,
  },
  contactAvatar: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarPlaceholder: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  avatarText: {
    fontSize: 60,
    color: 'white',
    fontWeight: 'bold',
  },
  contactName: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 8,
  },
  callStatus: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  cameraPreview: {
    width: 120,
    height: 160,
    backgroundColor: '#333',
    borderRadius: 20,
    position: 'absolute',
    right: 10,
    top: 100,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  cameraContent: {
    flex: 1,
    backgroundColor: '#ffff6e',
    justifyContent: 'flex-end',
    padding: 8,
  },
  cameraLabel: {
    color: '#333',
    fontSize: 12,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  cameraControls: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  minimizeButton: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 12,
    padding: 4,
  },
  incomingCallActions: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 60,
    paddingBottom: 60,
    paddingTop: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  acceptButton: {
    backgroundColor: '#4CAF50',
    padding: 20,
    borderRadius: 50,
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  declineButton: {
    backgroundColor: '#ff4444',
    padding: 20,
    borderRadius: 50,
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default CallScreen;