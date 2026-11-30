<div align="center">

# ClassVault

Every class file, in one vault — a role-based LMS for instructors and students.

📱 **[Download Android APK](https://expo.dev/artifacts/eas/Gwi-w4kXcfXU_SamuuGBg3eyd5O5WmInovkuc3zRVVI.apk)** 

</div>

---

## What is ClassVault

**ClassVault** keeps course files, exercise submissions, grades, and class discussions organized in one place — replacing scattered group-chat links and email threads.

- **Role-based access** — Separate experiences for **Instructors** and **Students**, enforced at both the UI and PostgreSQL Row Level Security (RLS) levels.
- **6-character join codes** — Instructors create a course and share an auto-generated join code; students enroll in seconds.
- **Presentations & Exercises** — Upload `.pdf`, `.ppt`, and `.pptx` files up to **80 MB** individually or in batches, with short-lived signed URLs for secure viewing.
- **Submissions & grading** — Students upload exercise deliverables directly to the activity; instructors review files and assign numeric grades (`0–100`).
- **Material discussions** — Chronological comment threads per material with timestamps formatted in **24-hour Philippine Time (PHT)**.
- **Role-aware analytics** — Instructors track class enrollment, material views, and grade distributions; students track their personal average, submission progress, and viewed materials.

---

## User Onboarding

### For Instructors

1. **Create an account**
   - Open ClassVault on Android or Web and tap **Sign up**.
   - Enter your full name, email address, and password (minimum 8 characters), select **Instructor** as your role, and submit.
2. **Create a course & share the join code**
   - On the **Courses** dashboard, tap **Create course**.
   - Enter the course code (e.g., `IT101`), title, and an optional description, then tap **Create course**.
   - Copy the auto-generated **6-character join code** shown on the course header and share it with your students.
3. **Upload materials**
   - Open your course and tap **Upload material**.
   - Choose **Presentation** or **Exercise**, select one or multiple `.pdf`, `.ppt`, or `.pptx` files (up to **80 MB** each), confirm titles, and tap **Upload**.
4. **Grade submissions & monitor progress**
   - Open any **Exercise** and tap **View submissions** to open student files and enter numeric grades (`0–100`).
   - Tap **Course analytics** on the course screen to monitor enrolled students, material view counts, and class grade averages.

### For Students

1. **Create an account**
   - Open ClassVault on Android or Web and tap **Sign up**.
   - Enter your full name, email address, and password (minimum 8 characters), select **Student** as your role, and submit.
2. **Enroll in a course**
   - On the **Courses** dashboard, tap **Enroll**.
   - Enter the **6-character join code** provided by your instructor and tap **Join course**.
3. **Browse materials & comment**
   - Open your enrolled course and switch between the **Presentations** and **Exercises** tabs.
   - Tap any material to view its details, open the file in your device's native viewer or browser, or post questions in the comment thread.
4. **Submit exercises & track grades**
   - Open an **Exercise** material, tap **Submit**, and upload your `.pdf`, `.ppt`, or `.pptx` deliverable (up to **80 MB**). You can re-upload to replace your submission before grading.
   - View your assigned grades directly on the exercise list or tap **Course analytics** to see your course average and completion progress.

---

## Developer Setup

### Prerequisites

- [Node.js](https://nodejs.org) (v18 or v20 LTS) and `npm`
- [Git](https://git-scm.com/downloads)
- [Expo Go](https://expo.dev/go) (for physical device testing) or [Android Studio](https://developer.android.com/studio) (for Android Emulator)
- A [Supabase](https://supabase.com) project with the migrations in `supabase/migrations/` applied

### Local Installation

```bash
# 1. Clone the repository
git clone [https://github.com/kurtscp/ClassVault.git](https://github.com/kurtscp/ClassVault.git)
cd ClassVault

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
# → Open .env and fill in your Supabase URL and anon key

# 4. Start the Expo development server
npx expo start -c
```

While the Metro server is running:
- Press **`w`** to open in your web browser (`http://localhost:8081`)
- Press **`a`** to launch on a running Android Emulator
- Scan the terminal QR code with **Expo Go** on Android/iOS (same Wi-Fi network)

### Available Scripts & Commands

| Command | Description |
| :--- | :--- |
| `npx expo start` | Start the Metro development server |
| `npx expo start -c` | Start the development server with a cleared cache |
| `npx tsc --noEmit` | Run strict TypeScript type-checking across the project |
| `npx expo-doctor` | Check Expo SDK configuration and package compatibility |
| `npx expo export --platform web` | Build the static web bundle into `dist/` |
| `eas build -p android --profile preview` | Build an installable Android `.apk` via Expo Application Services |

### Environment Variables

| Variable | Required | Description |
| :--- | :---: | :--- |
| `EXPO_PUBLIC_SUPABASE_URL` | ✓ | Your Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | ✓ | Your Supabase anonymous (public) key |

Both keys are available under **Supabase Dashboard → Project Settings → API**. Never commit `.env` or expose the `service_role` key.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Expo + Expo Router (file-based routing) |
| **Language** | TypeScript (strict mode) |
| **Styling** | NativeWind v4 + Tailwind CSS 3.4 |
| **Backend & DB** | Supabase (PostgreSQL, Auth, Row Level Security, Private Storage) |
| **Icons & Fonts** | `lucide-react-native`, Plus Jakarta Sans, Inter |
| **Deployment** | EAS Build (Android `.apk`), Static Web Export (`dist/`) |

---

## Project Structure

```text
ClassVault/
├── app/                          # Expo Router screens and layouts
│   ├── (auth)/                   # Sign-in and sign-up screens
│   ├── (app)/                    # Authenticated tabs, course, material, submission & analytics screens
│   ├── _layout.tsx               # Root providers, fonts, and auth guard
│   └── index.tsx                 # Entry session redirect
├── assets/
│   └── brand/                    # ClassVault logos, app icons, and splash assets
├── docs/                         # Product specifications
├── src/
│   ├── components/
│   │   ├── analytics/            # Analytics breakdown rows
│   │   ├── comments/             # Comment thread item and input components
│   │   ├── courses/              # Course cards, material rows, and upload triggers
│   │   ├── enrollment/           # Enrollment join-code components
│   │   ├── grading/              # Submission review and grading rows
│   │   └── ui/                   # Reusable UI primitives (Button, Card, Input, Text, StatCard, etc.)
│   ├── hooks/                    # Custom React hooks (useAuth, useCourses, useMaterials, etc.)
│   ├── lib/                      # Supabase client, file helpers, env config, PHT formatters, error mappers
│   ├── services/                 # Typed Supabase service layer (auth, courses, storage, grading, analytics)
│   └── types/                    # TypeScript database and domain definitions
├── supabase/
│   └── migrations/               # Ordered SQL schema, RLS policies, and RPC functions
├── .env.example                  # Environment variable template
├── app.json                      # Expo app configuration
├── tailwind.config.js            # Brand color and typography tokens
└── package.json
```

---

## Database & Storage Overview

- **Tables (`supabase/migrations/`):** `profiles`, `courses`, `enrollments`, `materials`, `comments`, `submissions`, and `material_views` — all protected by Row Level Security.
- **RPC & Triggers:** Automatic profile creation on sign-up, `generate_join_code()` for unique 6-character course codes, and `enroll_with_code()` (`SECURITY DEFINER`) for safe student enrollment.
- **Private Storage Buckets:** `lms-files` (course materials) and `submission-files` (student exercise deliverables), capped at **80 MB** per file (`.pdf`, `.ppt`, `.pptx`) and accessed exclusively via time-limited signed URLs.