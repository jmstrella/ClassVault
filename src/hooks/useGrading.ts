import { useCallback, useState } from 'react';

import {
  gradeSubmission,
  listSubmissionsForExercise,
  type SubmissionWithStudent,
} from '../services/submissions';
import { type Submission } from '../types/database';
import { toUserMessage } from '../lib/errors';
import { useAsync } from './useAsync';

export interface UseGradingResult {
  submissions: SubmissionWithStudent[];
  isLoading: boolean;
  isRefreshing: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  /**
   * Grade a single submission. Validates the score (0–100), calls
   * gradeSubmission, then refetches the list so summary stats stay fresh.
   */
  grade: (submissionId: string, score: number) => Promise<Submission>;
  /** True while any grade() call is in flight. */
  isGrading: boolean;
}

/**
 * Data hook for the submissions grading screen (DT-1).
 * Wraps listSubmissionsForExercise with useAsync and exposes a grade() action.
 */
export function useGrading(materialId: string | undefined): UseGradingResult {
  const [isGrading, setIsGrading] = useState(false);

  const fetcher = useCallback(async (): Promise<SubmissionWithStudent[]> => {
    if (!materialId) return [];
    return listSubmissionsForExercise(materialId);
  }, [materialId]);

  const {
    data,
    error,
    isLoading,
    isRefreshing,
    refetch,
  } = useAsync<SubmissionWithStudent[]>(fetcher, [materialId]);

  const grade = useCallback(
    async (submissionId: string, score: number): Promise<Submission> => {
      setIsGrading(true);
      try {
        const updated = await gradeSubmission(submissionId, score);
        // Refetch so summary StatCards reflect the new graded count / average
        await refetch();
        return updated;
      } catch (err) {
        // Re-throw typed so the row can show an inline error (DT-2)
        throw new Error(toUserMessage(err));
      } finally {
        setIsGrading(false);
      }
    },
    [refetch]
  );

  return {
    submissions: data ?? [],
    isLoading,
    isRefreshing,
    error,
    refetch,
    grade,
    isGrading,
  };
}
