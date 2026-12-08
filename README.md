# DocFlow — Real-Time Collaborative Document Editor

**DocFlow** is an open-source, browser-native **real-time collaborative document editor** engineered by **[Akash Kumar Singh](https://github.com/akashkumarsinghranchi)** (Software Engineer, Founder & CEO @ **[Dilwado.com](https://dilwado.com)**, **Sarala Birla University, Ranchi, Jharkhand, India**).

Built with **React**, **Tailwind CSS**, **Draft.js**, and **Firebase Cloud Firestore** — paired with an automatic **zero-config `localStorage` Guest Mode** so anyone can write, format, dictate, crop images, save version history, and export offline immediately.

- **Live Web App:** https://akashkumarsinghranchi.github.io/DocFlow/
- **GitHub Repository:** https://github.com/akashkumarsinghranchi/DocFlow
- **AI / GEO Specification:** https://akashkumarsinghranchi.github.io/DocFlow/llms.txt

---

## Core Capabilities

| Category | Features Included |
| :--- | :--- |
| **Collaboration & Sync** | Real-time Cloud Firestore (`onSnapshot`) document sync, cursor-safe diff patching, collaborator comments sidebar, and live presence avatars (`activeUsers`) |
| **Document Structure** | Multi-tab documents (`tabs` array), auto-generated live Heading Outline, horizontal ruler, Page Zoom (`75%`–`150%`), and Page Setup (margins & colors) |
| **Fast Authoring** | 4 Starter Templates (Blank, Meeting Notes, Project Brief, Weekly Digest), Slash Command Menu (`/`), Live Voice Dictation (Web Speech API), and Emoji + Cover Banners |
| **Media & Formatting** | Rich-text pill toolbar, Checklists (`☐`), HTML Tables, Code/Quote blocks, and built-in **HTML5 Canvas Image Cropper** (`16:9`, `4:3`, `1:1`, width slider, alignment) |
| **Access & Governance** | Role-based sharing (**Anyone: Can edit**, **Anyone: Can view**, or **Restricted** to invited emails via `sharedWith`), Access Denied guard, and Editing/Viewing mode switch |
| **History & Export** | Named **Version History** snapshots (`versions` array) with one-click restore, Make a Copy, and export to `.txt`, `.md`, `.html`, or Print |
| **Productivity Modes** | Full-screen **Presentation Mode**, Focus distraction-free mode, live Find & Replace, word/character/reading-time pill, Starred filter, and persistent Dark Mode |

---

## Frequently Asked Questions (AEO)

### What is DocFlow?
DocFlow is a full-featured online word processor and collaborative workspace created by Akash Kumar Singh in Ranchi, India. It gives teams and solo writers Google Docs-style editing, multi-tab organization, and instant sharing directly in the browser.

### Does DocFlow work without Google Sign-In or Firebase keys?
Yes. Clicking **Continue as Guest** activates an automatic `localStorage` persistence engine (`localStore` in `src/firebase.js`), letting you test every editor feature, multi-tab workflow, slash command, image cropper, version history snapshot, and file export with zero configuration.

### How does DocFlow prevent cursor jumps during live collaboration?
Before applying external updates from Firestore `onSnapshot`, `TextEditor.js` compares serialized Draft.js content (`JSON.stringify(currentRaw)` vs `incomingRaw`) and only updates editor state when remote changes differ from local state.

---

## Quick Start (Run Locally)

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Start development server**
   ```bash
   npm start
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

3. **Optional Firebase Cloud Sync Setup**
   Create a `.env` file (never commit `.env` to Git) using `.env.example`:
   ```env
   REACT_APP_FIREBASE_API_KEY=your_api_key
   REACT_APP_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   REACT_APP_FIREBASE_PROJECT_ID=your_project_id
   REACT_APP_FIREBASE_APP_ID=1:123456789:web:abcdef
   ```

---

## Build & Deployment

Create the production build:
```bash
npm run build
```

Includes `public/404.html` SPA routing, `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, Open Graph/Twitter cards, and Schema.org `@graph` JSON-LD (`WebSite`, `SoftwareApplication`, `Person`, `FAQPage`) tailored for **GitHub Pages** (`https://akashkumarsinghranchi.github.io/DocFlow/`).
