
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
  <Stack>
    <Stack.Screen
      name="index"
      options={{
        title: 'Home',
        headerShown: false
      }}
    />
    
    <Stack.Screen
      name="(tabs)"
      options={{
        headerShown: false
      }}
    />
    
    <Stack.Screen
      name="(auth)"
      options={{
        headerShown: false
      }}
    />
    {/* <Stack.Screen
      name="signup"
      options={{
        headerShown: false
      }}
    />
    <Stack.Screen
      name="login"
      options={{
        headerShown: false
      }}
    /> */}
    
    <Stack.Screen
      name="welcome"
      options={{
        headerShown: false
      }}
    />
    
  </Stack>
  );
}
