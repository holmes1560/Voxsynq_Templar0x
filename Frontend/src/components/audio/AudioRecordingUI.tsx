import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

interface AudioRecordingUIProps {
  isRecording: boolean;
  recordingTime: number;
  recordedDuration: number;
  isPlaying: boolean;
  onDelete: () => void;
  onPlayPause: () => void;
  onSend: () => void;
}

const AudioRecordingUI: React.FC<AudioRecordingUIProps> = ({
  isRecording,
  recordingTime,
  recordedDuration,
  isPlaying,
  onDelete,
  onPlayPause,
  onSend,
}) => {
  // No animated waveform for now
  return (
    <View style={styles.audioInterface}>
      <Text style={styles.recordingTimerTop}>
        {formatTime(recordedDuration || recordingTime)}
      </Text>
      <View style={styles.recordingWaveformContainer}>
        <View style={styles.recordingWaveform}>
          {[...Array(40)].map((_, index) => (
            <View
              key={index}
              style={styles.recordingBar}
            />
          ))}
        </View>
      </View>
      <View style={styles.audioControls}>
        <Pressable
          style={styles.audioControlButton}
          onPress={onDelete}
        >
          <Ionicons name="trash-outline" size={24} color="#F44336" />
        </Pressable>
        {/* Only show play/pause after recording is finished */}
        {!isRecording && (
          <Pressable
            style={styles.audioControlButton}
            onPress={onPlayPause}
          >
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={24}
              color="#2196F3"
            />
          </Pressable>
        )}
        <Pressable
          style={[styles.audioControlButton, styles.sendAudioButton]}
          onPress={onSend}
        >
          <Ionicons name="send" size={24} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  audioInterface: {
    backgroundColor: '#F0F8FF',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#E6F3FF',
    minHeight: 100,
    borderRadius: 20,
    marginHorizontal: 10,
    marginBottom: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 5,
  },
  recordingTimerTop: {
    color: '#0D47A1',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
  recordingWaveformContainer: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  recordingWaveform: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  recordingBar: {
    width: 3,
    height: 8,
    backgroundColor: '#64B5F6',
    borderRadius: 2,
    marginHorizontal: 0.5,
  },
  audioControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  audioControlButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E3F2FD',
  },
  sendAudioButton: {
    backgroundColor: '#2196F3',
  },
});

export default AudioRecordingUI; 