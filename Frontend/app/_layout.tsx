import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { useRootNavigationState } from 'expo-router';

SplashScreen.preventAutoHideAsync();

const InitialLayout = () => {
  const { authData, loading } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    // Wait until both the auth state is loaded AND the router is ready.
    if (loading || !navigationState?.key) return;

    const inApp = segments[0] !== '(auth)' && segments.length > 0;

    if (authData && !inApp) {
      // User is authenticated but not in the app stack, redirect to the main app screen.
      router.replace('/(tabs)/chats');
    } else if (!authData && inApp) {
      // User is not authenticated but somehow ended up in the app stack, redirect to login.
      router.replace('/(auth)/login');
    }

    // Hide the splash screen only when all checks are done.
    SplashScreen.hideAsync();

  }, [loading, authData, segments, navigationState?.key]);

  // While loading auth state or the router, render nothing.
  // The splash screen will be visible.
  if (loading || !navigationState?.key) {
    return null;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="contactInfo" options={{ presentation: 'modal', headerShown: true, title: '' }}/>
      <Stack.Screen name="chat/[id]" />
      <Stack.Screen name="welcome" />
      <Stack.Screen name="index" />
    </Stack>
  );
};

export default function RootLayout() {
  return (
    <AuthProvider>
      <InitialLayout />
    </AuthProvider>
  );
}