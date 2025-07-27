import React from 'react';
import { StyleSheet, View } from 'react-native';

export type UserStatus = 'online' | 'offline' | 'away';

interface StatusIndicatorProps {
  status: UserStatus;
  size?: 'small' | 'large';
  showIndicator?: boolean;
}

const StatusIndicator: React.FC<StatusIndicatorProps> = ({ 
  status, 
  size = 'small', 
  showIndicator = true 
}) => {
  if (!showIndicator) {
    return null;
  }

  // Choose the style based on the size prop
  const indicatorStyle = size === 'large' ? styles.indicatorLarge : styles.indicatorSmall;

  // Get color based on status
  const getStatusColor = () => {
    switch (status) {
      case 'online':
        return '#4CAF50'; // Green
      case 'away':
        return '#FF9800'; // Orange/Yellow
      case 'offline':
        return '#F44336'; // Red
      default:
        return '#9E9E9E'; // Gray
    }
  };

  return (
    <View 
      style={[
        styles.indicatorBase, 
        indicatorStyle, 
        { backgroundColor: getStatusColor() }
      ]} 
    />
  );
};

const styles = StyleSheet.create({
  // Base styles common to both sizes
  indicatorBase: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#fff', // White border makes it stand out
  },
  // Style for the smaller dot in the chat header
  indicatorSmall: {
    width: 15,
    height: 15,
    borderRadius: 7.5,
    bottom: 0,
    right: 0,
  },
  // Style for the larger dot on the contact info screen
  indicatorLarge: {
    width: 24, // Bigger
    height: 24,
    borderRadius: 12, // Bigger
    bottom: 5, // Positioned slightly up from the bottom edge
    right: 5,  // Positioned slightly in from the right edge
    borderWidth: 3, // A thicker border to match
  },
});

export default StatusIndicator;