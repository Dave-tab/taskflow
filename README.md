# TaskFlow

A clean, private personal task and checklist Progressive Web App (PWA) for organizing daily priorities, reusable packing lists, color-coded tasks, and due-date reminders across devices.

- **Live URL**: https://taskflow-4504.ai.studio
- **Hosting**: AI Studio app hosting (Firebase Hosting rules & security headers are also configured in `firebase.json`)
- **Firebase Project**: `taskflow-aece5` (Standard `(default)` Firestore database)

---

## Features

- **Email & Password Authentication**: Registration, sign-in, persistent browser sessions (`browserLocalPersistence` with fallbacks), and sign-out via Firebase Authentication. Registration waits for profile and starter-list creation before redirecting to `/dashboard`, and signs out cleanly if profile creation fails.
- **Protected Routing**: Private routes (`/dashboard`, `/upcoming`, `/lists/:listId`) wait for Firebase Auth initialization before rendering or redirecting.
- **Personal List Management**: Create, rename, pin, duplicate (as a fresh unchecked copy), reset completed items in one tap, and delete lists (batch-deleting nested items before deleting the list).
- **Rich Task Management**: Add and edit tasks inline with due dates/times, priority (`low` / `medium` / `high`), color coding, quick notes, completion toggles, and `All` / `Open` / `Completed` filters.
- **Upcoming Schedule & `.ics` Export**: Grouped `Overdue`, `Today`, `Upcoming`, and `Completed` views plus standard `.ics` export for single tasks, single lists, or your full open schedule.
- **Live Due-Date Alerts**: Per-user reminder settings (lead time, built-in Web Audio tones, optional custom audio uploads up to 5 MB stored privately in IndexedDB, volume, repeat mode, snooze, and Service Worker notifications) isolated per user account in the browser and cleared immediately on logout.
- **Installable PWA**: Web App Manifest and Workbox caching via `vite-plugin-pwa`, responsive mobile headers, keyboard focus trapping in modals, and accessible labels.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Lucide React, `vite-plugin-pwa`
- **Authentication**: Firebase Authentication (Email/Password)
- **Database**: Cloud Firestore (real-time listeners, `getCountFromServer`, batched writes)
- **Security**: Firestore Security Rules (`firestore.rules`) linted with `@firebase/eslint-plugin-security-rules`
- **Runtime & Package Manager**: Node.js `>=20`, Bun (`bun.lock`)

---

## Architecture Overview

```text
src/
  components/
    common/        # Button, Input, PasswordInput, Modal (focus trap), ConfirmationDialog, EmptyState, SkeletonLoader, ToastNotification, ErrorBoundary, PWAInstallButton
    landing/       # InteractivePreview
    layout/        # PublicHeader, AppLayout, UserMenu
    lists/         # ListCard, CreateListModal, RenameListModal
    tasks/         # AddTaskForm, TaskItem
    upcoming/      # AddReminderModal, ActiveReminderBanner, ReminderSettingsModal
  contexts/        # AuthContext, ReminderAlertContext, ToastContext
  data/            # listTemplates
  hooks/           # useAuth, useLists, useTasks, useUpcomingTasks, usePageSeo, useToast
  pages/           # LandingPage, LoginPage, RegisterPage, DashboardPage, UpcomingPage, ListDetailPage, NotFoundPage
  routes/          # ProtectedRoute, PublicRoute
  services/        # firebase, firestoreError, authService, listService, taskService
  types/           # auth, list, task
  utils/           # alerts, calendar, customSoundStore, date, errorMessages, taskStyles, validation
```

---

## Database Structure

All user data is stored hierarchically under the authenticated user's UID in Cloud Firestore:

- **`users/{userId}`** (`UserProfile`)
  - `uid`: `string` (matches `request.auth.uid`)
  - `email`: `string` (matches auth token email when present)
  - `displayName`: `string` (1–80 chars, trimmed non-empty)
  - `createdAt`: `timestamp` (immutable server timestamp)
- **`users/{userId}/lists/{listId}`** (`TaskList`)
  - `id`: `string`
  - `name`: `string` (1–100 chars, trimmed non-empty)
  - `pinned`: `boolean` (optional)
  - `recurrence`: `'none' | 'daily' | 'weekly'` (optional)
  - `createdAt`: `timestamp` (immutable server timestamp)
  - `updatedAt`: `timestamp` (server timestamp)
