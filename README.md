# StorageVault

> **Note:** StorageVault is currently under maintenance and temporarily unavailable. It is expected to be back at the start of January 2027. Sorry for the inconvenience.

A private cloud drive built on your own Telegram account. Each user connects their own Telegram account, and files are stored in that account's private Saved Messages — not in a shared bot or group chat.

> Storage capacity and behaviour are subject to Telegram's API and account limits. StorageVault does not guarantee storage independent of those limits.

## What it does

StorageVault gives you a private cloud drive using the Telegram account you already own. Create an account, connect your Telegram, and upload your files — they live in your personal Saved Messages, and every search and listing is scoped to your account.

## Screenshots

Step by step, this is what using StorageVault looks like.

### 1. Landing page

![StorageVault landing page](screenshots/landing.png)

### 2. Create an account

![Create your vault — registration page](screenshots/register.png)

### 3. Sign in

![Sign in to your vault — login page](screenshots/login.png)

### 4. Dashboard

![StorageVault dashboard](screenshots/dashboard.png)

### 5. Connect Telegram

![Connect Telegram account](screenshots/connect-telegram.png)

### 6. AI Search

![AI File Search Assistant](screenshots/ai-search.png)

### 7. Storage Analytics

![StorageVault analytics](screenshots/analytics.png)

### 8. Privacy & Security

![Privacy & Security page](screenshots/privacy.png)

## How to Use

1. **Create an account** — Sign up with your email and password.
2. **Connect your Telegram** — Open the Telegram connection wizard, enter your phone number, enter the confirmation code sent to your Telegram, and enter your cloud 2FA password if you have one.
3. **Upload your files** — Drag and drop files or browse to select them. Files up to 2 GB upload directly; larger files up to 50 GB upload in parts and resume if interrupted.
4. **Find and organize** — Search, filter by type, add tags, or star your favorites.
5. **Download or preview** — Open any file to preview it or download it back to your device.

## Features

- Sign in, registration, and password reset
- Dashboard with storage metrics and recent uploads
- Telegram connection wizard
- File explorer with grid and list views, search, sorting, tags, and bulk actions
- Background upload queue — uploads keep running if the upload dialog is closed, with a floating progress indicator
- Filtered views for documents, images, videos, audio, and archives
- Favorites and recent uploads
- AI-assisted natural-language search, in any language — ask in Hindi, Hinglish, Tamil, Bengali, or English
- Storage analytics by category and timeline
- Account settings, including Telegram session management and account deletion
- A privacy page describing the security model

The interface uses a monochrome black-and-white theme with 3D visual elements.

| Route | Workspace |
| --- | --- |
| `/` | Landing page |
| `/login`, `/register`, `/forgot-password` | Authentication and password reset |
| `/dashboard` | Storage metrics and recent uploads |
| `/connect-telegram` | Telegram authorization flow |
| `/files` | File explorer |
| `/files/documents`, `/files/images`, `/files/videos`, `/files/audio`, `/files/archives` | Filtered file views |
| `/favorites`, `/recent` | Starred files and recent uploads |
| `/ai-search` | Natural-language search |
| `/analytics` | Storage analytics |
| `/settings`, `/privacy` | Account settings and privacy information |

## Uploads

- Upload files up to 2 GB directly.
- Larger files, up to 50 GB, are supported with resumable uploads — if an upload is interrupted, it resumes from where it stopped.
- Uploads run in the background: closing the upload dialog does not cancel an upload, and a floating progress indicator shows overall progress.

## AI Search

Search your files in plain language, in any language you are comfortable with — Hindi, Hinglish, Tamil, Bengali, English, and more. StorageVault understands the query and shows you what it understood, so you can confirm it searched for the right thing.

| Example query | Result |
| --- | --- |
| "Find my Java notes" | Documents matching the keywords `java` and `notes` |
| "Show PDFs uploaded last week" | PDF documents from the last 7 days |
| "Show videos larger than 100 MB" | Videos larger than 100 MB |
| "Show files smaller than 10 MB uploaded yesterday" | Files smaller than 10 MB uploaded yesterday |

Your queries and file metadata are never used for model training, and search results are always limited to your own files.

## Privacy & Security

- Your files live in your own Telegram Saved Messages. StorageVault keeps an index — names, sizes, tags, and message IDs — so it can search and sort your files; it does not keep a second copy of the files themselves.
- Files pass through server memory between your browser and Telegram and are not saved to disk. They are not end-to-end encrypted.
- Your Telegram session is encrypted with AES-256-GCM at rest, passwords are stored with salted hashing, and every query is scoped to your account, so one user cannot access another user's files.
- You can delete your account from Settings. Your records and sessions are wiped; your files stay in your Telegram account.

## While StorageVault is under maintenance

Your files are not locked inside StorageVault. They live in your own Telegram account's Saved Messages, so you can open Telegram and reach them there directly at any time — including while StorageVault itself is temporarily unavailable. When StorageVault is back, sign in with the same account and your files, tags, and favorites will be organised just as you left them.

## Author

Kumar Shaurya — https://github.com/Kshaurya-07
