import { Platform, View, FlatList, Pressable, RefreshControl } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { ArrowLeft, ClipboardList } from 'lucide-react-native';

import { SubmissionRow } from '@/components/grading/SubmissionRow';
import {
  Button,
  Card,
  EmptyState,
  Screen,
  Skeleton,
  StatCard,
  Text,
} from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useCourse } from '@/hooks/useCourse';
import { useGrading } from '@/hooks/useGrading';
import { useMaterial } from '@/hooks/useMaterial';

interface TailwindThemeConfig {
  theme: { colors: { brand: string } };
}
// eslint-disable-next-line @typescript-eslint/no-require-imports
const tailwindConfig = require('../../../../../tailwind.config') as TailwindThemeConfig;
const brandColor = tailwindConfig.theme.colors.brand;

/**
 * Instructor submissions grading screen.
 *
 * SEC-6 RLS backing (UI restriction is mirrored server-side):
 *   View submissions  → submissions_select_own_or_instructor (course instructor only)
 *   Save grade        → submissions_update_grade_instructor  (course instructor only)
 *   Open file         → signed URL from private submission-files bucket (SEC-5)
 * Students are redirected to the material detail screen; RLS also blocks their reads.
 */
export default function SubmissionsScreen() {
  const { id: courseId, materialId } = useLocalSearchParams<{
    id: string;
    materialId: string;
  }>();
  const router = useRouter();
  const { profile, role, status } = useAuth();

  const { material, isLoading: materialLoading } = useMaterial(materialId);
  const { course, isLoading: courseLoading } = useCourse(courseId);
  const {
    submissions,
    isLoading: submissionsLoading,
    isRefreshing,
    error: submissionsError,
    refetch,
    grade,
  } = useGrading(materialId);

  if (!courseId || !materialId) {
    return <Redirect href="/(app)/(tabs)" />;
  }

  // ── Access control (UX guard; RLS is the real protection) ─────────────

  const authLoading = status === 'loading';
  const isInstructor =
    role === 'instructor' ||
    (role === undefined && profile?.role === 'instructor');
  const isOwner =
    isInstructor &&
    material?.course?.instructor_id !== undefined &&
    (profile?.id === material.course.instructor_id ||
     // fall back to the course record while the material query resolves
     (course?.instructor_id !== undefined && profile?.id === course.instructor_id));

  if (!authLoading && !materialLoading && material && (!isInstructor || !isOwner)) {
    return <Redirect href={`/course/${courseId}/material/${materialId}` as unknown as Href} />;
  }

  if (!authLoading && !materialLoading && material && material.type !== 'exercise') {
    return <Redirect href={`/course/${courseId}/material/${materialId}` as unknown as Href} />;
  }

  // ── Derived stats ─────────────────────────────────────────────────────

  const enrolledCount = course?.enrollments?.[0]?.count ?? 0;
  const submittedCount = submissions.length;
  const gradedSubmissions = submissions.filter((s) => s.grade !== null);
  const gradedCount = gradedSubmissions.length;
  const averageGrade =
    gradedCount > 0
      ? Math.round(
          gradedSubmissions.reduce((sum, s) => sum + (s.grade ?? 0), 0) / gradedCount
        )
      : null;

  // Responsive grid: 1 column on phone, 2 on web (CD-5: platform check)
  const gridClass =
    Platform.OS === 'web'
      ? 'flex-row flex-wrap gap-3'
      : 'flex-col gap-3';

  // ── Loading state ─────────────────────────────────────────────────────

  const dataReady = !authLoading && !materialLoading;
  const listLoading = submissionsLoading && dataReady;

  if (authLoading || materialLoading || courseLoading) {
    return (
      <Screen
        header={
          <>
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="p-1.5 -ml-1 rounded-control active:bg-emerald-50"
            >
              <ArrowLeft size={24} strokeWidth={1.75} className="text-fg" />
            </Pressable>
            <Text variant="title" className="font-heading text-ink">Submissions</Text>
          </>
        }
      >
        <View className="flex-row flex-wrap gap-3 mb-6">
          {[1, 2, 3].map((k) => (
            <Skeleton key={k} width="30%" height={80} rounded="card" />
          ))}
        </View>
        <View className="gap-3">
          {[1, 2, 3].map((k) => (
            <Skeleton key={k} width="100%" height={140} rounded="card" />
          ))}
        </View>
      </Screen>
    );
  }

  if (!material) {
    return (
      <Screen
        header={
          <>
            <Pressable
              onPress={() => router.back()}
              accessibilityRole="button"
              accessibilityLabel="Go back"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              className="p-1.5 -ml-1 rounded-control active:bg-emerald-50"
            >
              <ArrowLeft size={24} strokeWidth={1.75} className="text-fg" />
            </Pressable>
            <Text variant="title" className="font-heading text-ink">Submissions</Text>
          </>
        }
      >
        <EmptyState
          icon={ClipboardList}
          title="Exercise not found"
          message="This material may have been removed."
          action={{ label: 'Go back', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  // ── Error / empty / list ──────────────────────────────────────────────

  const renderSummary = () => (
    <View className={`${gridClass} mb-6`}>
      <StatCard
        label="Submissions"
        value={String(submittedCount)}
        trend={`of ${enrolledCount} enrolled ${enrolledCount === 1 ? 'student' : 'students'}`}
      />
      <StatCard
        label="Average grade"
        value={averageGrade !== null ? String(averageGrade) : '—'}
        trend={averageGrade !== null ? 'out of 100' : 'No grades yet'}
      />
      <StatCard
        label="Graded"
        value={String(gradedCount)}
        trend={`of ${submittedCount} ${submittedCount === 1 ? 'submission' : 'submissions'}`}
      />
    </View>
  );

  const renderList = () => {
    if (submissionsError && submittedCount === 0) {
      return (
        <EmptyState
          icon={ClipboardList}
          title="Unable to load submissions"
          message={submissionsError}
          action={{ label: 'Try again', onPress: refetch, loading: isRefreshing }}
        />
      );
    }

    if (listLoading) {
      return (
        <View className="gap-3">
          {[1, 2, 3].map((k) => (
            <Skeleton key={k} width="100%" height={140} rounded="card" />
          ))}
        </View>
      );
    }

    if (submittedCount === 0) {
      return (
        <EmptyState
          icon={ClipboardList}
          title="No submissions yet."
          message="Students' submissions will appear here once they submit."
        />
      );
    }

    return (
      <FlatList
        data={submissions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <SubmissionRow
            submission={item}
            onGrade={async (submissionId: string, score: number) => {
              await grade(submissionId, score);
            }}
          />
        )}
        ItemSeparatorComponent={() => <View className="h-3" />}
        contentContainerClassName="pb-16"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refetch}
            colors={[brandColor]}
            tintColor={brandColor}
          />
        }
      />
    );
  };

  return (
    <Screen
      header={
        <>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            className="p-1.5 -ml-1 rounded-control active:bg-emerald-50"
          >
            <ArrowLeft size={24} strokeWidth={1.75} className="text-fg" />
          </Pressable>
          <View className="flex-1 justify-center">
            <Text variant="title" className="font-heading text-ink" numberOfLines={1}>
              Submissions
            </Text>
            {material.title ? (
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {material.title}
              </Text>
            ) : null}
          </View>
        </>
      }
    >
      {submissionsError && submittedCount > 0 ? (
        <Card className="border border-danger bg-emerald-50 mb-4 p-3">
          <Text variant="small" tone="danger">{submissionsError}</Text>
        </Card>
      ) : null}

      {renderSummary()}
      {renderList()}
    </Screen>
  );
}