- **`users/{userId}/lists/{listId}/items/{itemId}`** (`TaskItem`)
  - `id`: `string`
  - `text`: `string` (1–500 chars, trimmed non-empty)
  - `completed`: `boolean`
  - `dueDate`: `string | null` (`YYYY-MM-DD` or `YYYY-MM-DDTHH:mm`, optional)
  - `priority`: `'low' | 'medium' | 'high'` (optional)
  - `notes`: `string` (0–500 chars, optional)
  - `color`: `'default' | 'blue' | 'emerald' | 'amber' | 'rose' | 'violet' | 'slate'` (optional)
  - `createdAt`: `timestamp` (immutable server timestamp)
  - `updatedAt`: `timestamp` (server timestamp)

Passwords are never stored in Firestore; Firebase Authentication manages credentials exclusively.

---

## Security Model

- **Default Deny**: Unmatched Firestore paths are denied (`allow read, write: if false`).
- **Strict Ownership Isolation**: All reads and writes under `/users/{userId}` require `request.auth != null && request.auth.uid == userId`.
- **PII Protection**: Listing `/users` is forbidden; profile emails must match `request.auth.token.email` when present.
- **Schema & Referential Integrity**: Rules enforce exact field allowlists, data types, trimmed non-empty text, max lengths, immutable `uid`/`id`/`createdAt`, server timestamps (`request.time`), and require the parent list to exist on task item reads and writes.
- **Environment-Only Firebase Config**: `src/services/firebase.ts` reads configuration strictly from `VITE_FIREBASE_*` environment variables with startup validation (no hardcoded fallback config).
- **Per-User Browser Storage**: Alert preferences, triggered reminder keys, snooze state (`localStorage`), and custom alarm sounds (IndexedDB) are namespaced by user UID and cleared from active UI state on logout.
- **HTTP Security Headers**: `firebase.json` configures `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Content-Security-Policy` for Firebase Hosting deployments.

---

## Local Setup

1. Ensure **Node.js `>=20`** and **Bun** are installed.
2. Copy `.env.example` to `.env.local` and fill in your Firebase web app config:
   ```env
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_firebase_app_id
   VITE_FIREBASE_MEASUREMENT_ID=
   VITE_FIREBASE_FIRESTORE_DATABASE_ID=
   ```
   Leave `VITE_FIREBASE_FIRESTORE_DATABASE_ID` blank for the Standard `(default)` Firestore database. Never commit `.env.local` or service-account keys.
3. Install dependencies and start the dev server:
   ```bash
   bun install
   bun run dev
   ```
   The dev server runs on `http://localhost:3000`.

### Common Commands

```bash
bun run dev         # Start development server (port 3000)
bun run lint        # Type-check with TypeScript (tsc --noEmit)
bun run lint:rules  # Lint firestore.rules with Firebase security rules plugin
bun run build       # Build production bundle into dist/
bun run clean       # Remove dist/ (cross-platform Node command)
```

---

## Firebase Console Setup Checklist

1. Enable **Authentication -> Sign-in method -> Email/Password**.
2. Confirm the **Standard `(default)`** Firestore database exists and publish `firestore.rules`.
3. Add `taskflow-4504.ai.studio` (and your hosting domain) to **Authentication -> Settings -> Authorized domains**.
4. Recommended hardening: enable **Email Enumeration Protection**, enable **Firebase App Check** for Auth & Firestore, and restrict the Firebase Web API key by HTTP referrer in Google Cloud Console.

---

## Deployment

```bash
bun run build
firebase deploy --only firestore:rules,hosting
```

`firebase.json` includes SPA rewrites (`** -> /index.html`) and security headers for HTTPS hosting.

---

## Test Account (Review / Judges)

> Create a dedicated demo account in Firebase Auth with at least one list containing both open and completed tasks, then replace these placeholders before submission:
>
> - Email: `reviewer12@gmail.com`
> - Password: `Password@123`

---

## Known Limitations

- **Closed-App Alarm Timing**: Browsers cannot run exact-time custom sound alarms when the app is completely closed without a backend push server; users can export dated tasks/schedules as `.ics` files for native lock-screen alarms in Google, Apple, or Outlook Calendar.
- **Query Caps**: The real-time list view loads up to 100 lists and up to 500 items per list (`getCountFromServer` reports exact totals on dashboard cards).
- **Rules Test Suite**: `firestore.rules.test.ts` documents 12 adversarial test cases for the Firebase Local Emulator Suite; running automated emulator tests requires Java and `@firebase/rules-unit-testing`.
- **Profile Deletion**: Deleting a `/users/{userId}` document directly in Firestore does not automatically cascade-delete nested subcollections without a Cloud Function or client cleanup script.
