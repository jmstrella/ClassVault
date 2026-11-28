# Phase 5 Handoff — ClassVault

> **Stack rules (locked):** Expo SDK 58 + TypeScript strict + expo-router · NativeWind v4 +
> Tailwind 3.4 · Supabase only (no Firebase, no state libs) · lucide-react-native icons only ·
> No `any`, no `!`, no `@ts-ignore`. Read the full A1 rules doc before touching any file.

---

## 1. What was built

### Screens

| Route | File | Access |
|---|---|---|
| Submissions grading | `app/(app)/course/[id]/submissions/[materialId].tsx` | Course instructor only |
| Analytics dashboard | `app/(app)/course/[id]/analytics.tsx` | Instructor (course analytics) + Student (personal progress) |

### Components (`src/components/`)

| File | Purpose |
|---|---|
| `grading/SubmissionRow.tsx` | Card row: student name, file meta, Open button (signed URL), grade Input + Save, graded confirmation |
| `analytics/MaterialEngagementRow.tsx` | Instructor analytics: material title, type badge, view count, unique viewers |
| `analytics/ExercisePerformanceRow.tsx` | Instructor analytics: exercise title, submission count, avg/high/low grades |

### Services (`src/services/`)

| File | Exports |
|---|---|
| `analytics.ts` | `getInstructorAnalytics(courseId)`, `getStudentAnalytics(courseId, studentId)` |

### Hooks (`src/hooks/`)

| File | Exports |
|---|---|
| `useGrading.ts` | `useGrading(materialId)` — `submissions`, `isLoading`, `error`, `refetch`, `grade()`, `isGrading` |
| `useAnalytics.ts` | `useInstructorAnalytics(courseId)`, `useStudentAnalytics(courseId, studentId)` |

---

## 2. Data shapes

### InstructorAnalytics
```ts
{
  enrolledCount: number;
  materialStats: { id, title, type, viewCount, uniqueViewers }[];
  exerciseStats: { id, title, submissionCount, gradedCount,
                   averageGrade: number|null, highestGrade: number|null,
                   lowestGrade: number|null }[];
}
```

### StudentAnalytics
```ts
{
  averageGrade: number | null;   // null if no graded submissions
  submittedCount: number;
  totalExercises: number;
  viewedCount: number;           // distinct materials viewed
  totalMaterials: number;
}
```

---

## 3. How to run and test

```bash
cd ClassVault
npx expo start          # press W for web, A for Android
```

**Test: instructor analytics**
1. Sign in as instructor → open a course → tap "Course analytics"
2. Verify enrolled count matches Supabase `enrollments` table
3. Upload 2 exercises + 3 presentations; have a student view and submit
4. Confirm view counts and submission ratios update on refresh

**Test: student analytics**
1. Sign in as student → open an enrolled course → tap "Course analytics"
2. Submit exercises and open materials; verify counts increase
3. When all done: message shows "You're all caught up!"

**Test: grading**
1. Sign in as instructor → open an exercise material → tap "View submissions"
2. Enter a grade (0–100) → tap Save → badge updates to `85/100`
3. Enter invalid grade (e.g. `abc` or `150`) → inline error appears
4. Student view: material detail shows graded badge; student analytics average updates

---

## 4. RLS policies used by analytics

| Query | RLS policy |
|---|---|
| `enrollments` count | `enrollments_select_participant` |
| `materials` list | `materials_select_enrolled_or_owner` |
| `material_views` rows | `material_views_select_own_or_instructor` |
| `submissions` rows | `submissions_select_own_or_instructor` |
| Grade update | `submissions_update_grade_instructor` |

---

## 5. What the next phase must NOT change

- Private storage buckets (`lms-files`, `submission-files`) must remain private (SEC-5).
- Safe two-step deletion order: storage first, then DB row (FH-3).
- 80 MB upload cap and allowed MIME types (FH-1).
- Brand tokens locked in `tailwind.config.js` — no hex codes in components (BR-1).
- No `any`, `@ts-ignore`, or non-null assertions without justification (ST-5).
- All Supabase calls stay in `src/services/*`; screens call hooks only (DT-1).

---

## 6. Known issues and open items

- `material_views` are inserted when a student opens a file via `useOpenMaterial`
  (via `src/services/views.ts` → `logMaterialView`). The analytics screen reads those
  rows — no changes needed there.
- Analytics queries run two sequential round-trips (materials first, then views/submissions
  with real IDs). This is intentional: Supabase JS v2 does not support correlated subqueries
  in `.in()`. On large courses this adds ~100–200 ms. Acceptable for MVP.
- The analytics screen is reachable from the "Course analytics" button on the course detail
  screen (both instructor and student can tap it). The screen itself gates the instructor
  view behind `instructorOwns` and redirects non-owners.
