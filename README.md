# Waves — Social App Frontend Prototype

Waves is a single social experience bringing together three spaces:

- **Feed** — a social feed with stories, post creation, reactions, comments and saved-post interaction.
- **Connect** — a swipe-based discovery experience with profiles, interest tags, filters, likes and a match moment.
- **Chats** — a WhatsApp-inspired inbox with conversations, unread counts, online presence, message sending and a voice-message control in the composer.

The first release is a frontend-only prototype. Authentication, profile edits, posts, likes, matches and chats use local demo state. No credentials or messages are sent to a server. Supabase will be connected in the next phase.

## Run locally

Requirements: Node.js 20 or later and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). Use **Explore the interactive demo** on the sign-in screen to enter without creating credentials.

To make a production web build:

```bash
npm run build
npm run preview
```

## Brand starter guide

The supplied gradient strip is the source for the Waves brand palette:

| Colour | Hex |
|---|---|
| Wave Yellow | `#EAD247` |
| Wave Orange | `#DD7D2E` |
| Wave Pink | `#D63068` |
| Wave Purple | `#B228BB` |
| Wave Violet | `#6D40EC` |
| Main text | `#292638` |
| Soft background | `#F7F5FA` |
| White | `#FFFFFF` |

The mark uses two flowing wave lines. The primary gradient runs yellow → orange → pink → purple → violet.

## Prototype notes

- The desktop layout provides a left-hand area switcher, a top navigation switcher, a main workspace and a contextual right rail.
- On mobile, the three spaces are accessed through the bottom navigation and can also be changed by horizontal swiping.
- The app uses responsive web layouts. The same frontend can be adapted for a desktop wrapper and Android/iOS with Tauri/Electron and Capacitor in a later packaging phase.
- The included GitHub Actions workflow currently installs dependencies and builds the **web frontend** on pushes and pull requests to `main`. It does not yet create native desktop, Android or iOS packages.

## Next implementation phase

1. Create the Supabase project and environment variables.
2. Add Supabase Auth (email sign-up/sign-in, sign-out, reset password and sessions).
3. Design relational tables and Row Level Security for profiles, posts, media, reactions, comments, connections, matches, conversations and messages.
4. Add Supabase Storage for profile pictures, stories and post media.
5. Add real-time chat, notifications and presence.
6. Extend GitHub Actions to package the website, desktop app and mobile builds once the target wrappers and signing credentials are selected.
