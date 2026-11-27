import { supabase } from '../lib/supabase';
import { toUserMessage } from '../lib/errors';
import { AppError } from '../types/domain';

// ── Instructor types ──────────────────────────────────────────────────────────

export interface MaterialStat {
  id: string;
  title: string;
  type: 'presentation' | 'exercise';
  viewCount: number;
  uniqueViewers: number;
}

export interface ExerciseStat {
  id: string;
  title: string;
  submissionCount: number;
  gradedCount: number;
  /** null when no graded submissions exist */
  averageGrade: number | null;
  highestGrade: number | null;
  lowestGrade: number | null;
}

export interface InstructorAnalytics {
  enrolledCount: number;
  materialStats: MaterialStat[];
  exerciseStats: ExerciseStat[];
}

// ── Student types ─────────────────────────────────────────────────────────────

export interface StudentAnalytics {
  /** Average of this student's graded submissions in this course; null if none graded */
  averageGrade: number | null;
  submittedCount: number;
  totalExercises: number;
  viewedCount: number;
  totalMaterials: number;
}

// ── Instructor analytics ──────────────────────────────────────────────────────

/**
 * Returns engagement and performance analytics for a course (instructor only).
 * DT-3: selects only the columns required for each query.
 * RLS policies used:
 *   enrollments_select_participant   — course instructor can count enrollments
 *   materials_select_enrolled_or_owner — instructor can read all materials
 *   material_views_select_own_or_instructor — instructor can read all views
 *   submissions_select_own_or_instructor — instructor can read all submissions
 */
