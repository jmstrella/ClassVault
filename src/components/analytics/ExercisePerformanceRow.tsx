import { View } from 'react-native';
import { ClipboardList } from 'lucide-react-native';

import { Card, Text } from '@/components/ui';
import { ExerciseStat } from '@/services/analytics';

interface ExercisePerformanceRowProps {
  stat: ExerciseStat;
  enrolledCount: number;
}

/**
 * Single row in the Exercise performance section of the instructor analytics screen.
 * Shows exercise title, submission count vs enrolled, average/high/low grades.
 */
export function ExercisePerformanceRow({
  stat,
  enrolledCount,
}: ExercisePerformanceRowProps) {
  const hasSubmissions = stat.submissionCount > 0;

  const a11yLabel = hasSubmissions
    ? `${stat.title}: ${stat.submissionCount} of ${enrolledCount} submitted, average ${stat.averageGrade ?? '—'}`
    : `${stat.title}: no submissions yet`;

  return (
    <Card className="gap-3" accessibilityLabel={a11yLabel}>
      {/* Header row */}
      <View className="flex-row items-start gap-3">
        <View className="w-10 h-10 rounded-control bg-emerald-50 items-center justify-center shrink-0 mt-0.5">
          <ClipboardList size={20} strokeWidth={1.75} className="text-brand" />
        </View>
        <View className="flex-1">
          <Text variant="body" className="text-ink font-heading" numberOfLines={2}>
            {stat.title}
          </Text>
          <Text variant="caption" tone="muted">
            {stat.submissionCount} of {enrolledCount} submitted
            {stat.gradedCount > 0 ? ` · ${stat.gradedCount} graded` : ''}
          </Text>
        </View>
      </View>

      {/* Grade stats or empty state */}
      {hasSubmissions && stat.averageGrade !== null ? (
        <View className="flex-row gap-4 pt-2 border-t border-line">
          <View className="flex-1 items-center">
            <Text variant="caption" tone="muted">Average</Text>
            <Text variant="title" className="text-ink font-heading">
              {stat.averageGrade}
            </Text>
          </View>
          <View className="flex-1 items-center">
            <Text variant="caption" tone="muted">Highest</Text>
            <Text variant="title" className="text-action font-heading">
              {stat.highestGrade ?? '—'}
            </Text>
          </View>
          <View className="flex-1 items-center">
            <Text variant="caption" tone="muted">Lowest</Text>
            <Text variant="title" className="text-fg-secondary font-heading">
              {stat.lowestGrade ?? '—'}
            </Text>
          </View>
        </View>
      ) : (
        <Text variant="small" tone="muted">
          {hasSubmissions ? 'No grades yet.' : 'No submissions yet.'}
        </Text>
      )}
    </Card>
  );
}
