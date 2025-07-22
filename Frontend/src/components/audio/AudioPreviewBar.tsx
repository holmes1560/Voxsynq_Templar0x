import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

interface AudioPreviewBarProps {
  duration: number;
  isPlaying: boolean;
  onPlayPause: () => void;
  onSend: () => void;
  onCancel: () => void;
  isUploading?: boolean;
}

const formatMillis = (ms?: number) => {
  if (!ms) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
};

const AudioPreviewBar: React.FC<AudioPreviewBarProps> = ({ duration, isPlaying, onPlayPause, onSend, onCancel, isUploading }) => (
  <View style={styles.container}>
    <Pressable style={styles.circleButton} onPress={onCancel}>
      <Ionicons name="close" size={28} color="#2196F3" />
    </Pressable>
    <Pressable style={styles.circleButton} onPress={onPlayPause}>
      <Ionicons name={isPlaying ? 'pause' : 'play'} size={28} color="#2196F3" />
    </Pressable>
    <Text style={styles.timer}>{formatMillis(duration)}</Text>
    <Pressable style={styles.circleButton} onPress={onSend} disabled={isUploading}>
      <Ionicons name="arrow-forward" size={28} color={isUploading ? '#aaa' : '#2196F3'} />
    </Pressable>
    {isUploading && <ActivityIndicator style={{ marginLeft: 10 }} color="#007AFF" />}
  </View>
);

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eaf4ff',
    borderRadius: 20,
    padding: 16,
    margin: 8,
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  timer: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    color: '#2196F3',
    fontWeight: 'bold',
  },
  circleButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    marginHorizontal: 8,
  },
});

export default AudioPreviewBar; 