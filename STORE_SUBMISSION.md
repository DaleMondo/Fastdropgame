# Fast Drop — Store Submission Pack

## Release identity

- **App name:** Fast Drop
- **Version:** 1.0.1
- **iOS build:** 2
- **Android version code:** 2
- **iOS bundle identifier:** `com.app.ledgedrop`
- **Android package:** `com.app.ledgedrop`
- **Orientation:** Portrait
- **Minimum Android SDK:** 24
- **Primary category:** Games → Arcade
- **Suggested secondary category:** Games → Casual

## Short description

Tilt, steer, and drop through shifting ledges in a fast neon arcade challenge.

## Full store description

Fast Drop is a one-way descent through a neon stadium of shifting ledges and narrow openings. Tilt your phone to steer the ball, or switch to on-screen arrows when you prefer direct control.

Find every gap, stay in the low zone, and keep dropping as the course gradually accelerates from level 1 to level 100. Collect power-ups to become smaller and faster or clear four ledges beneath you. Earn points during every run, unlock a collection of footballs and fantasy balls, and chase the global leaderboard.

Features:

- Tilt controls with an arrows alternative
- Gradual one-way difficulty from level 1 to level 100
- Ball shop with 20 unlockable skins
- Speed and clearance power-ups
- Persistent points and owned-ball collection
- Optional Dale Kay account sign-in and cross-device leaderboard sync
- Calm adaptive music and gameplay sound effects
- Portrait play designed for phones and tablets

## Privacy and data declarations

The app does **not** use advertising, location, camera, microphone recording, push notifications, or cross-app tracking.

If the player signs in, the service stores:

- Display name (used on the world leaderboard)
- Email address and OAuth account identifier supplied by the authentication provider
- Best score, best level, and update timestamp

The app stores gameplay preferences, selected ball, owned balls, points, and local best score on the device. Leaderboard scores are transmitted to the game server only for authenticated users after a run ends.

**Store form guidance:** declare account information and gameplay/leaderboard data as user-provided or user-linked data, used for app functionality. Do not declare tracking or advertising. Link the hosted privacy policy before submission.

## Required store assets

Prepare platform-specific exports from the committed assets:

- App icon: `assets/images/icon.png`
- Android adaptive icon layers: `assets/images/android-icon-foreground.png`, `android-icon-background.png`, `android-icon-monochrome.png`
- Splash artwork: `assets/images/splash-icon.png`
- Screenshots: portrait gameplay, title screen, shop, and leaderboard on at least one current phone size; add tablet screenshots if supporting tablets in the listing
- Promotional text, keywords, support URL, marketing URL, and privacy-policy URL

## Build commands

After authenticating the EAS CLI and confirming the Apple/Google developer accounts:

```bash
npx eas build:configure
npx eas build --platform android --profile production
npx eas build --platform ios --profile production
```

For store submission, review the generated binaries on physical Android and iOS devices before running:

```bash
npx eas submit --platform android --profile production
npx eas submit --platform ios --profile production
```

Do not submit until the store metadata, privacy-policy URL, developer contact details, signing credentials, and age/content ratings are complete.

## Final pre-submit checklist

- [ ] Replace placeholder support, marketing, and privacy-policy URLs.
- [ ] Confirm the legal publisher/developer name and contact email.
- [ ] Complete Apple App Privacy and Google Play Data Safety forms.
- [ ] Complete age/content ratings and target-audience declarations.
- [ ] Test tilt fallback and arrows on a real device with motion permissions denied.
- [ ] Test sign-in, score submission, leaderboard refresh, offline play, and audio on real devices.
- [ ] Verify app icon, splash screen, safe areas, and large-font behavior on small and large devices.
- [ ] Build production Android and iOS binaries with EAS.
- [ ] Upload builds manually for review before enabling automatic submission.
