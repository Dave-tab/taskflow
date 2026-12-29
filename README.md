# TaskFlow

A clean, private personal task management application that lets authenticated users organize daily responsibilities into separate lists and track progress across devices.

---

## Product Overview

TaskFlow focuses on simplicity, reliability, and strict per-user data isolation. First-time visitors can register an account, create dedicated personal lists, add and edit tasks, mark items complete or reopen them, and pick up from any browser or mobile device without losing state.

### Features

- **Email & Password Authentication**: User registration, sign-in, persistent browser sessions (`browserLocalPersistence`), and secure logout via Firebase Authentication.
- **Route Protection**: Authenticated routes (`/dashboard`, `/lists/:listId`) wait for Firebase Auth initialization before rendering or redirecting, and public auth routes (`/`, `/login`, `/register`) redirect signed-in users to their dashboard.
- **Personal List Management**: Create, view, rename, and delete personal lists with real-time Firestore synchronization and live open-task counts (`Open = Total - Completed`).
- **Cascade List Deletion**: Deleting a list atomically deletes all nested task documents inside `items` in batches so no orphaned documents remain.
- **Task Management**: Add tasks, edit task descriptions inline, toggle completion status with one click/tap, filter by All / Open / Completed, and delete individual tasks.
- **Responsive & Accessible UI**: Keyboard-navigable dialogs, semantic form labels, inline validation errors, loading skeletons, empty states, and non-blocking toast notifications across desktop and mobile viewports.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, React Router v7, Lucide React
- **Authentication**: Firebase Authentication (Email/Password)
- **Database**: Cloud Firestore (real-time listeners + `getCountFromServer` + batched writes)
- **Security**: Firestore Security Rules (`firestore.rules`) validated with `@firebase/eslint-plugin-security-rules`
- **Hosting / Deployment**: Firebase Hosting (configured in `firebase.json` with SPA rewrites) or AI Studio Cloud Run hosting

---

## Architecture Overview

```text
src/
  components/
    common/        # Button, Input, PasswordInput, Modal, ConfirmationDialog, EmptyState, SkeletonLoader, ToastNotification, ErrorBoundary
    layout/        # PublicHeader, AppLayout, UserMenu
    lists/         # ListCard, CreateListModal, RenameListModal
    tasks/         # AddTaskForm, TaskItem
  contexts/        # AuthContext, ToastContext
  hooks/           # useAuth, useLists, useTasks, useToast
  pages/           # LandingPage, LoginPage, RegisterPage, DashboardPage, ListDetailPage, NotFoundPage
  routes/          # ProtectedRoute, PublicRoute
  services/        # firebase, firestoreError, authService, listService, taskService
  types/           # auth, list, task
  utils/           # validation, errorMessages, date
```

---

## Database Structure

TaskFlow stores all user data hierarchically under the authenticated user's UID in Cloud Firestore:

- **`users/{userId}`** (`UserProfile`)
  - `uid`: `string`
  - `email`: `string`
  - `displayName`: `string`
  - `createdAt`: `timestamp`
- **`users/{userId}/lists/{listId}`** (`TaskList`)
  - `id`: `string`
  - `name`: `string` (1–100 characters, trimmed non-empty)
  - `createdAt`: `timestamp`
  - `updatedAt`: `timestamp`
- **`users/{userId}/lists/{listId}/items/{itemId}`** (`TaskItem`)
  - `id`: `string`
  - `text`: `string` (1–500 characters, trimmed non-empty)
  - `completed`: `boolean`
  - `createdAt`: `timestamp`
  - `updatedAt`: `timestamp`

Passwords are never stored in Firestore; Firebase Authentication manages credentials exclusively.

---

## Authentication Implementation

- **Registration (`registerUser`)**: Creates a Firebase Auth account via `createUserWithEmailAndPassword`, updates the Auth display name, and writes `users/{uid}` with `serverTimestamp()`.
- **Login (`loginUser`)**: Authenticates via `signInWithEmailAndPassword` and fetches the existing profile document without creating duplicates.
- **Session Persistence**: Configured with `browserLocalPersistence` and monitored via `onAuthStateChanged` inside `AuthContext`.

