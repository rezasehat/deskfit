# DeskFit Coach

DeskFit Coach is a mobile-first health and habit MVP for Indonesian desk workers. The app keeps the surface simple, but uses a rule-based coaching engine to adapt nutrition, movement, hydration, fasting, and beginner-safe training for sedentary users, beginners, overweight users, and people with obesity.

The UI is in Bahasa Indonesia. Code, comments, and docs are in English.

## Architecture

Text diagram:

```text
Browser / PWA
  -> Next.js App Router UI
    -> Server Components + Route Handlers
      -> Supabase Auth (SSR cookies only)
      -> Neon Postgres via Drizzle ORM (server-side only)
        -> Application tables
      -> Google Drive API (server-side storage provider only)
        -> Private media files
```

### Why Supabase Auth + Neon DB

- Supabase Auth gives a mature email/password and magic-link-ready auth layer with cookie-based SSR support.
- Neon is used as the only application database so the domain model stays fully owned by the app and Drizzle migrations.
- This keeps auth concerns and business data concerns separated:
  - Supabase manages sessions and users.
  - Neon stores onboarding, nutrition, workouts, progress, weekly reviews, and recommendations.

### Why Google Drive for MVP storage

- The MVP uses one owner-managed Google Drive account as the private file backend during the early/free stage.
- This avoids paying for separate object storage while keeping file access server-side only.
- The app never exposes Google OAuth tokens to the browser.
- Neon stores only file metadata and encrypted connection state.
- The storage provider is abstracted so the app can later move to R2, S3, or Supabase Storage without rewriting feature screens.

## Stack

- Next.js 16 App Router
- TypeScript
- Tailwind CSS
- shadcn-style UI components
- Recharts
- Zod + React Hook Form
- Supabase Auth with `@supabase/ssr`
- Neon Postgres with `@neondatabase/serverless`
- Drizzle ORM + drizzle-kit
- Google Drive API via `googleapis`
- PWA-ready responsive shell

## Route structure

```text
app/
  (public)/
  (auth)/
  (protected)/
```

Protected routes:

- `/beranda`
- `/makan`
- `/latihan`
- `/progres`
- `/profil`
- `/weekly-review`
- `/onboarding`

## Auth flow

- Supabase Auth is used for production auth only.
- Auth cookies are refreshed through:
  - [`middleware.ts`](/Users/mrwk/Documents/DeskFit Coach/middleware.ts)
  - [`lib/supabase/middleware.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/supabase/middleware.ts)
- Browser auth client:
  - [`lib/supabase/client.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/supabase/client.ts)
- Server auth client:
  - [`lib/supabase/server.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/supabase/server.ts)
- Session helpers:
  - [`lib/auth/session.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/auth/session.ts)

Implemented auth flows:

- Email/password login
- Email/password register
- Logout
- Magic link callback scaffold at `/auth/callback`
- Protected route gating
- Session-aware server layouts
- Session-aware client provider state

## User sync flow

Canonical identity model:

- `app_users.id` in Neon always matches `supabase.auth.user.id`
- There are no cross-database foreign keys to Supabase

Server-side sync strategy:

- `syncUserToNeon(supabaseUser)` is idempotent
- It runs when:
  - a signed-in user enters protected routes
  - a missing Neon user must be auto-repaired
- Helpers:
  - [`getCurrentAuthUser`](/Users/mrwk/Documents/DeskFit Coach/lib/auth/session.ts)
  - [`getCurrentAppUser`](/Users/mrwk/Documents/DeskFit Coach/lib/auth/session.ts)
  - [`requireAuth`](/Users/mrwk/Documents/DeskFit Coach/lib/auth/session.ts)
  - [`requireCompletedOnboarding`](/Users/mrwk/Documents/DeskFit Coach/lib/auth/session.ts)

## Database model

Drizzle schema lives in:

- [`db/schema/users.ts`](/Users/mrwk/Documents/DeskFit Coach/db/schema/users.ts)
- [`db/schema/catalog.ts`](/Users/mrwk/Documents/DeskFit Coach/db/schema/catalog.ts)
- [`db/schema/nutrition.ts`](/Users/mrwk/Documents/DeskFit Coach/db/schema/nutrition.ts)
- [`db/schema/workouts.ts`](/Users/mrwk/Documents/DeskFit Coach/db/schema/workouts.ts)
- [`db/schema/progress.ts`](/Users/mrwk/Documents/DeskFit Coach/db/schema/progress.ts)
- [`db/schema/storage.ts`](/Users/mrwk/Documents/DeskFit Coach/db/schema/storage.ts)

