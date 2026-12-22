# DigyNotes — Error Log & Solutions

> **Claude Protocol**: Before debugging any error, search this file by symptom or error code.
> When a new error is solved, append it here immediately using the template below.
> Never investigate a known error from scratch — apply the documented fix directly.

---

## Template for New Errors

```
## ERR-XXX: Short descriptive title
**First seen**: YYYY-MM-DD
**Symptom**: Exact error message or unexpected behavior description
**Root cause**: Why this happens
**Fix**: Step-by-step solution
**Prevention**: How to avoid in the future
**Files**: Relevant file paths
```

---

## ERR-001: `prisma.follow` (or any new model) undefined at runtime

**First seen**: 2024-12
**Symptom**: `TypeError: Cannot read properties of undefined (reading 'findMany')` or `prisma.follow is not a function`
**Root cause**: After `prisma db push` + `prisma generate`, the Next.js dev server still uses the old Prisma client bundle in memory. New models don't exist until the server process restarts.
**Fix**:

```bash
npx prisma db push --accept-data-loss
npx prisma generate
# Then restart the dev server: Ctrl+C → npm run dev
```

**Prevention**: Always restart dev server after any schema change. No exceptions.
**Files**: `prisma/schema.prisma`, `src/lib/prisma.ts`

---

## ERR-002: `_count.select` fails with new relation fields

**First seen**: 2024-12
**Symptom**: Prisma query with `_count: { select: { followers: true } }` returns error or wrong results after adding a new relation
**Root cause**: Same as ERR-001 — stale Prisma client in memory doesn't know about new relations in `_count`
**Fix**: Restart dev server first. As a workaround before restart, use separate count query:

```typescript
// Instead of _count.select:
const count = await prisma.follow.count({ where: { followingId: userId } });
```

**Prevention**: Restart after schema changes. Prefer `prisma.model.count()` for new relations in development.
**Files**: Any API route using `_count.select` with new relation fields

---

## ERR-003: react-quill SSR crash / `document is not defined`

**First seen**: 2024-11
**Symptom**: `ReferenceError: document is not defined` on any page using react-quill
**Root cause**: react-quill accesses `document` on import — fails in Next.js server-side rendering
**Fix**: Always load the editor with dynamic import (since 2026-10-26 the package is `react-quill-new`, the maintained Quill 2 fork; `react-quill` calls `findDOMNode`, which React 19 removed):

```typescript
const ReactQuill = dynamic(() => import('react-quill-new'), { ssr: false });
import 'react-quill-new/dist/quill.snow.css';
```

**Prevention**: Never import react-quill directly at the top of a file. Always use `dynamic`.
**Files**: `src/app/new-post/page.tsx`, `src/app/posts/[id]/edit/page.tsx`

---

## ERR-004: MediaSearch dropdown re-opens after item selection

**First seen**: 2024-12
**Symptom**: User selects a search result, but the dropdown immediately reappears showing previous results
**Root cause**: Selecting an item updates state (e.g. sets a field value), which triggers a re-render, which re-evaluates the search query and reopens the dropdown
**Fix**: Use a ref flag to skip the next search after selection:

```typescript
const skipNextSearchRef = useRef(false);

// In onSelect handler:
skipNextSearchRef.current = true;
setResults([]);

// In search useEffect:
if (skipNextSearchRef.current) {
  skipNextSearchRef.current = false;
  return;
}
```

**Prevention**: Always implement this pattern in any search-with-autocomplete component.
**Files**: `src/components/MediaSearch.tsx`

---

## ERR-005: 404 on `/api/users/[username]/followers` or `/following`

**First seen**: 2024-12
**Symptom**: API returns 404 for follower/following sub-routes under a username
**Root cause**: Confusion about Next.js nested dynamic routes. The `[username]` folder under `src/app/api/users/` must contain both the main route AND sub-route folders.
**Fix**: File structure must be:

```
src/app/api/users/
  [username]/
    route.ts           ← handles GET /api/users/[username]
    followers/
      route.ts         ← handles GET /api/users/[username]/followers
    following/
      route.ts         ← handles GET /api/users/[username]/following
```

**Prevention**: When adding sub-routes under a dynamic segment, always create nested folders inside the dynamic segment folder.
**Files**: `src/app/api/users/[username]/`

---

## ERR-006: External images not displaying (next/image broken)

**First seen**: 2024-12
**Symptom**: Images from external URLs (TMDB, RAWG, etc.) don't load; error about unconfigured hostname
**Root cause**: Next.js `Image` component restricts external domains by default
**Fix**: Add `unoptimized` prop to bypass optimization for external images:

```tsx
<Image src={externalUrl} unoptimized alt="..." width={...} height={...} />
```

Or add the domain to `next.config.js` images config.
**Prevention**: Always use `unoptimized` for external image URLs, or configure domains upfront.
**Files**: Any component rendering external images

---

## ERR-007: Hydration error / `"use client"` missing

**First seen**: 2024-11
**Symptom**: `Error: Hydration failed because the initial UI does not match what was rendered on the server`; or hooks (useState, useEffect) throwing errors
**Root cause**: Client-only hooks/features used in a Server Component (missing `"use client"` directive)
**Fix**: Add `"use client"` as the very first line of the file (before any imports):

```typescript
"use client";

import React, { useState } from 'react';
// ...
```

**Prevention**: Any file using React hooks, browser APIs, or event handlers needs `"use client"`.
**Files**: Any client component

---

## ERR-008: Category page shows wrong posts / category not found

**First seen**: 2024-11
**Symptom**: `/category/[id]` shows no posts or wrong category despite category existing
**Root cause**: The `[id]` route parameter holds the category **name** (not the DB `id` field). API filter uses name, not id.
**Fix**: Use category name as the URL param and filter:

```typescript
// In page: params.id === category name (e.g. "Filmler")
// API call: GET /api/posts?category=Filmler
// In API: WHERE category.name = categoryName
```

**Prevention**: Remember: `/category/[id]` — the param is the name. Don't query by DB numeric/UUID id.
**Files**: `src/app/category/[id]/page.tsx`, `src/app/category/[id]/CategoryPageClient.tsx`, `src/app/api/posts/route.ts`

---

## ERR-009: Prisma v7 — `new PrismaClient()` fails / adapter error

**First seen**: 2024-11
**Symptom**: `Error: PrismaClient is unable to run in this environment` or DB connection fails
**Root cause**: Prisma v7 requires an explicit driver adapter. Plain `new PrismaClient()` doesn't work.
**Fix**: Always use the PrismaPg adapter pattern from `src/lib/prisma.ts`:

```typescript
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
```

**Prevention**: Never instantiate PrismaClient directly. Always import `prisma` from `src/lib/prisma.ts`.
**Files**: `src/lib/prisma.ts`

---

## ERR-010: Tags not saving / disappearing after post save

**First seen**: 2024-12
**Symptom**: Tags appear in the UI but are not persisted; or tags are lost after editing a post
**Root cause**: Tags use a many-to-many join table (`PostTag`). Must upsert the `Tag` record first, then create the `PostTag` join record. Simply setting tag names doesn't work.
**Fix**: In the API handler:

```typescript
// For each tag name:
const tag = await prisma.tag.upsert({
  where: { name: tagName.toLowerCase() },
  update: {},
  create: { name: tagName.toLowerCase() },
});
await prisma.postTag.create({
  data: { postId, tagId: tag.id },
});
```

