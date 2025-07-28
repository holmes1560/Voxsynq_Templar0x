import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useCallSignal } from '../context/CallSignalContext';

interface CallControlsProps {
  callType: 'VOICE' | 'VIDEO';
  onEndCall: () => void;
  style?: any;
}

const CallControls: React.FC<CallControlsProps> = ({ callType, onEndCall, style }) => {
  const { callState, toggleMute, toggleCamera, toggleSpeaker } = useCallSignal();

  return (
    <View style={[styles.container, style]}>
      {/* Camera Reverse Button (Video only) */}
      {callType === 'VIDEO' && (
        <Pressable 
          onPress={() => {/* TODO: Implement camera reverse */}} 
          style={[styles.controlButton, !callState.isCameraOn && styles.disabledButton]}
          disabled={!callState.isCameraOn}
        >
          <Ionicons name="camera-reverse" size={28} color="white" />
        </Pressable>
      )}

      {/* Camera Toggle Button (Video only) */}
      {callType === 'VIDEO' && (
        <Pressable 
          onPress={toggleCamera} 
          style={[styles.controlButton, !callState.isCameraOn && styles.activeButton]}
        >
          <MaterialCommunityIcons 
            name={callState.isCameraOn ? "camera" : "camera-off"} 
            size={28} 
            color="white" 
          />
        </Pressable>
      )}

      {/* Microphone Toggle Button */}
      <Pressable 
        onPress={toggleMute} 
        style={[styles.controlButton, !callState.isMuted && styles.activeButton]}
      >
        <MaterialCommunityIcons 
          name={callState.isMuted ? "microphone-off" : "microphone"} 
          size={28} 
          color="white" 
        />
      </Pressable>

      {/* Speaker Toggle Button */}
      <Pressable 
        onPress={toggleSpeaker} 
        style={[styles.controlButton, callState.isSpeakerOn && styles.activeButton]}
      >
        <Ionicons name="volume-high" size={24} color="white" />
      </Pressable>

      {/* End Call Button */}
      <Pressable onPress={onEndCall} style={[styles.controlButton, styles.endCallButton]}>
        <MaterialCommunityIcons name="phone-hangup" size={30} color="white" />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    backgroundColor: 'rgba(227,242,253,0.85)',
    borderRadius: 24,
    margin: 18,
    padding: 10,
    shadowColor: '#E3F2FD',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  controlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 4,
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.10,
    shadowRadius: 6,
  },
  activeButton: {
    backgroundColor: '#2196F3',
    shadowColor: '#2196F3',
    shadowOpacity: 0.18,
  },
  disabledButton: {
    opacity: 0.5,
  },
  endCallButton: {
    backgroundColor: '#F44336',
    shadowColor: '#F44336',
    shadowOpacity: 0.18,
  },
});

export default CallControls; 