Main Neon tables:

1. `app_users`
2. `onboarding_profiles`
3. `health_flags`
4. `user_goals`
5. `reminder_settings`
6. `fasting_settings`
7. `food_items`
8. `meal_logs`
9. `hydration_logs`
10. `exercise_library`
11. `workout_programs`
12. `workout_days`
13. `workout_exercises`
14. `workout_sessions`
15. `progress_entries`
16. `weekly_reviews`
17. `sedentary_break_logs`
18. `daily_checkins`
19. `notification_preferences`
20. `coach_recommendations`
21. `storage_connections`
22. `media_assets`
23. `storage_folder_map`
24. `media_access_logs`

Relation summary:

- `app_users` is the root record for every authenticated user.
- Onboarding and preference tables are mostly `1:1` companions to `app_users`.
- Nutrition, hydration, workout, sedentary break, check-in, progress, and review tables are time-series records scoped by `app_users.id`.
- `workout_programs` stores the user’s current adaptive 12-week track.
- `workout_days` materializes weekly program days.
- `workout_exercises` materializes exercise rows for each workout day.
- `storage_connections` stores the owner Drive connection state with encrypted refresh token data.
- `media_assets` stores private file metadata only.
- `storage_folder_map` caches per-user Drive folder ids.
- `media_access_logs` records app-level media access actions.

## Recommendation engine

Server-side domain logic lives in:

- [`lib/engine/readiness.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/engine/readiness.ts)
- [`lib/engine/risk.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/engine/risk.ts)
- [`lib/engine/adherence.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/engine/adherence.ts)
- [`lib/engine/recovery.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/engine/recovery.ts)
- [`lib/engine/progress.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/engine/progress.ts)
- [`lib/engine/program.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/engine/program.ts)
- [`lib/engine/nutrition.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/engine/nutrition.ts)
- [`lib/engine/reminders.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/engine/reminders.ts)

The core rule engine still builds on [`lib/coach-engine.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/coach-engine.ts).

Implemented outputs:

- Readiness score
- Risk score
- Adherence score
- Recovery score
- Progress score
- Calorie target estimate
- Protein target range
- Water target
- Break reminder cadence
- Workout track selection
- Safer obesity/pain regressions
- Fasting status
- 12-week adaptive preview
- Materialized workout program rows persisted in Neon

## Repository and service layers

Repository boundary:

- [`db/repositories/index.ts`](/Users/mrwk/Documents/DeskFit Coach/db/repositories/index.ts)
- [`db/repositories/live-repository.ts`](/Users/mrwk/Documents/DeskFit Coach/db/repositories/live-repository.ts)
- [`db/repositories/mock-repository.ts`](/Users/mrwk/Documents/DeskFit Coach/db/repositories/mock-repository.ts)

Feature services:

- [`features/onboarding/service.ts`](/Users/mrwk/Documents/DeskFit Coach/features/onboarding/service.ts)
- [`features/meals/service.ts`](/Users/mrwk/Documents/DeskFit Coach/features/meals/service.ts)
- [`features/workouts/service.ts`](/Users/mrwk/Documents/DeskFit Coach/features/workouts/service.ts)
- [`features/progress/service.ts`](/Users/mrwk/Documents/DeskFit Coach/features/progress/service.ts)
- [`features/reviews/service.ts`](/Users/mrwk/Documents/DeskFit Coach/features/reviews/service.ts)

Validation is handled with Zod in each feature module.

## Storage architecture

Owner-connected MVP design:

- Supabase Auth remains the only user identity layer.
- Neon remains the only business database.
- Google Drive is used only as a server-side private file provider.
- The owner connects one Google account through OAuth 2.0 web-server flow.
- Normal app users never connect their own Google Drive in the MVP.
- Owner-connected OAuth is used instead of a service account because this MVP targets a personal Drive setup, not a Google Workspace Shared Drive.

Storage module layout:

- [`db/repositories/storage.repository.ts`](/Users/mrwk/Documents/DeskFit Coach/db/repositories/storage.repository.ts)
- [`db/repositories/media.repository.ts`](/Users/mrwk/Documents/DeskFit Coach/db/repositories/media.repository.ts)
- [`lib/auth/guards.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/auth/guards.ts)
- [`lib/google/oauth.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/google/oauth.ts)
- [`lib/google/drive.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/google/drive.ts)
- [`lib/storage/types.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/storage/types.ts)
- [`lib/storage/provider.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/storage/provider.ts)
- [`lib/storage/google-drive.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/storage/google-drive.ts)
- [`lib/storage/mock.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/storage/mock.ts)
- [`lib/storage/crypto.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/storage/crypto.ts)
- [`lib/storage/mime.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/storage/mime.ts)
- [`lib/storage/folders.ts`](/Users/mrwk/Documents/DeskFit Coach/lib/storage/folders.ts)
- [`features/storage/service.ts`](/Users/mrwk/Documents/DeskFit Coach/features/storage/service.ts)
- [`features/storage/queries.ts`](/Users/mrwk/Documents/DeskFit Coach/features/storage/queries.ts)

