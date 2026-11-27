import { useCallback } from 'react';

import {
  getInstructorAnalytics,
  getStudentAnalytics,
  type InstructorAnalytics,
  type StudentAnalytics,
} from '../services/analytics';
import { useAsync, type UseAsyncResult } from './useAsync';

// ── Instructor hook ───────────────────────────────────────────────────────────

export interface UseInstructorAnalyticsResult
  extends Omit<UseAsyncResult<InstructorAnalytics | null>, 'data'> {
  analytics: InstructorAnalytics | null;
}

/**
 * Fetches instructor-scoped analytics for a course.
 * Re-runs whenever courseId changes.
 */
export function useInstructorAnalytics(
  courseId: string | undefined
): UseInstructorAnalyticsResult {
  const fetcher = useCallback(async (): Promise<InstructorAnalytics | null> => {
    if (!courseId) return null;
    return getInstructorAnalytics(courseId);
  }, [courseId]);

  const result = useAsync<InstructorAnalytics | null>(fetcher, [courseId]);

  return { ...result, analytics: result.data ?? null };
}

// ── Student hook ──────────────────────────────────────────────────────────────

export interface UseStudentAnalyticsResult
  extends Omit<UseAsyncResult<StudentAnalytics | null>, 'data'> {
  analytics: StudentAnalytics | null;
}

/**
 * Fetches student-scoped analytics for a course.
 * Re-runs whenever courseId or studentId changes.
 */
export function useStudentAnalytics(
  courseId: string | undefined,
  studentId: string | undefined
): UseStudentAnalyticsResult {
  const fetcher = useCallback(async (): Promise<StudentAnalytics | null> => {
    if (!courseId || !studentId) return null;
    return getStudentAnalytics(courseId, studentId);
  }, [courseId, studentId]);

  const result = useAsync<StudentAnalytics | null>(fetcher, [courseId, studentId]);

  return { ...result, analytics: result.data ?? null };
}
