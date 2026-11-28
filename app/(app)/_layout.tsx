import { Redirect, Stack } from 'expo-router';

import { useAuth } from '../../src/hooks/useAuth';

// Canvas background token read from tailwind.config so it matches NativeWind (BR-1).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const tailwindConfig = require('../../tailwind.config');
const canvasColor = tailwindConfig.theme.colors.canvas as string;

/**
 * App group layout.
 *
 * All screen headers are rendered inline by each screen (back-arrow + title row)
 * so they look identical on iOS, Android, and web. The native Stack header is
 * hidden globally to avoid a double-header conflict with those inline rows.
 *
 * Signed-out users cannot access these routes — redirected to sign-in.
 */
export default function AppLayout() {
  const { status } = useAuth();

  if (status === 'signedOut') {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return (
    <Stack
      screenOptions={{
        // Native header hidden; each screen owns its header row (consistent style)
        headerShown: false,
        contentStyle: { backgroundColor: canvasColor },
        // Platform-default slide transition; no custom animations (task DO)
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
    </Stack>
  );
}
