import { Platform, ScrollView, View, type ViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

export interface ScreenProps extends ViewProps {
  scroll?: boolean;
  edges?: readonly Edge[];
  /**
   * Fixed header bar rendered above the scrolling content.
   * Pass a back affordance, title (variant="title"), and optional actions.
   * Always 56 px tall, bg-white, 1 px border-line bottom edge — identical on
   * every screen and every platform (task: consistent headers).
   */
  header?: React.ReactNode;
  /**
   * Secondary strip pinned below the header bar (e.g. the course detail
   * Segmented control) so it stays reachable while content scrolls.
   */
  subheader?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
}

/**
 * Top-level screen container.
 * Manages safe-area insets, locked canvas background, and responsive centered web column (BR-1).
 *
 * Scroll content gets 64 px bottom clearance so it is never hidden behind the
 * 56 px tab bar on Android, where the tab bar does not shrink the layout frame.
 */
export function Screen({
  scroll = false,
  edges = ['top', 'left', 'right'],
  header,
  subheader,
  className = '',
  children,
  ...rest
}: ScreenProps) {
  const isWeb = Platform.OS === 'web';
  // Web: center content column; mobile: full-width
  const columnClass = isWeb ? 'w-full max-w-column self-center' : 'w-full';

  const content = scroll ? (
    <ScrollView
      className="flex-1"
      // pb-16 (64 px) clears the 56 px tab bar with room to spare
      contentContainerClassName={`p-4 pb-16 flex-grow ${columnClass} ${className}`.trim()}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View className={`flex-1 p-4 ${columnClass} ${className}`.trim()} {...rest}>
      {children}
    </View>
  );

  if (header) {
    // Safe area is white so the status bar strip matches the header bar
    return (
      <SafeAreaView edges={edges} className="flex-1 bg-white">
        <View className="bg-white border-b border-line min-h-14 px-4 flex-row items-center gap-3">
          {header}
        </View>
        {subheader ? (
          <View className="bg-canvas px-4 py-3">{subheader}</View>
        ) : null}
        <View className="flex-1 bg-canvas">{content}</View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={edges} className="flex-1 bg-canvas">
      {subheader ? (
        <View className="bg-canvas px-4 py-3">{subheader}</View>
      ) : null}
      {content}
    </SafeAreaView>
  );
}