When updating a post, first delete existing PostTag records, then recreate:

```typescript
await prisma.postTag.deleteMany({ where: { postId } });
// then re-create tags as above
```

**Prevention**: Always handle the full Tag + PostTag upsert flow. Tags are global — use `upsert` not `create`.
**Files**: `src/app/api/posts/route.ts`, `src/app/api/posts/[id]/route.ts`

---

## ERR-011: `prisma.config.ts` — datasource `url` field in schema.prisma

**First seen**: 2024-11
**Symptom**: Prisma CLI errors about missing `url` or schema validation failure
**Root cause**: Prisma v7 moved DB URL config out of `schema.prisma` into `prisma.config.ts`
**Fix**: Ensure `schema.prisma` datasource block has NO `url` field:

```prisma
datasource db {
  provider = "postgresql"
  // NO url field here
}
```

And `prisma.config.ts` exists with:

```typescript
import { defineConfig } from 'prisma/config';
import 'dotenv/config';

export default defineConfig({
  datasource: {
    url: process.env.DATABASE_URL!,
  },
});
```

**Prevention**: Never add `url` to `schema.prisma` datasource in this project.
**Files**: `prisma/schema.prisma`, `prisma.config.ts`

---

## ERR-012: Session `user.id` missing / undefined in API routes

**First seen**: 2024-11
**Symptom**: `session.user.id` is `undefined` in API route handlers
**Root cause**: NextAuth default session type doesn't include `id`. It's augmented in `next-auth.d.ts` but must be cast explicitly in some contexts.
**Fix**: Cast user object when accessing `id`:

```typescript
const session = await getServerSession(authOptions);
if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
const userId = (session.user as { id: string }).id;
```

**Prevention**: Always cast when accessing `session.user.id` in API routes.
**Files**: `src/types/next-auth.d.ts`, all protected API routes

---

## ERR-013: BMAD installer creates literal `{output_folder}` directory

**First seen**: 2026-03-01
**Symptom**: After running `npx bmad-method install`, empty folders are created under a literal `{output_folder}/` path and BMAD config points planning/implementation artifacts to unresolved placeholder paths.
**Root cause**: BMAD v6 installer generated `planning_artifacts` and `implementation_artifacts` paths from `{output_folder}` without assigning a concrete default output folder.
**Fix**:
1. Set `_bmad/bmm/config.yaml` paths explicitly:

```yaml
planning_artifacts: "{project-root}/planning-artifacts"
implementation_artifacts: "{project-root}/implementation-artifacts"
```

2. Add `output_folder: planning-artifacts` to `_bmad/_memory/config.yaml`
3. Create real `planning-artifacts/` and `implementation-artifacts/` directories in the repo root
4. Remove the empty literal `{output_folder}` directory if it was created

**Prevention**: After every BMAD installation, verify `_bmad/bmm/config.yaml` and `_bmad/_memory/config.yaml` before using the workflows.
**Files**: `_bmad/bmm/config.yaml`, `_bmad/_memory/config.yaml`

---

## TypeScript Errors

### ERR-TS-001: `Property 'X' does not exist on type 'Session'`
**Symptom**: TypeScript error accessing `session.user.id` or other custom session fields
**Root cause**: NextAuth default Session type doesn't include custom fields
**Fix**: The augmentation exists in `src/types/next-auth.d.ts`. If still getting error, cast:
```typescript
const userId = (session.user as { id: string }).id;
```
Or add missing field to `src/types/next-auth.d.ts`:
```typescript
declare module "next-auth" {
  interface Session {
    user: { id: string; name?: string | null; email?: string | null; image?: string | null; };
  }
}
```
**Files**: `src/types/next-auth.d.ts`

---

### ERR-TS-002: `Type '{ params: { id: string } }' is not assignable`
**Symptom**: TypeScript error on dynamic route handler second parameter
**Root cause**: App Router route handler params typing. Since Next 16 (2026-10-26) `params` is a Promise; the build's route validator (`.next/types/validator.ts`) rejects the old synchronous shape.
**Fix**: Type the second parameter explicitly and await it:
```typescript
export async function GET(
  req: Request,
  { params: paramsPromise }: { params: Promise<{ id: string }> }
) {
  const params = await paramsPromise;
  ...
}
```
**Files**: Any `src/app/api/**/[param]/route.ts`

---

### ERR-TS-003: `Cannot find module '@/...' or its corresponding type declarations`
**Symptom**: TypeScript can't resolve `@/` path aliases
**Root cause**: `tsconfig.json` path not configured, or file doesn't exist yet
**Fix**: Check `tsconfig.json` has:
```json
{
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```
**Files**: `tsconfig.json`

---

### ERR-TS-004: Prisma model type not found after schema change
**Symptom**: `Property 'newModel' does not exist on type 'PrismaClient'`
**Root cause**: `npx prisma generate` not run after schema change, or types not refreshed
**Fix**: Run `npx prisma generate` then restart TypeScript server in IDE (Cmd+Shift+P → "Restart TS Server")
**Files**: `prisma/schema.prisma`

---

## Next.js Build Errors

### ERR-BUILD-001: `Error: Page "/path" is missing "generateStaticParams"`
**Symptom**: Build fails on dynamic routes
**Root cause**: Dynamic segments in `generateStaticParams` required for static export
**Fix**: This project uses server-side rendering, not static export. Ensure `output: 'export'` is NOT in `next.config.js`. If the error persists, add `export const dynamic = 'force-dynamic'` to the page file.

---

### ERR-BUILD-002: `Module not found: Can't resolve 'react-quill'`
**Symptom**: Build fails when react-quill is imported
**Root cause**: react-quill imports browser APIs at module level
**Fix**: Always use dynamic import (see ERR-003). Never import the editor (`react-quill-new`) statically.

---

### ERR-BUILD-003: `useSearchParams() should be wrapped in a Suspense boundary`
**Symptom**: Build/runtime error on pages using `useSearchParams`
**Root cause**: Next.js 14 requires Suspense wrapping for `useSearchParams`
**Fix**: Wrap the component using `useSearchParams` in a `<Suspense>` boundary:
```tsx
import { Suspense } from 'react';
// In parent:
<Suspense fallback={<div>Yükleniyor...</div>}>
  <ComponentUsingSearchParams />
</Suspense>
```

---

### ERR-BUILD-004: `Image with src "..." has either width or height modified`
**Symptom**: Next.js Image warning/error about dimensions
**Root cause**: CSS transforms or parent constraints conflict with `next/image` layout
**Fix**: Use `fill` prop with a positioned parent, or provide exact `width` and `height`:
```tsx
// Option A: exact dimensions
<Image src={url} width={400} height={300} unoptimized alt="..." />
// Option B: fill parent
<div className="relative w-full h-48">
  <Image src={url} fill className="object-cover" unoptimized alt="..." />
</div>
```

---

## Runtime / Browser Errors

### ERR-RT-001: `localStorage is not defined` / `window is not defined`
**Symptom**: SSR crash when accessing browser globals
**Root cause**: Code runs on server during SSR where `window`/`localStorage` don't exist
**Fix**: Guard with environment check or move to `useEffect`:
```typescript
// Option A: guard
if (typeof window !== 'undefined') { localStorage.setItem(...) }
// Option B: useEffect (runs client-only)
useEffect(() => { localStorage.setItem(...) }, []);
```

