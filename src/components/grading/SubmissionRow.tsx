import { useState } from 'react';
import { Linking, View } from 'react-native';
import { CheckCircle2, ExternalLink } from 'lucide-react-native';

import { Badge, Button, Card, Input, Text } from '@/components/ui';
import { formatBytes, formatDate } from '@/lib/format';
import { toUserMessage } from '@/lib/errors';
import { getSubmissionSignedUrl, type SubmissionWithStudent } from '@/services/submissions';

export interface SubmissionRowProps {
  submission: SubmissionWithStudent;
  onGrade: (submissionId: string, score: number) => Promise<void>;
}

/**
 * Card-based row for the instructor submissions list.
 * SEC-6: RLS policy submissions_update_grade_instructor enforces instructor-only write.
 */
export function SubmissionRow({ submission, onGrade }: SubmissionRowProps) {
  const isGraded = submission.grade !== null;
  const studentName = submission.student?.full_name ?? 'Unknown student';

  const [gradeInput, setGradeInput] = useState(
    isGraded ? String(submission.grade) : ''
  );
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);

  const handleOpen = async () => {
    setIsOpening(true);
    setOpenError(null);
    try {
      const url = await getSubmissionSignedUrl(submission.file_path);
      await Linking.openURL(url);
    } catch (err) {
      setOpenError(toUserMessage(err));
    } finally {
      setIsOpening(false);
    }
  };

  const handleGradeChange = (text: string) => {
    setGradeInput(text);
    if (validationError) setValidationError(null);
    if (saveError) setSaveError(null);
  };

  const handleSave = async () => {
    const trimmed = gradeInput.trim();
    const parsed = Number(trimmed);

    if (trimmed === '' || !Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
      setValidationError('Enter a number from 0 to 100.');
      return;
    }

    const score = Math.round(parsed);
    setIsSaving(true);
    setSaveError(null);
    try {
      await onGrade(submission.id, score);
      setGradeInput(String(score));
    } catch (err) {
      setSaveError(toUserMessage(err));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card
      className="gap-3"
      accessibilityLabel={`Submission by ${studentName}`}
    >
      {/* Student name + status badge */}
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="title" className="text-ink font-heading flex-1" numberOfLines={1}>
          {studentName}
        </Text>
        <Badge
          label={isGraded ? `${submission.grade}/100` : 'Submitted'}
          className={isGraded ? 'bg-emerald-200' : 'bg-emerald-100'}
        />
      </View>

      {/* File meta */}
      <View className="flex-row items-center gap-1 flex-wrap">
        <Text variant="small" className="text-ink font-heading" numberOfLines={1}>
          {submission.file_name}
        </Text>
        <Text variant="caption" tone="muted">
          · {formatBytes(submission.size_bytes)} · {formatDate(submission.created_at)}
        </Text>
      </View>

      {/* Open button */}
      <Button
        variant="ghost"
        label="Open submission"
        icon={<ExternalLink size={18} strokeWidth={1.75} className="text-action" />}
        onPress={handleOpen}
        loading={isOpening}
        disabled={isOpening}
        accessibilityLabel={`Open submission file from ${studentName}`}
      />
      {openError ? (
        <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
          {openError}
        </Text>
      ) : null}

      {/* Grade input + save */}
      <View className="border-t border-line pt-3 gap-3">
        <View className="flex-row items-end gap-3">
          <View className="flex-1">
            <Input
              label="Grade"
              placeholder="0–100"
              value={gradeInput}
              onChangeText={handleGradeChange}
              keyboardType="numeric"
              maxLength={3}
              returnKeyType="done"
              onSubmitEditing={handleSave}
              errorText={validationError ?? undefined}
              editable={!isSaving}
              accessibilityLabel={`Grade for ${studentName}`}
            />
          </View>
          <Button
            variant="primary"
            label="Save"
            loading={isSaving}
            disabled={isSaving}
            onPress={handleSave}
            accessibilityLabel={`Save grade for ${studentName}`}
            className="self-end"
          />
        </View>

        {saveError ? (
          <Text variant="caption" tone="danger" accessibilityLiveRegion="polite">
            {saveError}
          </Text>
        ) : null}

        {/* Graded confirmation */}
        {isGraded ? (
          <View
            className="flex-row items-center gap-1.5"
            accessibilityLabel={`Graded ${submission.grade} out of 100 on ${formatDate(submission.graded_at ?? submission.created_at)}`}
          >
            <CheckCircle2 size={16} strokeWidth={1.75} className="text-action shrink-0" />
            <Text variant="small" className="text-action font-heading">
              {submission.grade}/100
            </Text>
            <Text variant="caption" tone="muted">
              · Graded {formatDate(submission.graded_at ?? submission.created_at)}
            </Text>
          </View>
        ) : null}
      </View>
    </Card>
  );
}
