import { AuthProvider, useAuth } from '@/context/AuthContext'; // Make sure this path is correct!
import { ActionSheetProvider } from '@expo/react-native-action-sheet';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect } from 'react';
import Onboarding from './(auth)/Onboarding';

// Keep the splash screen visible while we figure out if the user is logged in
SplashScreen.preventAutoHideAsync();

const InitialLayout = () => {
  const { authData, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();
  const [showSplash, setShowSplash] = React.useState<boolean | null>(null);
  const [showOnboarding, setShowOnboarding] = React.useState<boolean | null>(null);

  useEffect(() => {
    // Check if this is the first launch
    const checkFirstLaunch = async () => {
      const hasLaunched = await SecureStore.getItemAsync('hasLaunched');
      if (!hasLaunched) {
        setShowSplash(true);
        // Set the flag so next time splash won't show
        await SecureStore.setItemAsync('hasLaunched', 'true');
        // Show splash for 2 seconds, then hide
        setTimeout(() => setShowSplash(false), 2000);
      } else {
        setShowSplash(false);
      }
    };
    checkFirstLaunch();
  }, []);

  useEffect(() => {
    // Check if onboarding has been seen
    const checkOnboarding = async () => {
      const seen = await SecureStore.getItemAsync('hasSeenOnboarding');
      console.log('Read hasSeenOnboarding:', seen);
      setShowOnboarding(seen !== 'true');
    };
    checkOnboarding();
  }, []);

  useEffect(() => {
    if (showSplash === null || showOnboarding === null) return; // Wait for both checks
    // Wait until both the auth state is loaded AND the router is ready
    if (loading || !navigationState?.key || showSplash || showOnboarding) return;

    // Check if the user is currently inside the main app (any route not in the '(auth)' group)
    const inApp = segments[0] !== '(auth)';

    if (authData && !inApp) {
      router.replace('/(tabs)/chats');
    } else if (!authData && inApp) {
      router.replace('/(auth)/login');
    }

    SplashScreen.hideAsync();
  }, [loading, authData, segments, navigationState?.key, router, showSplash, showOnboarding]);

  if (showSplash === null || showOnboarding === null || loading || !navigationState?.key || showSplash) {
    // Show the splash screen (native or a custom fallback if needed)
    return null;
  }
  if (showOnboarding) {
    return <Onboarding />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/* Define the main groups of screens. The useEffect above will switch between them. */}
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(auth)" />

      {/* Define other screens that can be displayed on top of the entire app */}
      <Stack.Screen name="contactInfo" options={{ presentation: 'modal', headerShown: true, title: '' }}/>
      <Stack.Screen name="chat/[id]" />

      {/* You can add other top-level modal screens here as needed, like `new-call` etc. */}
    </Stack>
  );
};

// This is the root component of your entire app.
// It wraps EVERYTHING in the AuthProvider so all screens can access the auth state.
export default function RootLayout() {
  return (
    <ActionSheetProvider>
      <AuthProvider>
        <InitialLayout />
      </AuthProvider>
    </ActionSheetProvider>
  );
}