---

### ERR-RT-002: `fetch` to `/api/...` returns HTML (login page) instead of JSON
**Symptom**: API call returns 200 but body is HTML, `JSON.parse` fails
**Root cause**: The route is protected by middleware but the client isn't authenticated, so middleware redirects to login
**Fix**:
1. Check if the route should be protected in `src/proxy.ts`
2. If it should be public, remove from the matcher
3. If it should be protected, ensure the client has a valid session before calling

---

### ERR-RT-003: Infinite re-render loop in useEffect
**Symptom**: Component keeps re-rendering, React warning about max update depth
**Root cause**: Effect dependency array includes an object/array that's recreated each render, or state setter called unconditionally
**Fix**:
- Memoize objects in deps: `useMemo(() => ({ key: val }), [val])`
- Use primitive values in deps instead of objects
- Add conditional check before `setState` in effects

---

## Prisma / Database Errors

### ERR-DB-001: `Connection refused` / `ECONNREFUSED 127.0.0.1:5432`
**Symptom**: API returns 500, logs show DB connection error
**Root cause**: PostgreSQL service not running
**Fix**:
```bash
brew services start postgresql@16
# Verify:
brew services status postgresql@16
```

---

### ERR-DB-002: `Unique constraint failed on the fields: ('name')`
**Symptom**: 500 error when creating a tag or username that already exists
**Root cause**: Trying to `create` instead of `upsert` for unique-constrained fields
**Fix**: Use `upsert` for tags and usernames:
```typescript
await prisma.tag.upsert({
  where: { name: tagName },
  update: {},
  create: { name: tagName },
});
```

---

### ERR-DB-003: `Record to delete does not exist`
**Symptom**: Prisma throws on `delete` when record may not exist
**Root cause**: `prisma.model.delete()` throws if record not found (unlike SQL DELETE)
**Fix**: Use `deleteMany` instead (silent if not found):
```typescript
// Instead of:
await prisma.follow.delete({ where: { ... } });
// Use:
await prisma.follow.deleteMany({ where: { ... } });
```

---

### ERR-DB-004: `prisma migrate deploy` fails because older brownfield tables already exist
**First seen**: 2026-03-11
**Symptom**:
- `npx prisma migrate deploy` fails on an older migration such as `20260227113000_add_bookmarks`
- Database error looks like `ERROR: relation "bookmarks" already exists`
- `npx prisma migrate status` may also return a generic `Schema engine error` while history is inconsistent
**Root cause**:
- The database schema was advanced outside the tracked migration chain in the brownfield phase
- `_prisma_migrations` no longer matched the real schema state
- The original migration set was missing an early baseline step for core brownfield tables such as `users`, `follows`, `comments`, `tags`, `post_likes`, `activity_logs`, and `site_settings`
**Fix**:
1. Add a baseline sync migration before later feature migrations:
   `prisma/migrations/20260220000000_brownfield_baseline_sync/migration.sql`
2. Mark already-existing historical migrations as applied with `prisma migrate resolve --applied ...`
3. Re-run `npx prisma migrate deploy`
4. If `migrate status` stays unreliable, validate the chain by replaying all migration files into a temporary database with `psql`
**Prevention**:
- Do not use `db push` or manual schema edits on top of a migration-managed environment without creating a matching migration
- If the project starts as brownfield, create a baseline sync migration as soon as the migration chain is formalized
- Keep `_prisma_migrations` aligned with the real database before adding new migrations
**Files**:
- `prisma/migrations/20260220000000_brownfield_baseline_sync/migration.sql`
- `prisma/migrations/20260311120000_enforce_category_uniqueness/migration.sql`
- `prisma/schema.prisma`

---

## ERR-DB-005: Neon (production) DB schema out of sync — `ColumnNotFound`

**First seen**: 2026-03-28
**Symptom**: `PrismaClientKnownRequestError: The column (not available) does not exist in the current database` — API'ler 500 döner, posts/bookmarks gibi sayfalar yüklenmez.
**Root cause**: Schema değişiklikleri (yeni kolonlar, indexler) sadece local DB'ye `prisma db push` ile uygulanmış ama Neon production DB'ye hiç push edilmemiş. Local'de çalışan kod production'da olmayan kolonları sorguluyor.
**Fix**:
1. Eksik kolonları tespit et — local vs Neon tablo şemalarını karşılaştır:
```bash
# Local
PGPASSWORD=digynotes_secret psql -h localhost -U digynotes -d digynotes -c "\d posts"
# Neon
psql "<NEON_CONNECTION_STRING>" -c "\d posts"
```
2. Eksik kolonları Neon'a ekle:
```sql
ALTER TABLE posts ADD COLUMN IF NOT EXISTS "isDraft" BOOLEAN NOT NULL DEFAULT false;
-- ... diğer eksik kolonlar
```
3. Dev server'ı restart et.

**Prevention**:
- Schema değişikliği yaptıktan sonra **hem local hem Neon'a** uygulandığından emin ol
- `prisma db push` sadece `DATABASE_URL`'in gösterdiği DB'ye push yapar — her iki DB'ye de push et
- Yeni kolon/tablo eklerken checklist: `local push ✓ → neon push ✓ → generate ✓ → restart ✓`
- Migration kullanıyorsan: `prisma migrate deploy` ile production'a da uygula

**Files**: `prisma/schema.prisma`, `.env` (DATABASE_URL)

---

## ERR-ENV-001: NEXTAUTH_URL / NEXTAUTH_SECRET eksik — login çalışmaz

**First seen**: 2026-03-28
**Symptom**: Login formu submit edildiğinde sessiz hata, `[next-auth][warn][NEXTAUTH_URL]` ve `[next-auth][warn][NO_SECRET]` uyarıları server loglarında görünür.
**Root cause**: `.env` dosyasında `NEXTAUTH_URL` ve `NEXTAUTH_SECRET` tanımlı değil. NextAuth JWT imzalayamaz ve callback URL'ini bulamaz.
**Fix**:
`.env` dosyasına ekle:
```
NEXTAUTH_URL=http://localhost:4300
NEXTAUTH_SECRET=<openssl rand -base64 32 ile üret>
```
**Prevention**: Yeni bir ortam kurulurken `.env.example` dosyasını kontrol et, tüm gerekli env var'ları ekle.
**Files**: `.env`, `src/lib/auth.ts`

---

## ERR-UI-001: framer-motion `Target ref is defined but not hydrated`

**First seen**: 2026-10-09
**Symptom**: Landing page crashes into the ErrorBoundary ("Bir şeyler ters gitti"); console shows `Target ref is defined but not hydrated` (motion.dev/troubleshooting/use-scroll-ref).
**Root cause**: `useScroll({ target: ref })` was called while the component rendered an alternative branch (mobile layout) that did not attach `ref` to any element.
**Fix**: Attach the same `ref` to the root element in every render branch (see `src/components/landing/Archives.tsx`).
**Prevention**: Whenever a component returns early / renders different markup per breakpoint, make sure the `useScroll` target ref is attached in all branches.
**Files**: `src/components/landing/Archives.tsx`

---

