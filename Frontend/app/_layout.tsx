import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider, useAuth } from '@/context/AuthContext'; // Make sure this path is correct!

// Keep the splash screen visible while we figure out if the user is logged in
SplashScreen.preventAutoHideAsync();

const InitialLayout = () => {
  const { authData, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    // Wait until both the auth state is loaded AND the router is ready
    if (loading || !navigationState?.key) return;

    // Check if the user is currently inside the main app (any route not in the '(auth)' group)
    const inApp = segments[0] !== '(auth)';

    if (authData && !inApp) {
      // User is authenticated but not in the main app, so navigate them in.
      router.replace('/(tabs)/chats');
    } else if (!authData && inApp) {
      // User is not authenticated but somehow in the main app, send them to login.
      router.replace('/(auth)/login');
    }

    // Now that we've decided where to go, we can hide the splash screen.
    SplashScreen.hideAsync();

  }, [loading, authData, segments, navigationState?.key, router]);

  // While loading or waiting for the router, render nothing. The splash screen handles it.
  if (loading || !navigationState?.key) {
    return null;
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
    <AuthProvider>
      <InitialLayout />
    </AuthProvider>
  );
}