Folder strategy in Drive:

```text
/DeskFit Coach Storage
  /users
    /{appUserId}
      /progress-photos
      /meal-photos
      /exports
```

Token security model:

- Google access and refresh tokens are server-side only.
- Refresh tokens are encrypted at rest with AES-256-GCM.
- The encryption key comes from `GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY`.
- Raw token values are never sent to the client, never logged, and never placed in query strings.
- Access tokens are treated as temporary runtime credentials; Neon stores them only as optional cache metadata.

Admin flow:

- Admin page: [`/profil/storage`](/Users/mrwk/Documents/DeskFit Coach/app/(protected)/profil/storage/page.tsx)
- Connect route: `/api/integrations/google-drive/connect`
- Callback route: `/api/integrations/google-drive/callback`
- Disconnect route: `/api/integrations/google-drive/disconnect`
- Status route: `/api/integrations/google-drive/status`
- Upload route: `/api/storage/upload`
- Private stream route: `/api/storage/media/[id]`

How to connect the owner Drive:

1. In Google Cloud Console, create or reuse a project for DeskFit Coach.
2. Enable the Google Drive API for that project.
3. Create OAuth 2.0 Web Application credentials.
4. Add the exact redirect URI:
   `http://localhost:3000/api/integrations/google-drive/callback`
   or your deployed app callback URL.
5. Copy `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_OAUTH_REDIRECT_URI` into `.env.local`.
6. Generate a strong 32-byte encryption key for `GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY`.
7. Set `GOOGLE_DRIVE_ALLOWED_ADMIN_EMAIL` to the one app user who is allowed to connect the owner Drive.
8. Sign in as that admin email, open `/profil/storage`, and click `Connect Google Drive`.
9. After consent succeeds, run `Health check` and `Test upload` from the same page.

Helpful command for the encryption key:

```bash
openssl rand -base64 32
```

How to rotate or reconnect:

- If the refresh token is revoked or consent changes, use `Reconnect Drive` from `/profil/storage`.
- If you intentionally want to stop using the current Drive connection, use `Disconnect`, then connect again with the desired owner account.
- The admin page surfaces last error and last checked time to make reconnect decisions easier.

Current media integrations:

- Progress photos on [`/progres`](/Users/mrwk/Documents/DeskFit Coach/features/progress/progress-screen.tsx)
- Meal photo uploads linked back to `meal_logs.meal_photo_asset_id` on [`/makan`](/Users/mrwk/Documents/DeskFit Coach/features/nutrition/nutrition-screen.tsx)
- Avatar placeholder upload on [`/profil`](/Users/mrwk/Documents/DeskFit Coach/features/profile/profile-screen.tsx)

Consistency helpers:

- `verifyAndRepairStorageConnection()`
- `testStorageUpload()`
- `reconcileMissingDriveFile()`
- `reconcileOrphanedMetadata()`
- Script: `npm run storage:check`

MVP limitations:

- Files live inside one owner Google Drive account, so this is not yet ideal for multi-admin operational workflows.
- Uploads use multipart for smaller files and switch to Google resumable upload mode for larger files, but there is still no background retry queue in this MVP.
- Files remain private and are streamed through the app backend, so this design prioritizes safety over CDN-style delivery speed.
- There is no thumbnail pipeline yet, so image previews use the original private media route.

## Demo mode

If Supabase or Neon env vars are missing, the app still runs.

Modes:

- `live`: Supabase Auth + Neon both configured
- `mock`: Neon missing or auth missing, using mock repository boundary
- `demo`: fully local demo-like state

Visible demo banner:

- The protected app shell shows a banner when running outside live mode.

Included demo personas:

1. Sedentary office worker with obesity, knee pain, and no gym access
2. Overweight desk worker with beginner gym goal
3. Highly sedentary creator focused on mobility and energy

## What is complete