## ERR-ENV-002: Shell `DATABASE_URL` overrides `.env` in cloud sessions

**First seen**: 2026-10-09
**Symptom**: `prisma db push` tries to reach the Neon production host even though `.env` points to localhost.
**Root cause**: `dotenv` never overrides variables that already exist in the process environment; the cloud container exports a production `DATABASE_URL`.
**Fix**: Prefix local commands explicitly: `DATABASE_URL=postgresql://digynotes:digynotes_secret@localhost:5432/digynotes npx prisma db push` (same for `next dev`).
**Prevention**: Never run schema/seed commands without checking which host `DATABASE_URL` resolves to.
**Files**: `prisma.config.ts`

---

## ERR-UI-002: `AnimatedCounter` stays at 0 near the screen edge

**First seen**: 2026-10-09
**Symptom**: On mobile the first stat in WelcomeHeader shows "0" forever while the others animate.
**Root cause**: `useInView(ref, { margin: "-40px" })` shrinks the root on all four sides; an element 12px from the left edge is never considered in view.
**Fix**: Only shrink the bottom edge: `margin: "0px 0px -40px 0px"` (`src/components/ui/AnimatedCounter.tsx`).
**Prevention**: Never use a uniform negative `margin` with `useInView`/`whileInView` for elements that can sit near a horizontal edge.
**Files**: `src/components/ui/AnimatedCounter.tsx`

---

## ERR-UI-003: One-time intro overlay stuck in dev (React StrictMode)

**First seen**: 2026-10-09
**Symptom**: Landing intro curtain freezes on "00" and covers the page in `next dev`.
**Root cause**: The effect wrote the "seen" flag to sessionStorage before animating; StrictMode runs effect → cleanup → effect, so the second run saw the flag and returned early while `show` was already true.
**Fix**: Write the flag only when the animation finishes, and add a 3s safety timeout that always hides the overlay (`src/components/landing/Hero.tsx` → `IntroCurtain`).
**Prevention**: For "show once" UI, persist the flag at completion, never at start; always add a fail-safe hide. Keep the timeline clock at module level (`startedAt` outside the component) so StrictMode double effects and remounts resume instead of restarting or freezing (same fix used by `WelcomeReveal` in `src/components/intro/Welcome.tsx`, which consumes a sessionStorage handoff).
**Files**: `src/components/landing/Hero.tsx`

---

## ERR-UI-004: Route-transition wrapper breaks `position: fixed` children

**First seen**: 2026-10-09
**Symptom**: (avoided) Fixed bottom bars/modals inside pages would position relative to the page wrapper.
**Root cause**: `transform` or `filter` on an ancestor creates a containing block for fixed descendants.
**Fix**: The AppShell page transition animates `opacity` only.
**Prevention**: Never animate transform/filter on wrappers that contain fixed UI.
**Files**: `src/components/AppShell.tsx`

---

## ERR-UI-005: CSS variables inside next/og images or web manifest

**First seen**: 2026-10-09
**Symptom**: OG images render without accent colours; PWA theme colour ignored.
**Root cause**: A colour codemod replaced hex values with `var(--…)` in files that are not rendered by a browser (Satori `ImageResponse`, `manifest.ts`, `viewport.themeColor`). These contexts need literal colours.
**Fix**: Use literal hex/rgba there (`src/lib/og-fonts.ts` exports `OG` brand colours).
**Prevention**: Exclude `opengraph-image.tsx`, `manifest.ts` and metadata/viewport exports from colour codemods.
**Files**: `src/app/opengraph-image.tsx`, `src/app/posts/[id]/opengraph-image.tsx`, `src/app/manifest.ts`, `src/app/layout.tsx`

---

## ERR-UI-006: Inline styles from framer-motion leak between conditional render branches

**First seen**: 2026-10-09
**Symptom**: Intro curtain's top half is transparent during the split, so the page shows through.
**Root cause**: The component returned a different tree per phase but with the same root element type; React reused the root and its first child, and the previous `motion.div`'s animated inline `background` stuck to the new child, overriding its `bg-*` class.
**Fix**: Give each branch's root a distinct `key` (`key="stage"` / `key="split"`) so React remounts instead of reusing.
**Prevention**: When a component switches between visually different layouts built from `motion.*` elements, key the roots.
**Files**: `src/components/intro/IntroFilm.tsx`

---

## ERR-UI-007: With reduced motion every page is covered in heavy noise

**First seen**: 2026-10-14
**Symptom**: With `prefers-reduced-motion: reduce` (OS setting, or Playwright `reducedMotion: "reduce"`) the whole app looks like TV static; text is hard to read. Without the setting the grain is barely visible.
**Root cause**: The reduced-motion block in `globals.css` resets a list of animated classes with `opacity: 1 !important` so hidden entrances become visible. `.dn-grain` (the fixed film-grain layer, normally `opacity: 0.06`) was in that list, so it rendered at full strength.
**Fix**: Keep `.dn-grain` out of the opacity reset; it only gets `animation: none` under reduced motion.
**Prevention**: The reduced-motion reset is for elements that start hidden. Decorative layers with their own low opacity (grain, glows, scrims) never go in an `opacity: 1` list. Check reduced-motion screenshots, not only motion ones.
**Files**: `src/app/globals.css`, `src/components/GradientMesh.tsx`

---

## ERR-PERF-001: Scrolling feels janky (20–30 fps) across the app

**First seen**: 2026-10-09
**Symptom**: Pages "kasıyor" while scrolling, worst in light theme; the landing burns CPU even when idle.
**Root cause** (measured with CDP traces at 4× CPU throttle):
1. `.dn-grain` was an SVG `feTurbulence` filter on a 200%-viewport fixed layer, animated forever (plus `mix-blend-mode` + `filter: invert` in light theme) → full-screen repaint every frame.
2. Large `backdrop-blur-2xl` on the sticky header / tab bar and `backdrop-blur` on chips repeated in every card.
3. Landing: hero reels animated `width` (layout) and `clip-path` from JS and kept ticking off-screen; the marquee moved via a JS `useAnimationFrame` loop (~300 style writes/s at idle).
**Fix**: Static pre-rendered grain tile (`public/grain-*.webp`), viewport-sized, `contain: strict`; header/tab blur → `backdrop-blur-md`, no blur on list chips; reel bar = CSS `scaleX` keyframe, reel wipe = two counter-moving transforms, reels pause when off-screen (`useInView`); marquee = CSS `translate3d` keyframe (scroll skew kept).
**Result**: /notes 20–30 → 46–51 fps, post page 49 → 59 fps; landing idle style writes ~400/s → ~0.
**Prevention**: Never animate `width`/`height`/`clip-path`/`filter` per frame or SVG filters on large layers; prefer CSS keyframes on `transform`/`opacity`; pause decorative loops off-screen; no `backdrop-blur` on elements repeated in lists. Re-measure with `Emulation.setCPUThrottlingRate` before/after.
**Files**: `src/app/globals.css`, `src/components/GradientMesh.tsx`, `src/components/landing/{Hero,Marquee}.tsx`, `src/components/AppShell.tsx`, `src/components/appshell/MobileTabBar.tsx`

---

## ERR-OG-001: Shared note links show no / a broken preview on WhatsApp

