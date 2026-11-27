import { Platform, Pressable, View } from 'react-native';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  Award,
  CheckSquare,
  Eye,
  FileText,
  Users,
} from 'lucide-react-native';

import { ExercisePerformanceRow } from '@/components/analytics/ExercisePerformanceRow';
import { MaterialEngagementRow } from '@/components/analytics/MaterialEngagementRow';
import {
  Card,
  EmptyState,
  Screen,
  Skeleton,
  StatCard,
  Text,
} from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useCourse } from '@/hooks/useCourse';
import {
  useInstructorAnalytics,
  useStudentAnalytics,
} from '@/hooks/useAnalytics';

/**
 * Role-aware analytics screen.
 *
 * Instructor: enrollment count, material engagement table, exercise performance table.
 * Student:    personal grade average, submission ratio, material view ratio, progress message.
 *
 * SEC-6: RLS policies on enrollments, material_views, and submissions enforce read access
 *        at the database level. The UI redirect is an additional convenience guard only.
 */
export default function AnalyticsScreen() {
  const { id: courseId } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { profile, role, status } = useAuth();

  const { course, isLoading: courseLoading } = useCourse(courseId);

  const isInstructor = role === 'instructor';
  const isStudent = role === 'student';
  const instructorOwns =
    isInstructor && !!course && course.instructor_id === profile?.id;

  // Only run the matching hook; pass undefined to the other so it no-ops
  const instructorResult = useInstructorAnalytics(
    instructorOwns ? courseId : undefined
  );
  const studentResult = useStudentAnalytics(
    isStudent ? courseId : undefined,
    isStudent ? profile?.id : undefined
  );

  if (!courseId) return <Redirect href="/(app)/(tabs)" />;

  // ── Back button shared between both views ────────────────────────────────

  const backButton = (
    <Pressable
      onPress={() => router.back()}
      accessibilityRole="button"
      accessibilityLabel="Go back"
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      className="p-1.5 -ml-1 rounded-control active:bg-emerald-50"
    >
      <ArrowLeft size={24} strokeWidth={1.75} className="text-fg" />
    </Pressable>
  );

  // ── Loading state ────────────────────────────────────────────────────────

  const authLoading = status === 'loading';
  const analyticsLoading = isInstructor
    ? instructorResult.isLoading
    : studentResult.isLoading;

  if (authLoading || courseLoading || analyticsLoading) {
    return (
      <Screen
        scroll
        header={
          <>
            {backButton}
            <Text variant="title" className="font-heading text-ink">
              {isInstructor ? 'Course analytics' : 'My progress'}
            </Text>
          </>
        }
      >
        <AnalyticsSkeleton />
      </Screen>
    );
  }

  // ── Access guard ─────────────────────────────────────────────────────────
  // Instructors who don't own this course are redirected back; students are allowed.

  if (!authLoading && isInstructor && !instructorOwns) {
    return <Redirect href={`/course/${courseId}` as never} />;
  }

  // ── Responsive StatCard grid class ───────────────────────────────────────
  // 1 column on phone, 3 columns on web (CD-5)

  const gridClass =
    Platform.OS === 'web' ? 'flex-row flex-wrap gap-3 mb-6' : 'gap-3 mb-6';

  // ── Error state ──────────────────────────────────────────────────────────

  const analyticsError = isInstructor
    ? instructorResult.error
    : studentResult.error;

  if (analyticsError) {
    return (
      <Screen
        header={
          <>
            {backButton}
            <Text variant="title" className="font-heading text-ink">
              {isInstructor ? 'Course analytics' : 'My progress'}
            </Text>
          </>
        }
      >
        <EmptyState
          icon={Award}
          title="Unable to load analytics"
          message={analyticsError}
          action={{
            label: 'Try again',
            onPress: isInstructor ? instructorResult.refetch : studentResult.refetch,
          }}
        />
      </Screen>
    );
  }

  // ── Instructor view ──────────────────────────────────────────────────────

  if (isInstructor) {
    const data = instructorResult.analytics;
    const materialStats = data?.materialStats ?? [];
    const exerciseStats = data?.exerciseStats ?? [];
    const enrolledCount = data?.enrolledCount ?? 0;

    // Overall average across all exercises
    const allGrades = exerciseStats
      .filter((e) => e.averageGrade !== null)
      .map((e) => e.averageGrade as number);
    const overallAvg =
      allGrades.length > 0
        ? Math.round(allGrades.reduce((a, b) => a + b, 0) / allGrades.length)
        : null;

    return (
      <Screen
        scroll
        header={
          <>
            {backButton}
            <View className="flex-1 justify-center">
              <Text variant="title" className="font-heading text-ink" numberOfLines={1}>
                Course analytics
              </Text>
              {course?.title ? (
                <Text variant="caption" tone="muted" numberOfLines={1}>
                  {course.title}
                </Text>
              ) : null}
            </View>
          </>
        }
      >
        {/* ── Top StatCards ── */}
        <View className={gridClass}>
          <StatCard
            label="Enrolled students"
            value={enrolledCount}
            icon={Users}
          />
          <StatCard
            label="Total materials"
            value={materialStats.length}
            icon={FileText}
          />
          <StatCard
            label="Average grade"
            value={overallAvg !== null ? String(overallAvg) : '—'}
            icon={Award}
            trend={overallAvg !== null ? 'out of 100' : 'No grades yet'}
          />
        </View>

        {/* ── Material engagement ── */}
        <Text variant="h2" className="text-ink mb-3">
          Material engagement
        </Text>
        {materialStats.length === 0 ? (
          <Card className="mb-6">
            <Text variant="body" tone="muted">No materials uploaded yet.</Text>
          </Card>
        ) : (
          <View className="gap-3 mb-6">
            {materialStats.map((stat) => (
              <MaterialEngagementRow key={stat.id} stat={stat} />
            ))}
          </View>
        )}

        {/* ── Exercise performance ── */}
        <Text variant="h2" className="text-ink mb-3">
          Exercise performance
        </Text>
        {exerciseStats.length === 0 ? (
          <Card>
            <Text variant="body" tone="muted">No exercises uploaded yet.</Text>
          </Card>
        ) : (
          <View className="gap-3">
            {exerciseStats.map((stat) => (
              <ExercisePerformanceRow
                key={stat.id}
                stat={stat}
                enrolledCount={enrolledCount}
              />
            ))}
          </View>
        )}
      </Screen>
    );
  }

  // ── Student view ─────────────────────────────────────────────────────────

  const data = studentResult.analytics;
  const averageGrade = data?.averageGrade ?? null;
  const submittedCount = data?.submittedCount ?? 0;
  const totalExercises = data?.totalExercises ?? 0;
  const viewedCount = data?.viewedCount ?? 0;
  const totalMaterials = data?.totalMaterials ?? 0;

  const allSubmitted = submittedCount >= totalExercises && totalExercises > 0;
  const allViewed = viewedCount >= totalMaterials && totalMaterials > 0;
  const pendingExercises = Math.max(0, totalExercises - submittedCount);
  const pendingMaterials = Math.max(0, totalMaterials - viewedCount);

  const progressMessage = (() => {
    if (totalExercises === 0 && totalMaterials === 0) return null;
    if (allSubmitted && allViewed) return "You're all caught up!";
    const parts: string[] = [];
    if (pendingExercises > 0) {
      parts.push(
        `${pendingExercises} ${pendingExercises === 1 ? 'exercise' : 'exercises'} to submit`
      );
    }
    if (pendingMaterials > 0) {
      parts.push(
        `${pendingMaterials} ${pendingMaterials === 1 ? 'material' : 'materials'} to review`
      );
    }
    return `You have ${parts.join(' and ')}.`;
  })();

  return (
    <Screen
      scroll
      header={
        <>
          {backButton}
          <View className="flex-1 justify-center">
            <Text variant="title" className="font-heading text-ink" numberOfLines={1}>
              My progress
            </Text>
            {course?.title ? (
              <Text variant="caption" tone="muted" numberOfLines={1}>
                {course.title}
              </Text>
            ) : null}
          </View>
        </>
      }
    >
      {/* ── Top StatCards ── */}
      <View className={gridClass}>
        <StatCard
          label="Average grade"
          value={averageGrade !== null ? String(averageGrade) : '—'}
          icon={Award}
          trend={averageGrade !== null ? 'out of 100' : 'No grades yet'}
        />
        <StatCard
          label="Exercises submitted"
          value={`${submittedCount} of ${totalExercises}`}
          icon={CheckSquare}
        />
        <StatCard
          label="Materials viewed"
          value={`${viewedCount} of ${totalMaterials}`}
          icon={Eye}
        />
      </View>

      {/* ── Progress message ── */}
      {progressMessage ? (
        <Card className="items-center py-5 gap-2">
          <Text variant="title" className="text-ink font-heading text-center">
            {allSubmitted && allViewed ? '🎉' : '📚'}
          </Text>
          <Text variant="body" className="text-ink text-center">
            {progressMessage}
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}

// ── Loading skeleton ─────────────────────────────────────────────────────────

function AnalyticsSkeleton() {
  return (
    <View className="gap-4">
      <View className="flex-row gap-3">
        <Skeleton width="31%" height={80} rounded="card" />
        <Skeleton width="31%" height={80} rounded="card" />
        <Skeleton width="31%" height={80} rounded="card" />
      </View>
      <Skeleton width="40%" height={22} rounded="control" />
      <Skeleton width="100%" height={72} rounded="card" />
      <Skeleton width="100%" height={72} rounded="card" />
      <Skeleton width="40%" height={22} rounded="control" className="mt-2" />
      <Skeleton width="100%" height={100} rounded="card" />
    </View>
  );
}