---

## Security Approach

Access control is enforced on the server via `firestore.rules` (not merely in client UI code):

- **Default Deny**: Unmatched paths are explicitly denied (`allow read, write: if false`).
- **Strict Ownership Isolation**: Every read and write under `/users/{userId}` requires `request.auth != null && request.auth.uid == userId`.
- **PII Protection**: Listing `/users` is forbidden (`allow list: if false`), and reading `/users/{userId}` is restricted solely to the owning user.
- **Schema & Type Validation**: Helper functions (`isValidUserProfile`, `isValidTaskList`, `isValidTaskItem`) enforce exact key allowlists (`hasAll` / `hasOnly`), data types, trimmed non-empty text, max string lengths, immutable `uid`/`id`/`createdAt`, and server timestamps (`request.time`).
- **Referential Integrity**: Task items cannot be created or updated unless their parent list exists.

---

## Environment Variable Setup

See `.env.example` for documented environment variables:

```env
APP_URL="MY_APP_URL"
VITE_FIREBASE_API_KEY="MY_FIREBASE_API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="MY_FIREBASE_AUTH_DOMAIN"
VITE_FIREBASE_PROJECT_ID="MY_FIREBASE_PROJECT_ID"
VITE_FIREBASE_STORAGE_BUCKET="MY_FIREBASE_STORAGE_BUCKET"
VITE_FIREBASE_MESSAGING_SENDER_ID="MY_FIREBASE_MESSAGING_SENDER_ID"
VITE_FIREBASE_APP_ID="MY_FIREBASE_APP_ID"
VITE_FIREBASE_FIRESTORE_DATABASE_ID="MY_FIRESTORE_DATABASE_ID"
```

TaskFlow is configured for Firebase project `taskflow-aece5` using the **Standard edition `(default)`** Cloud Firestore database (with `VITE_FIREBASE_*` environment variable overrides supported in `src/services/firebase.ts`). Never commit private `.env` files or server secrets to Git.

---

## Firebase Project Configuration

1. Open the [Firebase Console](https://console.firebase.google.com/) for your project (`taskflow-aece5`).
2. Navigate to **Authentication -> Sign-in method** and ensure the **Email/Password** provider is **Enabled**.
3. Under **Firestore Database**, confirm the **Standard edition `(default)`** database is created.
4. Under **Authentication -> Settings -> Authorized domains**, verify your preview and production domains are listed.
5. Publish `firestore.rules` to your Firestore database (via **Firestore Database -> Rules** or `firebase deploy --only firestore:rules`).

---

## Local Installation & Development Commands

```bash
# Install dependencies
npm install

# Start the development server (port 3000)
npm run dev

# Type-check with TypeScript
npm run lint

# Lint Firestore security rules
npx eslint firestore.rules

# Build for production
npm run build
```

---

## Production Build & Deployment Instructions

1. Build the production bundle:
   ```bash
   npm run build
   ```
2. Deploy Firestore security rules and static SPA hosting via Firebase CLI:
   ```bash
   firebase deploy --only firestore:rules,hosting
   ```
   `firebase.json` is preconfigured with `"rewrites": [{ "source": "**", "destination": "/index.html" }]` so refreshing protected routes (`/dashboard`, `/lists/:listId`) resolves cleanly on HTTPS hosting.

---

## Known Limitations

- **Email/Password Provider Activation**: Firebase Authentication's Email/Password sign-in provider must be enabled once in the Firebase Console (**Authentication -> Sign-in method -> Email/Password**) before new user registration and email login will succeed.
- **Rules Unit Tests**: `firestore.rules.test.ts` documents the 12 adversarial test cases for the Firebase Local Emulator Suite; executing it locally requires Java + Firebase Emulator (`firebase emulators:start --only firestore`).