**First seen**: 2026-10-10
**Symptom**: Pasting a note link into WhatsApp gave no image (or a cropped poster); `og:url` was `http://localhost:3000/...`.
**Root cause**:
1. `getSiteUrl()` fell back to localhost on Vercel (no `NEXT_PUBLIC_SITE_URL`), so absolute URLs pointed at localhost.
2. `og:image` was the raw TMDB poster (500×750) declared as 1200×630.
3. The generated card was a ~535 KB PNG that took ~6 s (fonts fetched from Google on every render). WhatsApp drops large/slow images.
**Fix**: `getSiteUrl()` falls back to `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` and ignores localhost values on Vercel. `og:image` is always our card, `/posts/<id>/opengraph-image?v=<updatedAt>`, re-encoded to JPEG in pure JS (pngjs + jpeg-js), fonts read from `assets/og-fonts/`, and the CDN caches it.
**Speed** (measured with the card's `Server-Timing` header): Satori/resvg rendering is the cost, not DB or covers. A blurred `boxShadow` cost ~500 ms and a 980 px radial glow ~250 ms per card, so the cards use an unblurred offset layer and a small glow. Cards are also pre-warmed: the share sheet's preview `<img>` and the owner opening their note request the exact og:image URL, so WhatsApp gets a CDN hit. Server-side fire-and-forget warming from `generateMetadata` did not help on Vercel and was removed (2026-10). Cover fetches (`loadCover`, `src/lib/og-image.ts`) allow only ports 80/443, resolve DNS on every redirect hop, stop at 3 MB and pass `cache: "no-store"`: since Next 14.2, force-dynamic routes still put GET fetches in the Data Cache and read the whole body before `fetch()` resolves, which defeats any byte cap.
**Prevention**: Check share tags with `curl -A "WhatsApp/2.23.20.0" <url> | grep og:`; the image must be absolute, real size, JPEG/PNG, and under ~300 KB. Fonts must be in `outputFileTracingIncludes` (next.config.js). Do NOT use sharp for the cards: it built locally but the Vercel deployment with it failed (2026-10-10).
**Files**: `src/lib/{metadata,og-fonts,og-image}.ts`, `src/lib/og-parts.tsx`, `src/app/**/opengraph-image.tsx`, `src/app/posts/[id]/page.tsx`, `next.config.js`

---

## ERR-DATA-011: Same tag stored twice ("i̇stanbul" vs "istanbul")

**First seen**: 2026-10-10
**Symptom**: A tag typed with "İ" could be saved as "i̇…" (i + U+0307) and never match the editor's version; tags saved through the API kept spaces the editor turns into hyphens.
**Root cause**: `TagInput` normalised with `toLocaleLowerCase("tr-TR")` + hyphens, the API routes with plain `toLowerCase().trim()`.
**Fix**: One helper, `normalizeTagName` (`src/lib/text.ts`), used by `TagInput`, the post create/update APIs, tag search and every tag filter; covered by `tests/text.test.mjs`.
**Prevention**: Never lower-case a tag inline — call `normalizeTagName`.
**Files**: `src/lib/text.ts`, `src/components/TagInput.tsx`, `src/app/api/posts/**`, `src/app/api/tags/route.ts`, `src/app/api/public/posts/route.ts`, `src/app/notes/*`

---

## ERR-SEO-001: Public notes show "İçerik bulunamadı" when signed out; crawlers get empty pages

**First seen**: 2026-10-10
**Symptom**: Opening a public note signed out showed "İçerik bulunamadı" (`curl /api/posts/<id>` → 307 to `/login`). Search engines got no note text; `/discover` and `/profile/[username]` served only a full-screen loader in their HTML.
**Root cause**:
1. `/api/posts/:path*` is in the middleware matcher, so the browser fetch of the note (and its likes/comments) was redirected to the login page for anonymous visitors.
2. The note, profile, tag and discover pages fetched everything in the browser.
3. `SessionProvider` had no initial session, so `useSession()` was `"loading"` during server rendering and `ConditionalAppShell` rendered `FullScreenLoader` instead of the page for `/discover` and `/profile`.
**Fix**: Middleware `authorized` callback lets anonymous GET through to `/api/posts/[id]`, `…/likes`, `…/comments`, `/api/posts/related` (handlers check `getPostReadAccess`). Pages read their data on the server with the same loaders as the APIs (`post-detail.ts`, `profile-data.ts`, `public-posts.ts`, `public-users.ts`) and pass it as initial state. The root layout passes `getServerSession()` to `SessionProvider`.
**Prevention**: Check a public page signed out with `curl <url> | grep <some note text>`. Never gate a public page's data behind a matcher entry; render public content on the server.
**Files**: `src/proxy.ts`, `src/app/layout.tsx`, `src/components/SessionProviderWrapper.tsx`, `src/app/{posts/[id],profile/[username],tag/[name],discover}/page.tsx`, `src/lib/{post-detail,profile-data,public-posts,public-users}.ts`

---

## ERR-DATA-012: Drafts and trashed notes readable by link, listed in "related" and the sitemap

**First seen**: 2026-10-10
**Symptom**: Anyone with the link could read another user's draft or trashed note via `/api/posts/[id]` (the share sheet says they can't); drafts/trashed notes appeared in related notes and in `sitemap.xml`.
**Root cause**: `canReadPost` only checked the author's `isPublic`; `/api/posts/related` and `sitemap.ts` did not filter `isDraft`/`isDeleted`.
**Fix**: `canReadPost` now allows drafts and deleted notes only to their owner and admins (`getPostReadAccess` selects both flags); related and sitemap queries filter them out.
**Prevention**: Any query that lists or exposes notes to other people filters `isDraft: false, isDeleted: false` (or uses `publicPostsWhere`).
**Files**: `src/lib/post-access.ts`, `src/app/api/posts/related/route.ts`, `src/app/sitemap.ts`

---

## ERR-BUILD-005: `TypeError: w is not a function` collecting `/sitemap/[__metadata_id__]`

**First seen**: 2026-10-10
**Symptom**: `next build` fails with `Failed to collect page data for /sitemap/[__metadata_id__]`.
**Root cause**: Next 14.0 decides a `sitemap.ts` is a multi-sitemap by searching its source text for the name of the multi-sitemap export — a comment mentioning it is enough. It then calls that (missing) function.
**Fix**: Remove the word from `src/app/sitemap.ts`, comments included.
**Prevention**: Don't mention Next's multi-sitemap export by name in `sitemap.ts`.
**Files**: `src/app/sitemap.ts`

---

## ERR-DATA-013: Header numbers count only the loaded page ("12 Not" for 34 notes)

**First seen**: 2026-10-14
**Symptom**: The `/notes` greeting showed "12 Not · 12 Bu Ay" for an archive of 34 notes; the profile said "30 Herkese Açık Not" and "30 / 30 not" next to "34 Not"; Taslaklar/Arşiv stopped at 12; a pinned note was not on top.
**Root cause**: The list pages with a cursor (12 per page, profile 30), and the stats were computed from the loaded array. Drafts/archive had a cursor that nothing used. The cursor stream is ordered by date only, so `isPinned` was ignored.
**Fix**: `/api/posts?summary=1` returns `{ total, avgRating, thisMonth }` for the whole filtered list; `pinned=first` puts every pinned match on page one and excludes them from the cursor stream; drafts/archive and profiles got "load more" (`/api/users/[username]/posts?offset=`).
**Prevention**: Never derive a total, average or "this month" count from a paginated array — ask the API for it. Any order that a button promises (pin) must hold in the paginated query too.
**Files**: `src/app/api/posts/route.ts`, `src/app/notes/NotesPageClient.tsx`, `src/components/WelcomeHeader.tsx`, `src/components/posts-list/*`, `src/lib/profile-data.ts`, `src/app/api/users/[username]/posts/route.ts`

