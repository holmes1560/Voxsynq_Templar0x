import { useAuth } from '@/context/AuthContext';
import { authService, fileService } from '@/services/api';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SignupProgressIndicator from '../../src/components/signup/SignupProgressIndicator';
import SignupStep1 from '../../src/components/signup/SignupStep1';
import SignupStep2 from '../../src/components/signup/SignupStep2';
import SignupStep3 from '../../src/components/signup/SignupStep3';

const SignupScreen = () => {
  const router = useRouter();
  const { signUp } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');

  // Step 1 data
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Step 2 data
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [birthday, setBirthday] = useState<Date | null>(null);
  const [country, setCountry] = useState('');
  const [timezone, setTimezone] = useState('');

  // Step 3 data
  const [profilePictureUrl, setProfilePictureUrl] = useState('');
  const [localImageUri, setLocalImageUri] = useState('');
  const [bio, setBio] = useState('');
  const [gender, setGender] = useState('');

  const handleNext = () => {
    setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    setCurrentStep(currentStep - 1);
  };

  const handleSkip = () => {
    // Skip to completion
    handleComplete();
  };

  const handleComplete = async () => {
    setIsLoading(true);
    setLoadingMessage('Creating your account...');

    try {
      // Prepare the signup data (without profile picture URL initially)
      const signupData = {
        email,
        username,
        password,
        firstName,
        lastName,
        birthday: birthday ? birthday.toISOString().split('T')[0] : null,
        country,
        timezone,
        bio,
        gender,
        profilePictureUrl: '', // Will be updated after upload
      };

      console.log('Signup data being sent:', signupData);

      // Call the backend API
      const response = await authService.signup(signupData);

      // Automatically authenticate the user first
      setLoadingMessage('Logging you in...');
      await signUp(response);

      // If there's a local image, wait a moment for authentication to settle, then upload it
      if (localImageUri) {
        try {
          setLoadingMessage('Uploading your profile picture...');
          // Wait 2 seconds to ensure authentication is fully processed
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          console.log('Uploading profile picture after authentication...');
          const uploadedUrl = await fileService.upload(localImageUri);
          console.log('Profile picture uploaded successfully:', uploadedUrl);
          
          // Update the user's profile with the uploaded image URL
          // This would typically be done through a profile update endpoint
          // For now, we'll just log the success
          
        } catch (uploadError) {
          console.error('Failed to upload profile picture:', uploadError);
          // Continue with signup even if profile picture upload fails
        }
      }

      // Show success message
      Alert.alert('Success', 'Account created successfully! Welcome to VoxSynq!', [
        {
          text: 'OK',
          onPress: () => {
            // User is already authenticated, just navigate to main app
          }
        }
      ]);

    } catch (error: any) {
      Alert.alert('Signup Failed', error.message);
    } finally {
      setIsLoading(false);
      setLoadingMessage('');
    }
  };

  const handleSignIn = () => {
    router.replace('/(auth)/login');
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <SignupStep1
            email={email}
            setEmail={setEmail}
            username={username}
            setUsername={setUsername}
            password={password}
            setPassword={setPassword}
            onNext={handleNext}
          />
        );
      case 2:
        return (
          <SignupStep2
            firstName={firstName}
            setFirstName={setFirstName}
            lastName={lastName}
            setLastName={setLastName}
            birthday={birthday}
            setBirthday={setBirthday}
            country={country}
            setCountry={setCountry}
            timezone={timezone}
            setTimezone={setTimezone}
            onNext={handleNext}
            onBack={handleBack}
          />
        );
      case 3:
        return (
          <SignupStep3
            profilePictureUrl={profilePictureUrl}
            setProfilePictureUrl={setProfilePictureUrl}
            localImageUri={localImageUri}
            setLocalImageUri={setLocalImageUri}
            bio={bio}
            setBio={setBio}
            gender={gender}
            setGender={setGender}
            onComplete={handleComplete}
            onBack={handleBack}
            onSkip={handleSkip}
            isLoading={isLoading}
            loadingMessage={loadingMessage}
          />
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2196F3" />
      
      {/* Back Arrow to Welcome */}
      <Pressable
        onPress={() => router.replace('/welcome')}
        style={styles.backButton}
      >
        <Ionicons name="chevron-back" size={24} color="#fff" />
      </Pressable>

      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.logoContainer}>
              <View style={styles.logo}>
                <Ionicons name="videocam" size={40} color="#fff" />
              </View>
              <Text style={styles.appName}>VoxSynq</Text>
              <Text style={styles.tagline}>Connect with everyone</Text>
            </View>
          </View>

          {/* Progress Indicator */}
          <SignupProgressIndicator currentStep={currentStep} totalSteps={3} />

          {/* Form Container */}
          <View style={styles.formContainer}>
            {renderCurrentStep()}
          </View>

          {/* Sign In Link */}
          <View style={styles.signinContainer}>
            <Text style={styles.signinText}>Already have an account? </Text>
            <Pressable onPress={handleSignIn}>
              <Text style={styles.signinLink}>Sign In</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#2196F3',
  },
  keyboardContainer: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 20,
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 20,
    padding: 8,
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    paddingTop: 50,
    paddingBottom: 20,
  },
  logoContainer: {
    alignItems: 'center',
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  appName: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  tagline: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
  },
  formContainer: {
    flex: 1,
    backgroundColor: '#fff',
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    paddingHorizontal: 30,
    paddingTop: 40,
    paddingBottom: 20,
  },
  signinContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    paddingBottom: 20,
  },
  signinText: {
    fontSize: 16,
    color: 'rgba(255,255,255,0.8)',
  },
  signinLink: {
    fontSize: 16,
    color: '#fff',
    fontWeight: 'bold',
  },
});

export default SignupScreen;