import { Stack, usePathname, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { startPresenceTracking } from '../presence';

export default function RootLayout() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    return startPresenceTracking();
  }, []);

  return (
    <View style={styles.root}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#090909' },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="signup" />
        <Stack.Screen name="login" />
        <Stack.Screen name="setup-profile" />
        <Stack.Screen name="connect-music" />
        <Stack.Screen name="callback" />
        <Stack.Screen name="now" options={{ statusBarStyle: 'dark', contentStyle: { backgroundColor: '#F4F1EB' } }} />
        <Stack.Screen name="listeners" />
        <Stack.Screen name="concerts" />
        <Stack.Screen name="concert-detail" />
        <Stack.Screen name="messages" />
        <Stack.Screen name="my-profile" options={{ statusBarStyle: 'dark', contentStyle: { backgroundColor: '#F4F1EB' } }} />
        <Stack.Screen name="profile" options={{ statusBarStyle: 'dark', contentStyle: { backgroundColor: '#F4F1EB' } }} />
        <Stack.Screen name="chat" />
        <Stack.Screen name="create-post" />
        <Stack.Screen name="post" />
      </Stack>
      {pathname === '/now' && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open Connect Music"
          onPress={() => router.push('/connect-music')}
          style={({ pressed }) => [styles.connectButton, pressed && styles.pressed]}
        >
          <Text style={styles.connectText}>Connect Music</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  connectButton: {
    position: 'absolute',
    right: 16,
    bottom: 88,
    zIndex: 100,
    elevation: 10,
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 13,
    backgroundColor: '#345847',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  pressed: { opacity: 0.75 },
  connectText: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
});
