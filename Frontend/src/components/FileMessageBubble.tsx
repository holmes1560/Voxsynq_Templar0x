import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';

interface FileMessageBubbleProps {
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize?: number;
  onLongPress?: () => void;
}

const FileMessageBubble: React.FC<FileMessageBubbleProps> = ({
  fileName,
  fileUrl,
  fileType,
  fileSize,
  onLongPress,
}) => {
  const getFileIcon = (mimeType: string) => {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'videocam';
    if (mimeType.startsWith('audio/')) return 'musical-notes';
    if (mimeType.includes('pdf')) return 'document-text';
    if (mimeType.includes('word') || mimeType.includes('document')) return 'document';
    if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) return 'grid';
    if (mimeType.includes('powerpoint') || mimeType.includes('presentation')) return 'easel';
    if (mimeType.includes('zip') || mimeType.includes('rar')) return 'archive';
    return 'document';
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return '';
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  const handleFilePress = async () => {
    try {
      // For now, we'll just show an alert with file info
      // In a real app, you might want to open the file in a viewer or download it
      Alert.alert(
        'File Info',
        `Name: ${fileName}\nType: ${fileType}\nSize: ${formatFileSize(fileSize)}`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Share', onPress: handleShareFile },
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to open file.');
    }
  };

  const handleShareFile = async () => {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(fileUrl);
      } else {
        Alert.alert('Sharing not available', 'Sharing is not available on this device.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to share file.');
    }
  };

  const fileIcon = getFileIcon(fileType);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={handleFilePress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
    >
      <View style={styles.fileContainer}>
        <View style={styles.iconContainer}>
          <Ionicons name={fileIcon as any} size={32} color="#007AFF" />
        </View>
        <View style={styles.fileInfo}>
          <Text style={styles.fileName} numberOfLines={2}>
            {fileName}
          </Text>
          <Text style={styles.fileDetails}>
            {fileType} • {formatFileSize(fileSize)}
          </Text>
        </View>
        <View style={styles.downloadIcon}>
          <Ionicons name="download-outline" size={20} color="#666" />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    maxWidth: 280,
    minWidth: 200,
  },
  fileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8F9FA',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 8,
    backgroundColor: '#E3F2FD',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  fileInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 2,
  },
  fileDetails: {
    fontSize: 12,
    color: '#666',
  },
  downloadIcon: {
    padding: 4,
  },
});

export default FileMessageBubble; 