export async function getInstructorAnalytics(
  courseId: string
): Promise<InstructorAnalytics> {
  // Run all queries in parallel for speed
  const [enrollmentRes, materialsRes] = await Promise.all([
    // 1. Enrolled student count
    supabase
      .from('enrollments')
      .select('id', { count: 'exact', head: true })
      .eq('course_id', courseId),

    // 2. All materials in this course (id, title, type)
    supabase
      .from('materials')
      .select('id, title, type')
      .eq('course_id', courseId)
      .order('created_at', { ascending: true }),
  ]);

  if (enrollmentRes.error) {
    throw new AppError('ANALYTICS_FAILED', toUserMessage(enrollmentRes.error));
  }
  if (materialsRes.error) {
    throw new AppError('ANALYTICS_FAILED', toUserMessage(materialsRes.error));
  }

  const materials = (materialsRes.data ?? []) as {
    id: string;
    title: string;
    type: 'presentation' | 'exercise';
  }[];
  const materialIds = materials.map((m) => m.id);
  const enrolledCount = enrollmentRes.count ?? 0;

  // Re-fetch views and submissions with the real material IDs
  const [realViewsRes, realSubsRes] = await Promise.all([
    materialIds.length > 0
      ? supabase
          .from('material_views')
          .select('material_id, user_id')
          .in('material_id', materialIds)
      : Promise.resolve({ data: [], error: null }),

    materialIds.length > 0
      ? supabase
          .from('submissions')
          .select('material_id, student_id, grade')
          .in('material_id', materialIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (realViewsRes.error) {
    throw new AppError('ANALYTICS_FAILED', toUserMessage(realViewsRes.error));
  }
  if (realSubsRes.error) {
    throw new AppError('ANALYTICS_FAILED', toUserMessage(realSubsRes.error));
  }

  const viewRows = (realViewsRes.data ?? []) as { material_id: string; user_id: string }[];
  const subRows = (realSubsRes.data ?? []) as {
    material_id: string;
    student_id: string;
    grade: number | null;
  }[];

  // ── Build materialStats (all materials, sorted by viewCount desc) ─────────

  const materialStats: MaterialStat[] = materials
    .map((m) => {
      const rows = viewRows.filter((v) => v.material_id === m.id);
      const viewCount = rows.length;
      const uniqueViewers = new Set(rows.map((v) => v.user_id)).size;
      return { id: m.id, title: m.title, type: m.type, viewCount, uniqueViewers };
    })
    .sort((a, b) => b.viewCount - a.viewCount);

  // ── Build exerciseStats (exercises only) ──────────────────────────────────

  const exercises = materials.filter((m) => m.type === 'exercise');

  const exerciseStats: ExerciseStat[] = exercises.map((m) => {
    const subs = subRows.filter((s) => s.material_id === m.id);
    const submissionCount = subs.length;
    const graded = subs.filter((s) => s.grade !== null);
    const gradedCount = graded.length;
    const grades = graded.map((s) => Number(s.grade));

    return {
      id: m.id,
      title: m.title,
      submissionCount,
      gradedCount,
      averageGrade:
        grades.length > 0
          ? Math.round(grades.reduce((a, b) => a + b, 0) / grades.length)
          : null,
      highestGrade: grades.length > 0 ? Math.max(...grades) : null,
      lowestGrade: grades.length > 0 ? Math.min(...grades) : null,
    };
  });

  return { enrolledCount, materialStats, exerciseStats };
}

// ── Student analytics ─────────────────────────────────────────────────────────

/**
 * Returns this student's personal progress in a course.
 * RLS policies:
 *   submissions_select_own_or_instructor — student reads own submissions
 *   material_views_select_own_or_instructor — student reads own views
 *   materials_select_enrolled_or_owner — enrolled student reads material list
 */
export async function getStudentAnalytics(
  courseId: string,
  studentId: string
): Promise<StudentAnalytics> {
  // 1. All material ids for this course (to derive totals)
  const materialsRes = await supabase
    .from('materials')
    .select('id, type')
    .eq('course_id', courseId);

  if (materialsRes.error) {
    throw new AppError('ANALYTICS_FAILED', toUserMessage(materialsRes.error));
  }

  const materials = (materialsRes.data ?? []) as { id: string; type: string }[];
  const materialIds = materials.map((m) => m.id);
  const totalMaterials = materials.length;
  const exerciseIds = materials.filter((m) => m.type === 'exercise').map((m) => m.id);
  const totalExercises = exerciseIds.length;

  if (materialIds.length === 0) {
    return {
      averageGrade: null,
      submittedCount: 0,
      totalExercises: 0,
      viewedCount: 0,
      totalMaterials: 0,
    };
  }

  // 2. This student's submissions and views — parallel fetch
  const [subsRes, viewsRes] = await Promise.all([
    exerciseIds.length > 0
      ? supabase
          .from('submissions')
          .select('material_id, grade')
          .eq('student_id', studentId)
          .in('material_id', exerciseIds)
      : Promise.resolve({ data: [], error: null }),

    supabase
      .from('material_views')
      .select('material_id')
      .eq('user_id', studentId)
      .in('material_id', materialIds),
  ]);

  if (subsRes.error) {
    throw new AppError('ANALYTICS_FAILED', toUserMessage(subsRes.error));
  }
  if (viewsRes.error) {
    throw new AppError('ANALYTICS_FAILED', toUserMessage(viewsRes.error));
  }

  const submissions = (subsRes.data ?? []) as { material_id: string; grade: number | null }[];
  const viewRows = (viewsRes.data ?? []) as { material_id: string }[];

  const submittedCount = submissions.length;
  // Count distinct materials viewed (a student may view the same material multiple times)
  const viewedCount = new Set(viewRows.map((v) => v.material_id)).size;

  const gradedSubs = submissions.filter((s) => s.grade !== null);
  const grades = gradedSubs.map((s) => Number(s.grade));
  const averageGrade =
    grades.length > 0
      ? Math.round(grades.reduce((a, b) => a + b, 0) / grades.length)
      : null;

  return {
    averageGrade,
    submittedCount,
    totalExercises,
    viewedCount,
    totalMaterials,
  };
}
