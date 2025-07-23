import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

interface AudioPreviewBarProps {
  duration: number;
  isPlaying: boolean;
  onPlayPause: () => void;
  onSend: () => void;
  onCancel: () => void;
  isUploading?: boolean;
  waveform?: number[]; // Optional: waveform data (array of amplitudes 0-1)
  progress?: number; // Optional: playback progress (0-1)
}

const formatMillis = (ms?: number) => {
  if (!ms) return '0:00';
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${sec.toString().padStart(2, '0')}`;
};

const WAVEFORM_WIDTH = 180;
const WAVEFORM_HEIGHT = 18;
const WAVEFORM_POINTS = 32;

function generateDottedWaveform(points = WAVEFORM_POINTS) {
  // Generates a subtle dotted waveform for the preview
  return Array.from({ length: points }, (_, i) => {
    // Dots alternate up/down for a subtle effect
    const y = i % 2 === 0 ? WAVEFORM_HEIGHT * 0.45 : WAVEFORM_HEIGHT * 0.55;
    return { x: (i / (points - 1)) * WAVEFORM_WIDTH, y };
  });
}

const AudioPreviewBar: React.FC<AudioPreviewBarProps> = ({
  duration,
  isPlaying,
  onPlayPause,
  onSend,
  onCancel,
  isUploading,
  waveform,
  progress = 0,
}) => {
  // The waveform is now a single, straight, horizontal dotted line
  const centerY = WAVEFORM_HEIGHT / 2;

  return (
    <View style={styles.container}>
      <View style={styles.innerBox}>
        <Pressable style={styles.circleButton} onPress={onCancel}>
          <Ionicons name="close" size={28} color="#2196F3" />
        </Pressable>
        <View style={styles.centerColumn}>
          <Text style={styles.timer}>{formatMillis(duration)}</Text>
          <Svg width={WAVEFORM_WIDTH} height={WAVEFORM_HEIGHT} style={styles.waveformSvg}>
            <Line
              x1={0}
              y1={centerY}
              x2={WAVEFORM_WIDTH}
              y2={centerY}
              stroke="#2196F3"
              strokeWidth={2}
              strokeDasharray="4,8"
              strokeLinecap="round"
              opacity={0.5}
            />
          </Svg>
        </View>
        <Pressable style={styles.circleButton} onPress={onPlayPause}>
          <Ionicons name={isPlaying ? 'pause' : 'play'} size={28} color="#2196F3" />
        </Pressable>
        <Pressable style={styles.circleButton} onPress={onSend} disabled={isUploading}>
          <Ionicons name="arrow-forward" size={28} color="#2196F3" />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 32,
  },
  innerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5fbff',
    borderRadius: 20,
    paddingVertical: 24,
    paddingHorizontal: 18,
    width: 340,
    justifyContent: 'space-between',
    shadowColor: 'transparent',
  },
  circleButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: '#2196F3',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    marginHorizontal: 4,
  },
  centerColumn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  timer: {
    fontSize: 16,
    color: '#2196F3',
    fontWeight: '500',
    marginBottom: 2,
    textAlign: 'center',
  },
  waveformSvg: {
    marginTop: 2,
  },
});

export default AudioPreviewBar; 