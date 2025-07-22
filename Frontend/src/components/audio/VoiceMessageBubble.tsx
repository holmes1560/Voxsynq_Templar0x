import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

interface VoiceMessageBubbleProps {
  isPlaying: boolean;
  onPlayPause: () => void;
  duration: number;
  timestamp: string;
  isMine?: boolean;
  showCheck?: boolean;
}

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const VoiceMessageBubble: React.FC<VoiceMessageBubbleProps> = ({ isPlaying, onPlayPause, duration, timestamp, isMine, showCheck }) => {
  return (
    <View style={[styles.voiceMessageContainer, isMine && styles.mine]}>
      <Pressable onPress={onPlayPause} style={styles.voiceIconContainer}>
        <Ionicons
          name={isPlaying ? 'pause' : 'play'}
          size={20}
          color="#fff"
        />
      </Pressable>
      <View style={styles.voiceWaveform}>
        {[...Array(15)].map((_, index) => (
          <View
            key={index}
            style={[
              styles.voiceBar,
              {
                height: 4 + Math.random() * 16,
              },
            ]}
          />
        ))}
      </View>
      <Text style={styles.voiceDuration}>{formatTime(duration)}</Text>
      <Text style={styles.voiceTimestamp}>{timestamp}</Text>
      {showCheck && isMine && (
        <Ionicons name="checkmark-done" size={16} color="#a0cfff" style={{ marginLeft: 4 }} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  voiceMessageContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    minWidth: 150,
    backgroundColor: '#eaf4ff',
    borderRadius: 18,
    marginBottom: 10,
    maxWidth: '80%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  mine: {
    alignSelf: 'flex-end',
    backgroundColor: '#d2eaff',
  },
  voiceIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2196F3',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 3,
  },
  voiceWaveform: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    flex: 1,
    height: 24,
    gap: 2,
  },
  voiceBar: {
    width: 2.5,
    backgroundColor: '#64B5F6',
    borderRadius: 1.5,
  },
  voiceDuration: {
    fontSize: 14,
    color: '#2196F3',
    fontWeight: 'bold',
    marginLeft: 8,
    minWidth: 40,
    textAlign: 'center',
  },
  voiceTimestamp: {
    fontSize: 12,
    color: '#888',
    marginLeft: 8,
  },
});

export default VoiceMessageBubble; 