---

## ERR-DATA-014: Counts and dates off by a day/month/year for notes written 00:00–03:00 Istanbul time

**First seen**: 2026-10-21
**Symptom**: A note written between 00:00 and 03:00 Istanbul time was counted in the previous day, month or year: stats monthly series and "Bu Yıl", year in review (months, streaks, 1 January notes in the year before), admin activity charts and the "Bugün" KPI, and the stored `Post.date` text ("20 Ekim" for a note written at 01:00 on 21 Ekim). Admin 24h labels showed UTC hours.
**Root cause**: Vercel functions run in UTC. `getFullYear()`, `getMonth()`, `getDate()`, `setHours(0,0,0,0)`, `new Date(y, m, 1)`, `toISOString().slice(0, 10)` and `toLocale*String()` without `timeZone` all give UTC values; Istanbul is UTC+3 all year, so every calendar boundary moves 3 hours late.
**Fix**: Server-side buckets use the helpers in `src/lib/number-format.ts` (`getIstanbulDayStart`, `getIstanbulMonthStart`, `getIstanbulYearStart(year)`, `getIstanbulDateParts(date)` with month 0–11, `getIstanbulDateKey(date)` → "YYYY-MM-DD"); admin charts use `buildActivityBuckets` (`src/lib/admin-buckets.ts`); every `toLocale*String` that renders on the server or is stored passes `timeZone: "Europe/Istanbul"`. Tested in `tests/number-format.test.mjs` and `tests/admin-buckets.test.mjs`.
**Prevention**: Server code never uses the local `Date` getters/setters or `toISOString().slice` on a real instant. A bucket date built with `Date.UTC` is read back with UTC getters or `timeZone: "UTC"`. `Post.date` rows written before 2026-10-21 may still carry the UTC day.
**Files**: `src/lib/number-format.ts`, `src/lib/admin-buckets.ts`, `src/app/api/users/me/{stats,year-in-review}/route.ts`, `src/app/api/admin/{activity,stats,users/[id]}/route.ts`, `src/app/api/posts/route.ts`

---

## ERR-UI-008: Server-rendered page invisible until hydration (`style="opacity:0"`)

**First seen**: 2026-10-20
**Symptom**: Public notes, `/tag/*` and `/discover` came from the server with their content but stayed blank until the JS bundle hydrated, then faded in (bad LCP; crawlers saw `opacity:0`). `curl <url>/posts/<id> | grep 'style="opacity:0"'` matched the main wrapper.
**Root cause**: framer-motion serialises `initial` into the SSR HTML. `initial={reduce ? false : { opacity: 0 }}` is `{ opacity: 0 }` on the server, because `useReducedMotion()` is null there.
**Fix**: `useIsHydrating()` (`src/hooks/useIsHydrating.ts`, `useSyncExternalStore`: true on the server and during hydration). Entrance animations on server-rendered content use `initial={reduce || hydrating ? false : {...}}` — AppShell's page wrapper, PageHeader, Tag and Discover cards. Later client mounts (navigation, paging, search) still animate.
**Prevention**: Never put a hidden `initial` on content that is rendered on the server. Don't use a module-level or effect-set "mounted" flag instead: Suspense boundaries hydrate after root effects ran, which gives a mismatch.
**Files**: `src/hooks/useIsHydrating.ts`, `src/components/AppShell.tsx`, `src/components/ui/PageHeader.tsx`, `src/app/{tag/[name]/TagPageClient,discover/DiscoverPageClient}.tsx`

---

## ERR-UI-009: "Hydration failed" on the landing page with reduced motion on

**First seen**: 2026-10-20
**Symptom**: Only with `prefers-reduced-motion: reduce`: React threw away the server HTML of `/` and re-rendered the whole page in the browser ("initial UI does not match").
**Root cause**: framer's `useReducedMotion()` is null during SSR but already true in the client's hydration render, so markup that branches on it (different elements, initial values, text) differs.
**Fix**: `useHydratedReducedMotion()` (`src/hooks/useReducedMotion.ts`) reads false during SSR and hydration and the real value right after; the landing is wrapped in `LandingMotion` (`<MotionConfig reducedMotion="user">`, `src/components/landing/Motion.tsx`) so reveals that mounted in their `initial` state finish without movement.
**Prevention**: In server-rendered components, branch markup on `useHydratedReducedMotion`, never on framer's hook; reading framer's hook inside effects is fine.
**Files**: `src/hooks/useReducedMotion.ts`, `src/components/landing/*`, `src/app/page.tsx`

---

## ERR-SEC-001: XSS through `/new-post?excerpt=` (Quill parses strings as HTML)

**First seen**: 2026-10-20
**Symptom**: A crafted link such as `/new-post?excerpt=<img src=x onerror=…>` ran script in the victim's signed-in session; a third-party search excerpt could do the same.
**Root cause**: The composer set `content` to `` `<p>${excerpt}</p>` ``. Quill 1.3.7 converts string values through `innerHTML` on an element inside the document, so event handlers fire before Quill's own cleanup.
**Fix**: Plain text that goes into Quill as a string is escaped first: `escapeHtml` (`src/lib/text.ts`).
**Prevention**: Anything that reaches Quill (or `dangerouslySetInnerHTML`) is either sanitized HTML (`sanitizePostContent`) or escaped text — never URL params or API text as-is.
**Files**: `src/app/new-post/page.tsx`, `src/lib/text.ts`

---

## ERR-AUTH-001: Everyone signed out once / other devices signed out after a password change

**First seen**: 2026-10-21
**Symptom**: After the 2026-10-21 deploy every user had to sign in again once. After a password change or reset, the user's other browsers land on `/login`.
**Root cause**: Intended. The JWT carries `pwv`, a fingerprint of the stored password hash (`src/lib/password-version.ts`); the session callback drops sessions whose `pwv` no longer matches (and banned or deleted users), and the middleware treats tokens without `pwv` (issued before the change) as signed out. Before this, a stolen session survived a password reset.
**Fix**: Nothing to fix. The settings page signs the current device back in after a change. A token that still passes the middleware but no longer resolves to a session is sent to `/login?callbackUrl=…` by `MaintenanceGuard` (server) and `ConditionalAppShell` (client). A DB error during the session lookup is retried once; if it still fails, that request keeps the cookie but loses the identity (it counts as signed out), so a blip neither signs anyone out nor skips the revocation check.
**Prevention**: Don't refresh `pwv` in the `jwt` callback (not even on `update()`). In the session callback set `user.id` only after the ban/`pwv` check passed, and never return the identity from the lookup's catch. Server code reads the id with `getSessionUserId()`/`requireAuth()` or checks it explicitly — never `if (session?.user)` followed by an unchecked `.id`.
**Files**: `src/lib/auth.ts`, `src/lib/password-version.ts`, `src/proxy.ts`, `src/components/{MaintenanceGuard,ConditionalAppShell}.tsx`, `src/app/profile/settings/page.tsx`

