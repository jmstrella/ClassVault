import { Tabs } from 'expo-router';
import { BookOpen, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface TailwindColors {
  brand: string;
  white: string;
  line: string;
  'fg-muted': string;
}

interface TailwindThemeConfig {
  theme: {
    colors: TailwindColors;
    fontFamily: {
      'body-medium': string[];
    };
  };
}

// Small theme helper reading token hex and fonts from tailwind.config.js (BR-1)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const tailwindConfig = require('../../../tailwind.config') as TailwindThemeConfig;
const { colors, fontFamily } = tailwindConfig.theme;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors['fg-muted'],
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: 56 + (insets.bottom > 0 ? insets.bottom : 0),
          paddingBottom: insets.bottom > 0 ? insets.bottom : 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: fontFamily['body-medium'][0],
          fontSize: 12,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Courses',
          tabBarIcon: ({ color, size, focused }) => (
            // Active: thicker stroke (2.5) → shape change beyond color alone
            <BookOpen color={color} size={size} strokeWidth={focused ? 2.5 : 1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color, size, focused }) => (
            <User color={color} size={size} strokeWidth={focused ? 2.5 : 1.75} />
          ),
        }}
      />
    </Tabs>
  );
}
