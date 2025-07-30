import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import React from 'react';
import { Alert } from 'react-native';
import CustomModal from './CustomModal';

interface CustomFileSelectionModalProps {
  visible: boolean;
  onClose: () => void;
  onImageSelected: (uri: string) => void;
  onFileSelected: (uri: string, fileName: string, fileType: string) => void;
}

const CustomFileSelectionModal: React.FC<CustomFileSelectionModalProps> = ({
  visible,
  onClose,
  onImageSelected,
  onFileSelected,
}) => {
  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera permissions are required.');
        return;
      }
      
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });
      
      if (!result.canceled && result.assets[0]) {
        onImageSelected(result.assets[0].uri);
        onClose();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo.');
    }
  };

  const handleChooseFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera roll permissions are required.');
        return;
      }
      
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });
      
      if (!result.canceled && result.assets[0]) {
        onImageSelected(result.assets[0].uri);
        onClose();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select image from gallery.');
    }
  };

  const handleChooseDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*', // Allow all file types
        copyToCacheDirectory: true,
      });
      
      if (!result.canceled && result.assets[0]) {
        const { uri, name, mimeType } = result.assets[0];
        onFileSelected(uri, name || 'document', mimeType || 'application/octet-stream');
        onClose();
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select document.');
    }
  };

  const actions = [
    {
      label: 'Take Photo',
      onPress: handleTakePhoto,
    },
    {
      label: 'Choose from Gallery',
      onPress: handleChooseFromGallery,
    },
    {
      label: 'Choose Document',
      onPress: handleChooseDocument,
    },
    {
      label: 'Cancel',
      onPress: onClose,
      color: '#FF3B30',
    },
  ];

  return (
    <CustomModal
      visible={visible}
      onClose={onClose}
      title="Choose File"
      subtitle="Select how you want to add a file to your message"
      actions={actions}
    />
  );
};

export default CustomFileSelectionModal; 