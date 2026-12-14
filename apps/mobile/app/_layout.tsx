import { useEffect } from 'react'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import {
  useFonts,
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
} from '@expo-google-fonts/poppins'
import { StatusBar } from 'expo-status-bar'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { AuthProvider } from '@/lib/auth'
import { trackError } from '@/lib/analytics'
import { usePalette } from '@/theme'
import { useNoScreenCapture } from '@/lib/no-screen-capture'

// Hold the splash until the type is ready. A first paint in the system font followed by a reflow
// into Poppins is the cheapest possible way to look unfinished, and it happens on every cold start.
void SplashScreen.preventAutoHideAsync()

export default function RootLayout() {
  const [fontsReady, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
  })
  useEffect(() => {
    // Hidden on failure too: a font that will not load must not leave the member staring at a splash
    // for ever. She gets the system face and a working app, which beats a beautiful hang.
    if (fontsReady || fontError) void SplashScreen.hideAsync()
  }, [fontsReady, fontError])

  // The stack header is themed to the app's own palette — a white system bar on top of a dark screen
  // was the "beyaz nav bar" reported everywhere (Bildirimler / İletişim / Program / Bilgi düzenle …).
  const p = usePalette()
  // GİZLİLİK (owner, 2026-12-14): no screenshot / recording / app-switcher preview on ANY screen.
  useNoScreenCapture()
  // Global crash sink — chains the RN global error handler so a fatal JS error is reported (a no-op
  // until @react-native-firebase Crashlytics is wired; see lib/analytics.ts) without swallowing the
  // default red-box/crash behaviour.
  useEffect(() => {
    const g = globalThis as { ErrorUtils?: { getGlobalHandler?: () => unknown; setGlobalHandler?: (h: unknown) => void } }
    const eu = g.ErrorUtils
    if (!eu?.getGlobalHandler || !eu.setGlobalHandler) return
    const prev = eu.getGlobalHandler() as ((e: unknown, fatal?: boolean) => void) | undefined
    eu.setGlobalHandler((error: unknown, isFatal?: boolean) => {
      trackError(error, { where: 'global', fatal: Boolean(isFatal) })
      prev?.(error, isFatal)
    })
    return () => { if (prev) eu.setGlobalHandler?.(prev) }
  }, [])

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <StatusBar style="auto" />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'fade',
              headerBackButtonDisplayMode: 'minimal',
              headerShadowVisible: false,
              headerStyle: { backgroundColor: p.bg },
              headerTintColor: p.text,
              headerTitleStyle: { color: p.text, fontWeight: '700' },
              contentStyle: { backgroundColor: p.bg },
            }}
          >
            <Stack.Screen name="index" />
            <Stack.Screen name="login" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="reservations" options={{ headerShown: true, title: 'Rezervasyonlarım', presentation: 'card' }} />
            {/* Cüzdanım is reached from Profile and is NOT a tab. Without an entry here it fell back to
                the global `headerShown: false`, so it had no header, no back button and no tab bar
                underneath it: the member opened her wallet and the app simply stopped (owner,
                2026-08-02). Every pushed route needs a way back — that is what this list is for.
                `subscriptions` used to be listed here and was removed: it became a TAB with PF-42, so
                the entry named a route that no longer exists at this level. */}
            <Stack.Screen name="wallet" options={{ headerShown: true, title: 'Cüzdanım' }} />
            <Stack.Screen name="buy" options={{ headerShown: true, title: 'Paket Al' }} />
            <Stack.Screen name="messages" options={{ headerShown: true, title: 'Bildirimler' }} />
            <Stack.Screen name="checkout" options={{ headerShown: true, title: 'Güvenli Ödeme', presentation: 'modal' }} />
            <Stack.Screen name="program/[id]" options={{ headerShown: true, title: 'Program' }} />
            <Stack.Screen name="energy/index" options={{ headerShown: true, title: 'Kalori Takibi' }} />
            <Stack.Screen name="energy/start" options={{ headerShown: true, title: 'Kalori Takibi', presentation: 'modal' }} />
            <Stack.Screen name="energy/history" options={{ headerShown: true, title: 'Geçmiş' }} />
            <Stack.Screen name="energy/meal" options={{ headerShown: true, title: 'Öğün' }} />
            <Stack.Screen name="energy/settings" options={{ headerShown: true, title: 'Kalori Ayarları' }} />
            <Stack.Screen name="profile-edit" options={{ headerShown: true, title: 'Bilgilerimi Düzenle', presentation: 'modal' }} />
            <Stack.Screen name="contact" options={{ headerShown: true, title: 'İletişim' }} />
            <Stack.Screen name="consent" options={{ headerShown: false, gestureEnabled: false }} />
            <Stack.Screen name="banner" options={{ headerShown: true, title: '' }} />
          </Stack>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
