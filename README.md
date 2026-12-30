# PhotoVault

A cross-platform desktop photo gallery built with **Electron**, **React**, **TypeScript (strict mode)**, and **Supabase** (Auth, Postgres, and private Storage).

## Features

- **Email & Password Authentication** — Sign up, log in, persistent sessions across restarts, and log out via Supabase Auth.
- **Native OS File Picker via IPC** — Multi-select image picker triggered from the renderer through a minimal `contextBridge` API (`window.api.pickImages()`).
- **Main-Process File Validation** — Enforces an extension-to-MIME allowlist (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`), max 10 files per pick, and `fs.stat()` 5 MB check _before_ reading bytes into memory.
- **Private Cloud Storage + Signed URLs** — Images are stored in a private Supabase bucket under `{userId}/{uuid}-{sanitizedName}` and fetched in a single batch `createSignedUrls` call.
- **Per-User Isolation (RLS)** — Postgres Row Level Security and Storage folder policies ensure each account can only read, upload, or delete its own photos.
- **Responsive Gallery & Safe Deletes** — Plain CSS Grid (`repeat(auto-fill, minmax(200px, 1fr))`), GPU-composited hover/fade animations, skeleton loading states, inline delete confirmation, and dismissible error/warning banners.

## Architecture

```text
┌──────────────────────────── Electron ────────────────────────────┐
│  Main Process (Node)         Preload (Bridge)       Renderer     │
│  - creates BrowserWindow     - contextBridge        (React + TS) │
│  - ipcMain "photos:pick"     - exposes ONLY         - Auth UI    │
│  - native file dialog          window.api           - Gallery    │
│  - validates & reads files     .pickImages()        - Supabase   │
│                               ◄──── IPC ────►         client     │
└───────────────────────────────────────────────────────┬──────────┘
                                                        │ HTTPS
                                                   Supabase
                                Auth • Postgres (photos) • Private Storage
```

**Design decision:** Only OS/filesystem operations run in the Node.js Main process. The Renderer runs in a sandboxed Chromium context with no Node access and talks directly to Supabase using the `anon` key while Postgres RLS and Storage policies enforce data isolation.

## Tech Stack

| Layer         | Technology                                                                   |
| ------------- | ---------------------------------------------------------------------------- |
| Desktop shell | Electron (`electron-vite`)                                                   |
| Frontend      | React 19 + TypeScript (strict mode, zero `any`)                              |
| Styling       | Plain CSS (custom properties, CSS Grid, Flexbox, GPU-composited transitions) |
| Backend       | Supabase (Auth, Postgres with RLS, private Storage)                          |
| Packaging     | `electron-builder`                                                           |

## Security Highlights

- **Strict Electron Isolation:** `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`.
- **Minimal Preload Surface:** Exposes only `window.api.pickImages()` via `contextBridge.exposeInMainWorld` (never `ipcRenderer` or `fs`).
- **Trusted-Side Validation:** File type, count, `isFile()`, and 5 MB size checks run in the Main process before `readFile()`.
- **Tight CSP & Safe External Links:** Content Security Policy restricts scripts to `'self'` and network/image origins to `https://*.supabase.co`, `blob:`, and `data:`; `shell.openExternal` only permits `https:` URLs.
- **Two-Layer Postgres & Storage Security:** Least-privilege `GRANT`s (`authenticated` role only) paired with RLS policies on `public.photos` and `storage.objects`, filename sanitization against path traversal, and compensating cleanup if a DB insert fails after upload.

## Getting Started

### 1. Prerequisites

- Node.js 20+
- A free [Supabase](https://supabase.com) project

### 2. Install dependencies

```bash
npm install
```

### 3. Configure Supabase

1. In the Supabase **SQL Editor**, run [supabase/schema.sql](supabase/schema.sql).
2. In **Storage**, create a **private** bucket named `photos`.
3. In **Authentication → Providers → Email**, make sure Email auth is enabled _(tip: turn off "Confirm email" during local development for instant sign-in)_.

### 4. Set environment variables

Copy `.env.example` to `.env` and fill in your Supabase Project URL and **anon** public key _(never use the `service_role` key in client apps)_:

```bash
cp .env.example .env
```

```env
RENDERER_VITE_SUPABASE_URL=https://your-project-ref.supabase.co
RENDERER_VITE_SUPABASE_ANON_KEY=your-anon-key
```

### 5. Run & verify

```bash
# Start in development mode
npm run dev

# Type-check both Node (main/preload) and Web (renderer) configs
npm run typecheck

# Lint and format check
npm run lint
```

### 6. Build desktop installer

```bash
# Windows (.exe installer via electron-builder)
npm run build:win

# macOS / Linux
npm run build:mac
npm run build:linux
```

## Project Structure

```text
PhotoVault/
├─ src/
│  ├─ main/index.ts               # BrowserWindow security config + IPC file picker
│  ├─ preload/
│  │  ├─ index.ts                 # contextBridge exposing window.api.pickImages()
│  │  └─ index.d.ts               # Typed Window.api declaration
│  ├─ shared/types.ts             # Shared Photo, PickedImage, PickResult contracts
│  └─ renderer/
│     ├─ index.html               # Strict CSP meta tag
│     └─ src/
│        ├─ App.tsx               # Auth gate, gallery orchestration, upload/delete flows
│        ├─ lib/supabase.ts       # Fail-fast Supabase client
│        ├─ context/AuthContext.tsx
│        ├─ services/photos.ts    # Upload (with compensating cleanup), batch list, delete
│        ├─ components/           # AuthForm, Toolbar, Gallery, PhotoCard, ErrorBanner
│        └─ styles/gallery.css    # CSS variables, responsive grid, skeletons, reduced motion
├─ supabase/schema.sql            # Table schema, least-privilege GRANTs, table & storage RLS
├─ .env.example
└─ electron-builder.yml
```

## Next Improvements

- Automated unit & integration tests (Vitest + Playwright for Electron) and GitHub Actions CI
- Generated TypeScript database types via Supabase CLI (`supabase gen types`)
- Drag-and-drop uploads and client/server thumbnail generation for faster large galleries
- Full-screen lightbox preview and album organization
