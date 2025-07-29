import { useAuth } from '@/context/AuthContext';
import { fileService, userService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Alert, Image, RefreshControl, SafeAreaView, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import CustomModal from '../src/components/CustomModal';

// Profile info item component
const ProfileInfoItem = ({ icon, label, value, placeholder = "Not set" }) => (
  <View style={styles.profileInfoItem}>
    <Ionicons name={icon} size={20} color="#666" style={styles.profileInfoIcon} />
    <View style={styles.profileInfoContent}>
      <Text style={styles.profileInfoLabel}>{label}</Text>
      <Text style={[styles.profileInfoValue, !value && styles.profileInfoPlaceholder]}>
        {value || placeholder}
      </Text>
    </View>
  </View>
);

const AccountProfileScreen = () => {
  const router = useRouter();
  const { signOut } = useAuth();

  // State for modals
  const [photoPickerVisible, setPhotoPickerVisible] = useState(false);
  const [photoLoading, setPhotoLoading] = useState(false);

  // User profile state with all new fields
  const [profile, setProfile] = useState({
    username: '',
    email: '',
    profilePictureUrl: '',
    firstName: '',
    lastName: '',
    birthday: '',
    country: '',
    timezone: '',
    bio: '',
    gender: '',
    createdAt: '',
  });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState(false);

  const refreshProfile = async () => {
    setProfileLoading(true);
    setProfileError(false);
    try {
      const data = await userService.getMe();
      console.log('Profile data refreshed:', data);
      console.log('Profile picture URL:', data.profilePictureUrl);
      setProfile({
        username: data.username || '',
        email: data.email || '',
        profilePictureUrl: data.profilePictureUrl || '',
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        birthday: data.birthday ? new Date(data.birthday).toLocaleDateString() : '',
        country: data.country || '',
        timezone: data.timezone || '',
        bio: data.bio || '',
        gender: data.gender || '',
        createdAt: data.createdAt ? new Date(data.createdAt).toLocaleDateString() : '',
      });
    } catch (error) {
      console.error('Error refreshing profile:', error);
      setProfileError(true);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    refreshProfile();
    return () => { mounted = false; };
  }, []);

  // Helper function to format gender display
  const formatGender = (gender) => {
    if (!gender) return '';
    const genderMap = {
      'male': 'Male',
      'female': 'Female',
      'other': 'Other',
      'prefer-not-to-say': 'Prefer not to say'
    };
    return genderMap[gender] || gender;
  };

  // Helper function to get display name
  const getDisplayName = () => {
    if (profile.firstName && profile.lastName) {
      return `${profile.firstName} ${profile.lastName}`;
    } else if (profile.firstName) {
      return profile.firstName;
    } else if (profile.lastName) {
      return profile.lastName;
    } else {
      return profile.username || 'User';
    }
  };

  const handleChangePhoto = () => {
    setPhotoPickerVisible(true);
  };

  const handleTakePhoto = async () => {
    setPhotoLoading(true);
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
        // Upload the image first, then update profile picture
        const fileUrl = await fileService.upload(result.assets[0].uri);
        await userService.updateMe({ profilePictureUrl: fileUrl });
        setProfile((prev) => ({ ...prev, profilePictureUrl: fileUrl }));
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to update profile picture.');
    } finally {
      setPhotoLoading(false);
      setPhotoPickerVisible(false);
    }
  };

  const handleChooseFromGallery = async () => {
    setPhotoLoading(true);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera roll permissions are required.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!result.canceled && result.assets[0]) {
        // Upload the image first, then update profile picture
        const fileUrl = await fileService.upload(result.assets[0].uri);
        await userService.updateMe({ profilePictureUrl: fileUrl });
        setProfile((prev) => ({ ...prev, profilePictureUrl: fileUrl }));
      }
    } catch (e) {
      Alert.alert('Error', 'Failed to update profile picture.');
    } finally {
      setPhotoLoading(false);
      setPhotoPickerVisible(false);
    }
  };

  const handleEditProfile = () => {
    router.push('/edit-profile');
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Custom Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Account Profile</Text>
        <TouchableOpacity onPress={handleEditProfile} style={styles.editButton}>
          <Ionicons name="create-outline" size={24} color="#2196F3" />
        </TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={
          <RefreshControl
            refreshing={profileLoading}
            onRefresh={refreshProfile}
            colors={['#2196F3']}
            tintColor="#2196F3"
          />
        }
      >
        {/* Profile Header Section */}
        <View style={styles.profileHeader}>
          <TouchableOpacity style={styles.profilePhotoContainer} onPress={handleChangePhoto}>
            {profile.profilePictureUrl && !profileError ? (
              <Image
                source={{ uri: profile.profilePictureUrl }}
                style={styles.profilePhoto}
                onError={() => setProfileError(true)}
              />
            ) : (
              <Ionicons name="person-circle-outline" size={100} color="#bbb" />
            )}
            <View style={styles.photoEditOverlay}>
              <Ionicons name="camera" size={20} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.profileName}>
            {profileLoading ? 'Loading...' : getDisplayName()}
          </Text>
          <Text style={styles.profileUsername}>
            @{profile.username}
          </Text>
        </View>

        {/* Account Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Information</Text>
          <View style={styles.profileInfoContainer}>
            <ProfileInfoItem 
              icon="person-outline" 
              label="Username" 
              value={profile.username} 
            />
            <ProfileInfoItem 
              icon="mail-outline" 
              label="Email" 
              value={profile.email} 
            />
            <ProfileInfoItem 
              icon="calendar-outline" 
              label="Member Since" 
              value={profile.createdAt} 
            />
          </View>
        </View>

        {/* Personal Information Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          <View style={styles.profileInfoContainer}>
            <ProfileInfoItem 
              icon="person-outline" 
              label="First Name" 
              value={profile.firstName} 
            />
            <ProfileInfoItem 
              icon="person-outline" 
              label="Last Name" 
              value={profile.lastName} 
            />
            <ProfileInfoItem 
              icon="calendar-outline" 
              label="Birthday" 
              value={profile.birthday} 
            />
            <ProfileInfoItem 
              icon="location-outline" 
              label="Country" 
              value={profile.country} 
            />
            <ProfileInfoItem 
              icon="time-outline" 
              label="Timezone" 
              value={profile.timezone} 
            />
            <ProfileInfoItem 
              icon="male-female-outline" 
              label="Gender" 
              value={formatGender(profile.gender)} 
            />
          </View>
        </View>

        {/* Bio Section */}
        {profile.bio && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>About</Text>
            <View style={styles.bioContainer}>
              <Ionicons name="chatbubble-outline" size={20} color="#666" style={styles.bioIcon} />
              <Text style={styles.bioText}>{profile.bio}</Text>
            </View>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <TouchableOpacity style={styles.actionButton} onPress={handleEditProfile}>
            <Ionicons name="create-outline" size={22} color="#2196F3" />
            <Text style={styles.actionButtonText}>Edit Profile</Text>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton} onPress={() => router.push('/change-password')}>
            <Ionicons name="lock-closed-outline" size={22} color="#2196F3" />
            <Text style={styles.actionButtonText}>Change Password</Text>
            <Ionicons name="chevron-forward" size={20} color="#ccc" />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Photo Picker Modal */}
      <CustomModal
        visible={photoPickerVisible}
        onClose={() => setPhotoPickerVisible(false)}
        title="Change Profile Photo"
        actions={[
          { label: photoLoading ? 'Loading...' : 'Take Photo', onPress: handleTakePhoto, disabled: photoLoading },
          { label: photoLoading ? 'Loading...' : 'Choose from Gallery', onPress: handleChooseFromGallery, disabled: photoLoading },
          { label: 'Cancel', onPress: () => setPhotoPickerVisible(false), color: '#D32F2F', disabled: photoLoading },
        ]}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  editButton: {
    padding: 5,
  },
  profileHeader: {
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 30,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  profilePhotoContainer: {
    position: 'relative',
    marginBottom: 15,
  },
  profilePhoto: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  photoEditOverlay: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: '#2196F3',
    borderRadius: 15,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  profileName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#222',
    textAlign: 'center',
    marginBottom: 5,
  },
  profileUsername: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  section: {
    marginTop: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#e0e0e0',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 8,
    textTransform: 'uppercase',
  },
  profileInfoContainer: {
    backgroundColor: '#fff',
  },
  profileInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
  },
  profileInfoIcon: {
    marginRight: 15,
  },
  profileInfoContent: {
    flex: 1,
  },
  profileInfoLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 2,
  },
  profileInfoValue: {
    fontSize: 16,
    color: '#333',
  },
  profileInfoPlaceholder: {
    color: '#bbb',
  },
  bioContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#f0f0f0',
  },
  bioIcon: {
    marginRight: 10,
    marginTop: 2,
  },
  bioText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderTopWidth: 1,
    borderColor: '#f0f0f0',
  },
  actionButtonText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 15,
  },
});

export default AccountProfileScreen; 