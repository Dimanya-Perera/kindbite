import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { PlaypenSans_400Regular } from '@expo-google-fonts/playpen-sans/400Regular';
import { PlaypenSans_500Medium } from '@expo-google-fonts/playpen-sans/500Medium';
import { PlaypenSans_600SemiBold } from '@expo-google-fonts/playpen-sans/600SemiBold';
import { PlaypenSans_700Bold } from '@expo-google-fonts/playpen-sans/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { ThemeProvider } from '@/ui/ThemeProvider';
import { useEffect } from 'react';

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Inter_500: Inter_500Medium,
    PlaypenSans_400: PlaypenSans_400Regular,
    PlaypenSans_500: PlaypenSans_500Medium,
    PlaypenSans_600: PlaypenSans_600SemiBold,
    PlaypenSans_700: PlaypenSans_700Bold,
  });

  useEffect(() => {
    if (loaded || error) void SplashScreen.hideAsync();
  }, [loaded, error]);

  if (error) throw error;
  if (!loaded) return null;

  return (
    <ThemeProvider>
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
        }}
      >
        {/* The splash flow replaces each entry screen, so it reads as one scene. */}
        <Stack.Screen name="index" options={{ animation: 'none' }} />
        <Stack.Screen name="language" options={{ animation: 'fade' }} />
        <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
      </Stack>
    </ThemeProvider>
  );
}
