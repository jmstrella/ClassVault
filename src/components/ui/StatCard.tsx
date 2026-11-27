import React from 'react';
import { Platform, View } from 'react-native';
import { Card } from './Card';
import { Text } from './Text';

interface TailwindThemeConfig {
  theme: { colors: { brand: string } };
}
// Read the brand color token so lucide icons receive an explicit color prop (BR-1).
// className="text-brand" does not reach lucide's stroke — the color prop does.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const tailwindConfig = require('../../../tailwind.config') as TailwindThemeConfig;
const brandColor = tailwindConfig.theme.colors.brand;

export interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ReactNode | React.ComponentType<{ size?: number; strokeWidth?: number; color?: string }>;
  trend?: string;
  className?: string;
  onPress?: () => void;
}

/**
 * Metric card for analytics dashboards.
 * Pairs high-contrast numeric values with descriptive captions and visual trends (BR-1, UX-4).
 *
 * Responsive grid usage: wrap a list of StatCards in a View with the
 * `statCardGrid` pattern:
 *   mobile  → single column  (flex-col gap-3)
 *   web     → two columns    (flex-row flex-wrap gap-3)
 * Each card uses `flex-1 min-w-0` so it fills its grid cell on web.
 */
export function StatCard({
  label,
  value,
  icon,
  trend,
  className = '',
  onPress,
}: StatCardProps) {
  const isWeb = Platform.OS === 'web';

  const renderIcon = () => {
    if (!icon) return null;
    if (React.isValidElement(icon)) {
      return icon;
    }
    // lucide-react-native icons are React.forwardRef objects, so typeof returns
    // 'object' not 'function'. Accept any callable or forwardRef component shape.
    if (typeof icon === 'function' || (typeof icon === 'object' && icon !== null)) {
      const IconComponent = icon as React.ComponentType<{
        size?: number;
        strokeWidth?: number;
        color?: string;
      }>;
      // Pass color directly — lucide ignores className for stroke color
      return <IconComponent size={20} strokeWidth={1.75} color={brandColor} />;
    }
    return null;
  };

  // On web, flex-1 lets the card expand to fill a 2-col grid cell.
  // On native, full-width cards stack vertically.
  const responsiveClass = isWeb ? 'flex-1' : 'w-full';

  return (
    <Card
      onPress={onPress}
      className={`p-4 ${responsiveClass} ${className}`.trim()}
      // Announce metric as one utterance: "label, value, trend" (a11y)
      accessibilityLabel={`${label}: ${value}${trend ? `, ${trend}` : ''}`}
    >
      <View className="flex-row items-center justify-between mb-2">
        <Text variant="caption" tone="muted">
          {label}
        </Text>
        {icon ? (
          <View className="w-10 h-10 rounded-full bg-emerald-50 items-center justify-center -my-1 -mr-1">
            {renderIcon()}
          </View>
        ) : null}
      </View>

      <Text variant="h2" className="font-display text-ink">
        {String(value)}
      </Text>

      {trend ? (
        <Text variant="small" tone="secondary" className="mt-1.5">
          {trend}
        </Text>
      ) : null}
    </Card>
  );
}

