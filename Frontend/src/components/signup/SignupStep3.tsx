import { fileService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import React, { useState } from 'react';
import { Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

interface SignupStep3Props {
  profilePictureUrl: string;
  setProfilePictureUrl: (url: string) => void;
  localImageUri: string;
  setLocalImageUri: (uri: string) => void;
  bio: string;
  setBio: (bio: string) => void;
  gender: string;
  setGender: (gender: string) => void;
  onComplete: () => void;
  onBack: () => void;
  onSkip: () => void;
  isLoading: boolean;
  loadingMessage: string;
}

const SignupStep3: React.FC<SignupStep3Props> = ({
  profilePictureUrl,
  setProfilePictureUrl,
  localImageUri,
  setLocalImageUri,
  bio,
  setBio,
  gender,
  setGender,
  onComplete,
  onBack,
  onSkip,
  isLoading,
  loadingMessage,
}) => {
  const [showGenderPicker, setShowGenderPicker] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const genderOptions = [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' },
    { value: 'prefer-not-to-say', label: 'Prefer not to say' },
  ];

  const uploadImage = async (uri: string) => {
    try {
      setIsUploading(true);
      const uploadedUrl = await fileService.upload(uri);
      console.log('Image uploaded successfully:', uploadedUrl);
      return uploadedUrl;
    } catch (error) {
      console.error('Error uploading image:', error);
      Alert.alert('Error', 'Failed to upload image. Please try again.');
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  const pickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        // Store the local URI for later upload after signup
        setLocalImageUri(result.assets[0].uri);
        setProfilePictureUrl(result.assets[0].uri); // Show preview
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to pick image');
    }
  };

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission needed', 'Camera permission is required to take a photo');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets[0]) {
        // Store the local URI for later upload after signup
        setLocalImageUri(result.assets[0].uri);
        setProfilePictureUrl(result.assets[0].uri); // Show preview
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const showImagePickerOptions = () => {
    Alert.alert(
      'Profile Picture',
      'Choose an option',
      [
        { text: 'Take Photo', onPress: takePhoto },
        { text: 'Choose from Gallery', onPress: pickImage },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleComplete = () => {
    onComplete();
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <Text style={styles.title}>Profile Setup</Text>
        <Text style={styles.subtitle}>Add your personal touch</Text>
      </View>

      <View style={styles.form}>
        {/* Profile Picture */}
        <View style={styles.profilePictureContainer}>
          <Pressable style={styles.profilePictureButton} onPress={showImagePickerOptions}>
            {(localImageUri || profilePictureUrl) ? (
              <Image source={{ uri: localImageUri || profilePictureUrl }} style={styles.profilePicture} />
            ) : (
              <View style={styles.profilePicturePlaceholder}>
                <Ionicons name="camera" size={40} color="#666" />
                <Text style={styles.profilePictureText}>Add Photo</Text>
              </View>
            )}
            <View style={styles.editIcon}>
              <Ionicons name="pencil" size={16} color="#fff" />
            </View>
          </Pressable>
          {isLoading && (
            <View style={styles.uploadingOverlay}>
              <Ionicons name="cloud-upload" size={24} color="#2196F3" />
              <Text style={styles.uploadingText}>{loadingMessage}</Text>
            </View>
          )}
        </View>

        {/* Bio Input */}
        <View style={styles.inputContainer}>
          <Ionicons name="chatbubble" size={20} color="#666" style={styles.inputIcon} />
          <TextInput
            style={[styles.textInput, styles.bioInput]}
            placeholder="Tell us about yourself (optional)"
            placeholderTextColor="#999"
            value={bio}
            onChangeText={setBio}
            multiline
            numberOfLines={3}
            maxLength={150}
          />
        </View>
        <Text style={styles.charCount}>{bio.length}/150</Text>

        {/* Gender Picker */}
        <Pressable
          style={styles.genderPickerContainer}
          onPress={() => setShowGenderPicker(true)}
        >
          <Ionicons name="person" size={20} color="#666" style={styles.inputIcon} />
          <Text style={[styles.textInput, !gender && styles.placeholderText]}>
            {gender ? genderOptions.find(g => g.value === gender)?.label : 'Gender (Optional)'}
          </Text>
          <Ionicons name="chevron-down" size={20} color="#666" />
        </Pressable>

        {/* Navigation Buttons */}
        <View style={styles.buttonContainer}>
          <Pressable style={styles.backButton} onPress={onBack}>
            <Ionicons name="arrow-back" size={20} color="#666" />
            <Text style={styles.backButtonText}>Back</Text>
          </Pressable>

          <Pressable 
            style={[styles.completeButton, isLoading && styles.completeButtonDisabled]} 
            onPress={handleComplete}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Ionicons name="hourglass" size={20} color="#fff" />
                <Text style={styles.completeButtonText}>{loadingMessage}</Text>
              </>
            ) : (
              <>
                <Text style={styles.completeButtonText}>Complete</Text>
                <Ionicons name="checkmark" size={20} color="#fff" />
              </>
            )}
          </Pressable>
        </View>

        {/* Skip Button - Positioned below the main buttons */}
        <View style={styles.skipContainer}>
          <Pressable 
            style={[styles.skipButton, isLoading && styles.skipButtonDisabled]} 
            onPress={onSkip}
            disabled={isLoading}
          >
            <Text style={[styles.skipButtonText, isLoading && styles.skipButtonTextDisabled]}>
              {isLoading ? loadingMessage : 'Skip for now'}
            </Text>
            {!isLoading && <Ionicons name="arrow-forward" size={16} color="#999" />}
          </Pressable>
        </View>
      </View>

      {showGenderPicker && (
        <View style={styles.genderPickerModal}>
          <View style={styles.genderPickerContent}>
            <Text style={styles.genderPickerTitle}>Select Gender</Text>
            {genderOptions.map((option) => (
              <Pressable
                key={option.value}
                style={styles.genderOption}
                onPress={() => {
                  setGender(option.value);
                  setShowGenderPicker(false);
                }}
              >
                <Text style={styles.genderOptionText}>{option.label}</Text>
                {gender === option.value && (
                  <Ionicons name="checkmark" size={20} color="#2196F3" />
                )}
              </Pressable>
            ))}
            <Pressable
              style={styles.cancelButton}
              onPress={() => setShowGenderPicker(false)}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
    marginTop: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  form: {
    flex: 1,
  },
  profilePictureContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  profilePictureButton: {
    position: 'relative',
  },
  profilePicture: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  profilePicturePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profilePictureText: {
    color: '#666',
    fontSize: 14,
    marginTop: 8,
  },
  editIcon: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#2196F3',
    borderRadius: 12,
    width: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  genderPickerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  inputIcon: {
    marginRight: 12,
    marginTop: 2,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
  },
  bioInput: {
    textAlignVertical: 'top',
    minHeight: 80,
  },
  placeholderText: {
    color: '#999',
  },
  charCount: {
    textAlign: 'right',
    color: '#999',
    fontSize: 12,
    marginBottom: 16,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 24,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e9ecef',
    backgroundColor: '#fff',
  },
  backButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  completeButton: {
    backgroundColor: '#2196F3',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    shadowColor: '#2196F3',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  completeButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 8,
  },
  completeButtonDisabled: {
    opacity: 0.7,
  },
  skipContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 20,
    backgroundColor: 'transparent',
  },
  skipButtonText: {
    color: '#999',
    fontSize: 14,
    fontWeight: '500',
    marginRight: 6,
  },
  skipButtonDisabled: {
    opacity: 0.7,
  },
  skipButtonTextDisabled: {
    color: '#999',
  },
  genderPickerModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  genderPickerContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '80%',
    maxWidth: 300,
  },
  genderPickerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 16,
  },
  genderOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  genderOptionText: {
    fontSize: 16,
    color: '#333',
  },
  cancelButton: {
    marginTop: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
  },
  uploadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,255,255,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 60,
  },
  uploadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#2196F3',
    fontWeight: 'bold',
  },
});

export default SignupStep3; 