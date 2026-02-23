# Daily Quotes — App Store Publishing Guide

This guide walks you through going from the code files to a live app on the Apple App Store and Google Play Store.

---

## Overview

The app is built with **Expo** (React Native), which lets you write one codebase and deploy to both iOS and Android. Publishing uses **EAS Build** (Expo Application Services) — Expo's cloud build system that compiles native app files for you without needing a Mac (for Android) or specialized setup.

**Time estimate:** 2–4 hours of setup, then 1–3 days waiting for app store review.

---

## Part 1 — One-Time Setup

### Step 1: Install the tools

You'll need Node.js installed. Then run:

```bash
npm install -g expo-cli eas-cli
```

### Step 2: Create an Expo account

Go to https://expo.dev and create a free account. You'll need this for EAS Build.

### Step 3: Set up the project

Navigate into the DailyQuotesApp folder, then install dependencies:

```bash
cd DailyQuotesApp
npm install
```

Log into Expo:

```bash
eas login
```

Initialize the EAS project (this links your code to Expo's build servers):

```bash
eas init
```

Copy the `projectId` it gives you and paste it into `app.json` under `extra.eas.projectId`.

### Step 4: Add app icons

Expo needs a few icon files in an `assets/` folder:

- `icon.png` — 1024×1024px, your app icon (iOS)
- `adaptive-icon.png` — 1024×1024px, foreground of Android icon
- `splash.png` — 1284×2778px, the loading screen
- `notification-icon.png` — 96×96px, small white icon on dark background for Android notifications

You can use any image editor (Canva, Figma, Photoshop). For a quick start, create a simple dark background with a stylized quotation mark and your app name.

---

## Part 2 — Building the App

### Build for both platforms

Run the production build command:

```bash
eas build --platform all
```

This uploads your code to Expo's servers and compiles it. It takes roughly 10–20 minutes. When done, you'll get download links for:

- An `.ipa` file (iOS)
- An `.aab` file (Android App Bundle)

You don't need a Mac to build the iOS version — EAS handles it in the cloud.

---

## Part 3 — Apple App Store

### What you need

- An **Apple Developer account** — costs $99/year at https://developer.apple.com
- A Mac (or access to one) for final submission steps, OR use EAS Submit (below)

### Step 1: Register your app in App Store Connect

1. Go to https://appstoreconnect.apple.com
2. Click **My Apps → +** (New App)
3. Fill in:
   - Platform: iOS
   - Name: Daily Quotes
   - Bundle ID: `com.yourname.dailyquotes` (must match `app.json`)
   - SKU: any unique string like `dailyquotes2024`
4. Save

### Step 2: Fill in the app listing

In App Store Connect, fill out:
- **Description** — explain what the app does
- **Keywords** — quotes, motivation, daily, inspiration, mindfulness
- **Screenshots** — you need screenshots at specific sizes. Run the app in Xcode Simulator or use a screenshot tool. Required sizes: 6.5" (1284×2778) and 5.5" (1242×2208)
- **Privacy Policy URL** — required. You can use a free generator at https://www.privacypolicygenerator.info or host a simple page on GitHub Pages
- **Category**: Lifestyle or Health & Fitness

### Step 3: Submit the build

Either use the EAS CLI (easiest):

```bash
eas submit --platform ios
```

It will ask for your Apple ID, team ID, and App Store Connect app ID.

Or manually upload via **Transporter** app on Mac (free from Mac App Store).

### Step 4: Submit for review

In App Store Connect, go to your app → select the build → click **Submit for Review**. Apple's review typically takes 1–3 days. They will check that the app works and follows their guidelines.

**Common rejection reasons to avoid:**
- Missing privacy policy
- App crashes on launch
- Misleading app description

---

## Part 4 — Google Play Store

### What you need

- A **Google Play Developer account** — one-time $25 fee at https://play.google.com/console
- The `.aab` file from your EAS build

### Step 1: Create the app listing

1. Go to https://play.google.com/console
2. Click **Create app**
3. Fill in: app name, default language, app/game toggle (app), free/paid (free)

### Step 2: Fill in the store listing

Under **Store presence → Main store listing**:
- Short description (80 chars max)
- Full description
- Screenshots — need at least 2 phone screenshots (any size 16:9 or 9:16 works)
- Feature graphic — 1024×500px banner image
- App icon — 512×512px

Under **Content rating**, answer the questionnaire (this app will rate Everyone).

Under **Target audience**, set age 18+ or appropriate range.

You'll also need a **Privacy Policy URL** (same one as Apple is fine).

### Step 3: Upload the build

1. Go to **Production → Releases**
2. Click **Create new release**
3. Upload the `.aab` file from EAS
4. Add release notes ("Initial release")
5. Click **Save → Review release → Start rollout to production**

### Step 4: Wait for review

Google's review typically takes a few hours to 2 days for a new app.

---

## Part 5 — Updating the App Later

When you add features or fix bugs:

1. Bump the version in `app.json` (e.g. `"version": "1.1.0"`)
2. Run `eas build --platform all` again
3. Use `eas submit --platform all` to upload
4. Submit for review in each store (iOS requires manual submission; Android can auto-roll out)

---

## Quick Reference

| Task | Command |
|------|---------|
| Install dependencies | `npm install` |
| Start local dev server | `npx expo start` |
| Build for both stores | `eas build --platform all` |
| Submit to both stores | `eas submit --platform all` |
| Build iOS only | `eas build --platform ios` |
| Build Android only | `eas build --platform android` |

---

## Costs Summary

| Item | Cost |
|------|------|
| Expo / EAS Build (free tier) | Free (limited builds/month) |
| Apple Developer Program | $99/year |
| Google Play Developer | $25 one-time |
| EAS Build paid tier (optional) | $29–99/month if you need faster builds |

The free EAS tier is enough to get started — it just has a queue for builds.

---

## Helpful Links

- Expo docs: https://docs.expo.dev
- EAS Build guide: https://docs.expo.dev/build/introduction
- Apple App Store Connect: https://appstoreconnect.apple.com
- Google Play Console: https://play.google.com/console
- Free privacy policy generator: https://www.privacypolicygenerator.info
