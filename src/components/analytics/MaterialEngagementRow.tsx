import { View } from 'react-native';
import { ClipboardList, Eye, FileText, Users } from 'lucide-react-native';

import { Badge, Card, Text } from '@/components/ui';
import { MaterialStat } from '@/services/analytics';

interface MaterialEngagementRowProps {
  stat: MaterialStat;
}

/**
 * Single row in the Material engagement section of the instructor analytics screen.
 * Shows material title, type badge, total view count, and unique viewer count.
 */
export function MaterialEngagementRow({ stat }: MaterialEngagementRowProps) {
  const Icon = stat.type === 'exercise' ? ClipboardList : FileText;

  return (
    <Card
      className="flex-row items-center gap-3 py-3"
      accessibilityLabel={`${stat.title}: ${stat.viewCount} views by ${stat.uniqueViewers} unique viewers`}
    >
      {/* Type icon */}
      <View className="w-10 h-10 rounded-control bg-emerald-50 items-center justify-center shrink-0">
        <Icon size={20} strokeWidth={1.75} className="text-brand" />
      </View>

      {/* Title + badge */}
      <View className="flex-1 gap-1">
        <Text variant="body" className="text-ink" numberOfLines={2}>
          {stat.title}
        </Text>
        <Badge
          label={stat.type === 'exercise' ? 'Exercise' : 'Presentation'}
          className="bg-emerald-50 self-start"
        />
      </View>

      {/* View counts */}
      <View className="items-end gap-1 shrink-0">
        <View className="flex-row items-center gap-1">
          <Eye size={14} strokeWidth={1.75} className="text-fg-secondary" />
          <Text variant="small" className="text-ink font-heading">
            {stat.viewCount}
          </Text>
        </View>
        <View className="flex-row items-center gap-1">
          <Users size={14} strokeWidth={1.75} className="text-fg-muted" />
          <Text variant="caption" tone="muted">
            {stat.uniqueViewers} unique
          </Text>
        </View>
      </View>
    </Card>
  );
}
