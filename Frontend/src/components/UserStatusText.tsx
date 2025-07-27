import React from 'react';
import { StyleSheet, Text } from 'react-native';

interface UserStatusTextProps {
  statusText: string;
  statusColor: string;
  size?: 'small' | 'medium' | 'large';
}

const UserStatusText: React.FC<UserStatusTextProps> = ({ 
  statusText, 
  statusColor, 
  size = 'medium' 
}) => {
  const getTextStyle = () => {
    switch (size) {
      case 'small':
        return styles.textSmall;
      case 'large':
        return styles.textLarge;
      default:
        return styles.textMedium;
    }
  };

  return (
    <Text style={[getTextStyle(), { color: statusColor }]}>
      {statusText}
    </Text>
  );
};

const styles = StyleSheet.create({
  textSmall: {
    fontSize: 12,
    fontWeight: '400',
  },
  textMedium: {
    fontSize: 14,
    fontWeight: '500',
  },
  textLarge: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default UserStatusText; 