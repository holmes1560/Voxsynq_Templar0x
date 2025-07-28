import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

interface CallTimerProps {
  startTime?: number;
  isActive: boolean;
  style?: any;
}

const CallTimer: React.FC<CallTimerProps> = ({ startTime, isActive, style }) => {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!isActive || !startTime) {
      setElapsed(0);
      return;
    }

    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);

    return () => clearInterval(timer);
  }, [isActive, startTime]);

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min}:${sec.toString().padStart(2, '0')}`;
  };

  if (!isActive) {
    return null;
  }

  return (
    <Text style={[styles.timer, style]}>
      {formatTime(elapsed)}
    </Text>
  );
};

const styles = StyleSheet.create({
  timer: {
    fontSize: 16,
    color: '#2196F3',
    fontWeight: '500',
    fontFamily: 'System',
  },
});

export default CallTimer; 