- Hybrid backend architecture: Supabase Auth + Neon + Drizzle
- Session-aware protected route groups
- Idempotent Neon user sync
- Neon schema + generated migration
- Seed script for foods and exercises
- Demo/mock repository boundary
- Multi-step onboarding persisted through the repository layer
- Generated 12-week adaptive program materialized into workout tables
- Meal logging and hydration logging through secure route handlers
- Workout logging, sedentary breaks, and daily check-ins through secure route handlers
- Progress entries and stored weekly review summaries
- Dashboard, nutrition, workout, progress, profile, and weekly review UI
- Demo banner and demo personas
- PWA shell, manifest, and responsive mobile-first layout
- Private file storage abstraction with Google Drive + mock fallback
- Admin storage settings page and server-only OAuth flow
- Private upload, stream, and soft-delete APIs for media assets

## What is placeholder

- Real forgot-password email flow UI
- Push delivery infrastructure
- Rich server-driven food search sourced directly from Neon tables
- Capacitor packaging
- Derived thumbnails / image transformations
- Export file generation and coach attachment workflows
- Automatic avatar propagation across all app surfaces

## Environment setup

Copy the example file:

```bash
cp .env.example .env.local
```

Required variables:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
DATABASE_URL_DIRECT=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_OAUTH_REDIRECT_URI=
GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY=
GOOGLE_DRIVE_ALLOWED_ADMIN_EMAIL=
GOOGLE_DRIVE_APP_ROOT_NAME=DeskFit Coach Storage
GOOGLE_DRIVE_MAX_UPLOAD_MB=10
NEXT_PUBLIC_APP_NAME=DeskFit Coach
NEXT_PUBLIC_ENABLE_DEMO=true
```

Notes:

- `DATABASE_URL` is the Neon runtime connection for app queries.
- `DATABASE_URL_DIRECT` is the direct connection used by migrations/admin tooling.
- `SUPABASE_SERVICE_ROLE_KEY` is reserved for future admin/server workflows and is not required by the current MVP runtime path.
- `GOOGLE_OAUTH_REDIRECT_URI` should point to `/api/integrations/google-drive/callback`.
- `GOOGLE_DRIVE_ALLOWED_ADMIN_EMAIL` controls which signed-in user may connect or disconnect the owner Drive.
- `GOOGLE_DRIVE_TOKEN_ENCRYPTION_KEY` must resolve to 32 bytes and is required for live Google storage mode.
- If any Google storage env vars are missing, the app automatically falls back to the mock storage provider and the rest of the app still works.

## Local development

```bash
npm install
npm run dev
```

## Drizzle commands

Generate migration:

```bash
npm run db:generate
```

Apply migrations:

```bash
npm run db:migrate
```

Seed foods and exercises:

```bash
npm run db:seed
```

Check storage health:

```bash
npm run storage:check
```

Generated migration:

- [`0000_great_molecule_man.sql`](/Users/mrwk/Documents/DeskFit Coach/db/migrations/0000_great_molecule_man.sql)
- [`0001_chunky_phantom_reporter.sql`](/Users/mrwk/Documents/DeskFit Coach/db/migrations/0001_chunky_phantom_reporter.sql)
- [`0002_dapper_blazing_skull.sql`](/Users/mrwk/Documents/DeskFit Coach/db/migrations/0002_dapper_blazing_skull.sql)

## Security model

MVP security:

- Neon is accessed on the server only
- The browser never receives Neon credentials
- The browser never receives Google OAuth tokens
- Route handlers identify the active user from Supabase SSR cookies or demo session cookies
- Every Neon query is scoped by `app_users.id`
- Client-provided user IDs are never trusted

Future-ready note on Neon RLS:

- This MVP intentionally keeps Neon access server-only for simplicity
- A future version can add Neon RLS policies and a stricter per-request DB auth model
- Neon Data API is not required for the current architecture

Future-ready note on storage:

- This MVP intentionally uses owner-connected Google Drive because it fits a personal Drive setup better than a service account.
- A future Google Workspace / Shared Drive deployment could switch to service-account-backed automation if the org controls the Drive environment.
- The storage provider abstraction keeps open a migration path to object storage such as Cloudflare R2, S3, or Supabase Storage without breaking feature-level upload UI.

## File structure

```text
app/
components/
data/
db/
features/
hooks/
lib/
public/
scripts/
types/
```

## Roadmap

- Add Supabase password reset and email verification polish
- Add push notifications and background reminder delivery
- Add richer food search backed directly by Neon reference data
- Add Capacitor packaging flow for APK wrapping
- Add exported reports and coach attachment flows on top of the existing storage provider
# deskfit