---

## ERR-BUILD-006: `[API Error] Dynamic server usage: Route /api/... couldn't be rendered statically` in the build log

**First seen**: 2026-10-21
**Symptom**: `next build` printed `[API Error]` with `DYNAMIC_SERVER_USAGE` for admin and export routes.
**Root cause**: During the build Next probes GET handlers without a segment config; `headers()` (via `getServerSession`) throws Next's dynamic-usage signal, and the route's `catch` passed it to `handleApiError`, which now logs in every environment.
**Fix**: `handleApiError` rethrows Next's internal errors (`digest` `DYNAMIC_SERVER_USAGE` or `NEXT_*`), and per-user GET routes export `dynamic = "force-dynamic"`.
**Prevention**: Every per-user GET route sets `export const dynamic = "force-dynamic"` (`.claude/rules/api-routes.md`).
**Files**: `src/lib/api-server.ts`, `src/app/api/**/route.ts`

---

## ERR-RT-004: Notification click never marked it read (flag set inside a setState updater)

**First seen**: 2026-10-20
**Symptom**: Clicking an unread notification navigated but it stayed unread.
**Root cause**: The code set a local flag inside `setItems(prev => …)` and read it right after the call. React 18 defers the updater whenever the fiber has pending work, so the flag was still false.
**Fix**: Decide from render-time state (the clicked item's `read`), then update.
**Prevention**: Never rely on side effects inside a state updater.
**Files**: `src/app/notifications/page.tsx`

---

## ERR-TW4-001: Spacing, tilt or shadows change after the Tailwind v4 upgrade

**First seen**: 2026-10-26
**Symptom**: After moving to Tailwind v4, pixel comparison against the v3 build showed: the register submit button 8 px lower; the hero blurb 6 px taller (26 px lines instead of 24 px on desktop); the landing hero posters and the empty-state index cards tilted/re-centred; a large drop shadow under the landing app mock and on 25 other surfaces.
**Root cause**: Four v4 semantic changes. (1) `space-y-*` is now `:where(.space-y-4 > :not(:last-child)) { margin-bottom }` with zero specificity, so a child's own `mt-2` (overridden in v3) now applies, and inline-block margins don't collapse. (2) A named size (`sm:text-base`) only sets line-height through `var(--tw-leading, …)`, so an unprefixed `leading-relaxed` now wins at every breakpoint; in v3 the later responsive size reset it. (3) `rotate-*`/`translate-*`/`scale-*` use the separate `rotate`/`translate`/`scale` properties; in v3 they lived in `transform`, which motion's inline `transform` (any `x`/`y`/`rotate` style or animation) silently cancelled. (4) v3 parsed `shadow-[var(--x)]` as a shadow *colour* (no shadow drawn); v4 parses it as a box-shadow.
**Fix**: (1) removed the dead child margin; (2) re-added the v3 line-height next to each responsive size (`sm:text-base sm:leading-6`, 17 places); (3) removed the never-visible `rotate-*` classes from the hero floaters (`EmptyState` keeps its fan: there v4 now shows the documented design, which v3 only showed with reduced motion); (4) removed the 26 dead `shadow-[var(--shadow-*)]` classes (tokens kept).
**Prevention**: When a class sits on a motion element, put transforms into motion values, not classes. Don't give `space-*` children their own margins. Check new Tailwind work against CLAUDE.md → Platform rules. Verify a styling migration by pixel diff against the previous build, in both themes, at 390 and 1280, with and without reduced motion.
**Files**: `src/app/globals.css`, `src/app/register/page.tsx`, `src/components/landing/Hero.tsx`, `src/components/ui/EmptyState.tsx`, files with `sm:leading-*` added in the migration commit

---

## ERR-LINT-001: `npm run lint` fails with ~70 `react-hooks/set-state-in-effect` errors after the Next 16 upgrade

**First seen**: 2026-10-26
**Symptom**: `eslint` reports `Calling setState synchronously within an effect`, `Cannot access refs during render` and `Cannot call impure function during render` in code that passed before; ESLint 9 also flags unused `eslint-disable` comments.
**Root cause**: `eslint-config-next` 16 ships `eslint-plugin-react-hooks` 7, whose React Compiler rules are on by default. The codebase syncs props into state and reads localStorage in effects on purpose, and the compiler is not enabled.
**Fix**: The three rules are off in `eslint.config.mjs` with the reason; the other react-hooks 7 rules stay on. Unused disable comments were removed.
**Prevention**: Turn the rules back on (and fix the effects) only together with adopting the React Compiler.
**Files**: `eslint.config.mjs`

---

## ERR-TW4-002: The whole stylesheet fails to parse (`Unexpected token Delim('*')`, `var()`)

**First seen**: 2026-11-05
**Symptom**: Every page answers 500 in dev; the overlay shows `Parsing CSS source code failed` at a generated rule such as `.shadow-\[var\(--shadow-\*\)\]`.
**Root cause**: Tailwind v4 detects sources automatically: every file git doesn't ignore, Markdown included. Notes that quote class names as prose (this file, `.claude/rules/components.md`) produced candidates like `shadow-[var(--shadow-*)]` and `shadow-[var()]`, which compile to invalid CSS.
**Fix**: `@import "tailwindcss" source("..");` in `src/app/globals.css`: only `src/` is scanned.
**Prevention**: Keep the `source()` base. If a class lives outside `src/`, add an explicit `@source` for that folder rather than widening the base.
**Files**: `src/app/globals.css`

---

## ERR-UI-010: A scroll-linked CSS effect never moves inside a clipped card

**First seen**: 2026-11-05
**Symptom**: `animation-timeline: view()` on a layer inside a card with `overflow: hidden` (cover parallax, profile reel) stays at one frame while the page scrolls.
**Root cause**: `overflow: hidden` makes the card a scroll container; an anonymous `view()` timeline tracks the nearest scroll container, i.e. the card, not the page.
**Fix**: The clipped element names the timeline (`.dn-hero-scope` → `view-timeline-name: --dn-hero`) and its layers use `animation-timeline: --dn-hero`. Checked with `getComputedStyle(el).transform` at several scroll positions.
**Prevention**: Use plain `view()` only on elements whose ancestors don't clip; inside a clipped box always go through a named timeline.
**Files**: `src/app/globals.css`, `src/app/posts/[id]/PostDetailClient.tsx`, `src/components/posts-list/PostCards.tsx`, `src/app/profile/[username]/ProfilePageClient.tsx`

---

## ERR-UI-011: The card → note cover morph doesn't play

**First seen**: 2026-11-05
**Symptom**: React `<ViewTransition name=…>` on a card cover and the note hero; clicking the card navigates without any morph (no `document.startViewTransition` call).
**Root cause**: `src/app/posts/[id]/loading.tsx` made the first commit the skeleton, which has no element with that name, so React had no pair to animate.
**Fix**: Removed the note page's `loading.tsx`; navigation waits for the server render (the route progress bar shows it) and the cover grows into the hero. Side effect: a missing note now answers a real 404.
**Prevention**: A route that should receive a shared-element transition has no `loading.tsx`. Names come from `noteCoverTransitionName` (`src/lib/view-transitions.ts`) and must be unique on a page: don't render the same note's named cover twice.
**Files**: `src/lib/view-transitions.ts`, `src/components/posts-list/PostCards.tsx`, `src/app/posts/[id]/PostDetailClient.tsx`

---

*Last updated: 2026-11-05*

---

## ERR-UI-012: Landing headings missing with reduced motion on

**First seen**: 2026-12-22
**Symptom**: With `prefers-reduced-motion: reduce` the section headings of the landing page never appear; the space is there, the text isn't.
**Root cause**: `useHydratedReducedMotion()` is false on the first render, so `MaskLine` mounts its motion span at `y: 110%` behind the mask. When the hook flips to true, `initial={false}` no longer has any effect and the `animate`/in-view branch is off, so the line stays hidden.
**Fix**: Return a different, plain element when `reduce` is true (`MaskLine`, `FadeUp` in `Motion.tsx`) instead of switching props on the same motion element.
**Prevention**: Never toggle `initial` after mount. Check the page once with reduced motion (`scripts/shoot.mjs` does by default).
**Files**: `src/components/landing/Motion.tsx`, `src/hooks/useReducedMotion.ts`

---

## ERR-DATA-015: 4.5-star notes counted as 5 (or 4) in the rating chart

**First seen**: 2026-12-22
**Symptom**: "Verdiğin Puanlar" shows only whole stars, although notes are rated in half steps.
**Root cause**: The stats and year-in-review APIs bucketed with `Math.round(rating)`.
**Fix**: `buildRatingDistribution` (`src/lib/rating-distribution.ts`, tested) with ten half-star buckets.
**Prevention**: Use the helper for every rating chart.
**Files**: `src/app/api/users/me/stats/route.ts`, `src/app/api/users/me/year-in-review/route.ts`

---

## ERR-UI-013: Untouched template saved as a note, "Şablonu Kaldır" never shown

**First seen**: 2026-12-22
**Symptom**: A new note could be saved with nothing but the category template in it; the button said "Şablonu Kullan" although the template was already in the editor, and switching the category kept the old template.
**Root cause**: Quill 2 returns every space as `&nbsp;`. `getTemplateSignature` compared raw text, so the template read back from the editor never matched its source.
**Fix**: The signature goes through `stripHtml`, which decodes entities.
**Prevention**: Compare editor HTML with anything only through `stripHtml`; tests feed it Quill's `&nbsp;` form (`tests/post-templates.test.mjs`).
**Files**: `src/lib/post-templates.ts`

---

## ERR-UI-014: Passing over a category with the arrow keys wiped creator, location or status

**First seen**: 2026-12-22
**Symptom**: In the composer, moving Kitap → Diğer with the arrow keys emptied "Yazar"; leaving and returning to Gezi dropped the saved location.
**Root cause**: Category pills are radios: every arrow press fires `change`, and the handler cleared the fields the passing category doesn't show.
**Fix**: Hidden fields keep their value (the request body already filters by category); status and external rating are remembered per category (`categoryMemoryRef`).
**Prevention**: A category switch only hides; what is stored is decided on save.
**Files**: `src/app/new-post/page.tsx`, `src/app/posts/[id]/edit/page.tsx`

---

## ERR-UI-015: `createContext is not a function` while collecting page data

**First seen**: 2026-12-22
**Symptom**: `next build` compiles, then fails with "Failed to collect configuration for /_not-found".
**Root cause**: `@phosphor-icons/react` creates a React context at import; a server component (no `"use client"`) can't do that.
**Fix**: Import from `@phosphor-icons/react/ssr` in server files and in shared files without a directive (`CategoryIcon`).
**Prevention**: `npm run typecheck` and lint don't see it, only the build does; run `npm run check`.
**Files**: `src/app/not-found.tsx`, `src/app/offline/page.tsx`, `src/app/maintenance/page.tsx`

---

## ERR-UI-016: A colour utility next to a custom class has no effect

**First seen**: 2026-12-22
**Symptom**: `dn-em text-[#b9a8ff]` stayed violet on the dark film scenes in the light theme.
**Root cause**: `.dn-em` was in `@layer utilities` like Tailwind's own classes, so the later rule won, not the utility.
**Fix**: Classes meant to be overridden go in `@layer components`.
**Files**: `src/app/globals.css`

---

## ERR-UI-017: Tab never leaves the note editor

**First seen**: 2026-12-22
**Symptom**: Keyboard users could enter the editor but not reach "Notu Kaydet"; Tab typed a tab character.
**Root cause**: Quill binds Tab to indentation everywhere.
**Fix**: `MODULES` in `NoteEditor.tsx`: Tab only nests a list item from its first character (max depth 3), otherwise the browser moves the focus; Shift+Tab outdents or goes back.
**Files**: `src/components/composer/NoteEditor.tsx`

---

## ERR-UI-018: ç, ş, ğ, p lose their tails in headings

**First seen**: 2026-12-22
**Symptom**: Descenders cut off in masked headings; two-line headings touch each other.
**Root cause**: `overflow-hidden` on a line box tighter than the glyphs (`leading-[0.92]`, 0.06em bottom padding).
**Fix**: At least `0.22em` bottom padding, taken back with a negative margin (`PageHeader`, `MaskLine`). `.dn-em` inside a heading has `line-height: 0`, or the serif pushes its line away.
**Files**: `src/components/ui/PageHeader.tsx`, `src/components/landing/Motion.tsx`, `src/app/globals.css`

---

## ERR-UI-019: `position: sticky` ignored inside a rounded card

**First seen**: 2026-12-22
**Symptom**: The editor's toolbar scrolled away in long notes.
**Root cause**: `overflow: hidden` on an ancestor makes it the scroll container.
**Fix**: `overflow-clip` cuts the corners the same way without that. Sticky offset = header height: 59px on phones, 102px from `sm` (second header row).
**Files**: `src/components/composer/WritingCard.tsx`, `src/styles/editor.css`

---

## ERR-UI-020: Page can't scroll after two dialogs; Escape closes everything at once

**First seen**: 2026-12-22
**Symptom**: Open a dialog, open the command palette over it, press Escape: both close and the page stays locked until a reload.
**Root cause**: Each layer saved and restored `body.style.overflow` itself (the second one saved "hidden") and each had its own `keydown` listener.
**Fix**: One stack for every modal layer: `useModalLayer(open, onEscape, busy)` holds a shared scroll lock and gives Escape to the top layer only.
**Prevention**: Never touch `body.style.overflow` in a component; a new overlay uses `Dialog` or `useModalLayer`.
**Files**: `src/lib/modal-stack.ts`, `src/hooks/useModalLayer.ts`, `src/components/ui/Dialog.tsx`

---

## ERR-UI-021: Dots of Ü/Ö and tops of capitals cut off in the big italic titles

**First seen**: 2026-12-22
**Symptom**: "Lizbon'da Üç Gün" shows "Uç" on a phone; the last letter loses its lean at 768 px.
**Root cause**: `.dn-rise-mask` clips to a line box with `line-height` 0.9; ERR-UI-018 only made room below.
**Fix**: Padding on all sides that need it, taken back with the same negative margin; `dn-rise` starts at 130% so the text still begins hidden.
**Prevention**: Test display titles with "Üç Gün Şöleni" at 320, 390 and 768.
**Files**: `src/app/globals.css`
