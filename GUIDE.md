# Anura Optical — Capacitor Mobile App Guide

## Table of Contents
1. [Why `.local` Doesn't Work on Phones](#why-local-doesnt-work-on-phones)
2. [Project Structure](#project-structure)
3. [Quick Start](#quick-start)
4. [DEV Mode — Option A: LAN IP](#dev-mode-option-a-lan-ip)
5. [DEV Mode — Option B: ngrok HTTPS Tunnel ⭐ Recommended](#dev-mode-option-b-ngrok-https-tunnel)
6. [Production Mode](#production-mode)
7. [Android Back Button Handling](#android-back-button-handling)
8. [Splash Screen & App Icon](#splash-screen--app-icon)
9. [Push Notifications](#push-notifications)
10. [Common Errors & Fixes](#common-errors--fixes)

---

## Why `.local` Doesn't Work on Phones

Your Mac local site `http://anuraopticalweb.local/` is a **mDNS (Multicast DNS)** hostname. Here's why phones can't reach it:

| Factor | Mac | Android/iOS Phone |
|---|---|---|
| mDNS resolver | ✅ Built-in via Bonjour | ❌ Not supported natively |
| Resolves `.local` names | ✅ Yes | ❌ No — DNS query fails |
| Result | Loads fine | Connection timeout |

**Solution**: Use your Mac's **real LAN IP address** (e.g. `192.168.1.50`) or an **HTTPS tunnel** (ngrok). Both bypass mDNS entirely.

---

## Project Structure

```
mobile app ecom/
├── package.json                    ← npm scripts and dependencies
├── capacitor.config.ts             ← Capacitor config (auto-updated by scripts)
├── www/
│   └── index.html                  ← Fallback shell page (shown before server.url is set)
├── scripts/
│   ├── get-lan-ip.sh               ← Detect Mac LAN IP + instructions
│   └── set-dev-url.js              ← Switch DEV/PROD mode in capacitor.config.ts
├── android/
│   └── app/src/main/
│       ├── AndroidManifest.xml     ← INTERNET permission + network security config ref
│       └── res/xml/
│           └── network_security_config.xml  ← Allows HTTP to LAN IPs (DEV only)
└── ios/
    └── App/App/
        └── Info.plist              ← ATS exception for HTTP LAN traffic (DEV only)
```

---

## Quick Start

### Step 1 — Install dependencies (already done if node_modules exists)
```bash
cd "/Users/yuvin/Desktop/mobile app ecom"
npm install
```

### Step 2 — Detect your Mac LAN IP
```bash
npm run lan-ip
```
This prints your IP and step-by-step instructions.

### Step 3 — Test from phone browser FIRST
Before running the native app, verify the WordPress site is reachable from your phone:

1. Connect phone to **same Wi-Fi** as your Mac
2. Note your LAN IP from Step 2 (e.g. `192.168.1.50`)
3. Open phone browser → `http://192.168.1.50`
   - ✅ Site loads? → Proceed to DEV Mode below
   - ❌ Timeout? → See [Local by Flywheel binding fix](#fix-local-by-flywheel-not-accessible-from-phone)

---

## DEV Mode — Option A: LAN IP

Best for: **Android** (HTTP allowed). Quick setup, no extra tools.

### Set up

```bash
# 1. Auto-detect LAN IP and update capacitor.config.ts
npm run dev:lan

# 2. Sync native projects
# (dev:lan already runs cap sync, but run again if needed)
npx cap sync

# 3. Open in Android Studio
npm run cap:open:android
```

Then in Android Studio: **Run ▶ → Select your device/emulator**

### What this does to `capacitor.config.ts`
```ts
server: {
  url: 'http://192.168.1.50',   // ← your actual LAN IP
  cleartext: true,               // ← required for HTTP on Android 9+
},
```

### Android cleartext HTTP — automatically handled
The `android/app/src/main/res/xml/network_security_config.xml` file restricts HTTP to LAN IP ranges only. The `AndroidManifest.xml` references it. You don't need to do anything extra.

### iOS + LAN IP — ⚠️ Extra step needed
iOS blocks HTTP by default (ATS). The `Info.plist` already includes `NSAllowsArbitraryLoads = true` for DEV convenience. This is fine for testing but **must be removed before App Store submission**.

```bash
npm run cap:open:ios
```
In Xcode: **Product → Run (⌘R)**

> 💡 **Better option for iOS**: Use ngrok (Option B below) and avoid ATS entirely.

---

## DEV Mode — Option B: ngrok HTTPS Tunnel

⭐ **Recommended for iOS and for teams**. Works identically on both Android/iOS. No HTTP exceptions needed. App Store safe.

### One-time ngrok setup

```bash
# Install ngrok
brew install ngrok

# Sign up for free at https://ngrok.com → get your authtoken
ngrok config add-authtoken YOUR_AUTHTOKEN_HERE
```

### Start a tunnel pointed at Local's port

First find what port Local by Flywheel is using:

```bash
# Option 1: Check Local app → your site → the port shown in Site Host
# Option 2: Run:
lsof -i -P | grep LISTEN | grep php   # or grep nginx
```

Then start the tunnel:

```bash
# Replace 10000 with your actual Local port
ngrok http 10000
```

ngrok prints something like:
```
Forwarding  https://a3b4-12-34-56-78.ngrok-free.app → http://localhost:10000
```

### Update Capacitor to use the tunnel

```bash
# Paste your ngrok URL when prompted:
npm run dev:tunnel

# Or pass it directly:
node scripts/set-dev-url.js tunnel https://a3b4-12-34-56-78.ngrok-free.app
```

### Sync and run

```bash
npx cap sync
npm run cap:open:android   # or ios
```

> ⚠️ Free ngrok URLs change every session. Re-run `ngrok http <port>` + `npm run dev:tunnel` each time you restart ngrok.

---

## Production Mode

When your WooCommerce site is hosted at a real domain (e.g. `https://www.anuraoptical.com`):

### Switch to production

```bash
# Point to your live domain
node scripts/set-dev-url.js prod https://www.anuraoptical.com
npx cap sync
```

### Before production build, clean up DEV configs

1. **iOS `Info.plist`** — Remove or comment out `NSAppTransportSecurity` block:
   ```xml
   <!-- REMOVE for production:
   <key>NSAppTransportSecurity</key>
   <dict>
     <key>NSAllowsArbitraryLoads</key>
     <true/>
   </dict>
   -->
   ```

2. **Android `network_security_config.xml`** — Remove the `<domain-config>` block:
   ```xml
   <!-- REMOVE for production:
   <domain-config cleartextTrafficPermitted="true">
     ...
   </domain-config>
   -->
   ```

3. **`capacitor.config.ts`** — Verify `server.url` is set correctly:
   ```ts
   server: {
     url: 'https://www.anuraoptical.com',
   },
   ```

### Build release APK (Android)

```bash
npx cap open android
```
In Android Studio: **Build → Generate Signed Bundle/APK**

### Build release IPA (iOS)

```bash
npx cap open ios
```
In Xcode: **Product → Archive → Distribute App**

---

## Android Back Button Handling

The hardware back button is handled automatically by the code in `www/index.html`.

**How it works:**
- If the WebView has browsing history → goes back one page (normal browser back)
- If there's no more history → shows a "Press back again to exit" toast
- A second press within 2 seconds → exits the app (`App.exitApp()`)

This is powered by `window.Capacitor.Plugins.App.addListener('backButton', ...)` which Capacitor injects natively into every WebView.

**When `server.url` points to WordPress**: The WordPress site manages its own navigation stack. The back button handler only kicks in when the user reaches the very first page of the session and wants to quit — giving a natural app feel.

---

## Splash Screen & App Icon

### Supported formats
Place your source images in the project root:

```
mobile app ecom/
├── resources/
│   ├── icon.png          ← 1024x1024 px, no transparency (PNG)
│   └── splash.png        ← 2732x2732 px, centered subject (PNG)
```

### Generate all sizes automatically

```bash
npm run generate-assets
```

This runs `@capacitor/assets generate` and produces all required icon and splash sizes for both Android and iOS.

### After generation, sync

```bash
npx cap sync
```

### Customize splash screen duration

In `capacitor.config.ts`, the `SplashScreen` plugin is already configured:
```ts
SplashScreen: {
  launchShowDuration: 2000,   // ms to show splash
  launchAutoHide: true,        // auto-hide after duration
  backgroundColor: '#ffffff',
  showSpinner: false,
},
```

---

## Push Notifications

> Full integration is out of scope here, but here's the recommended path:

### Option A — OneSignal (Easiest)
1. Create a free account at [onesignal.com](https://onesignal.com)
2. Install SDK: `npm install @onesignal/onesignal-capacitor-sdk`
3. Add your OneSignal App ID to `capacitor.config.ts`
4. OneSignal handles Android FCM + iOS APNs certificates automatically
5. Send pushes from OneSignal dashboard or REST API

OneSignal works natively with WooCommerce via the **OneSignal WordPress Plugin** — install it on your WordPress site to trigger push notifications on order events.

### Option B — Firebase (More control)
1. Create Firebase project → add Android + iOS apps
2. Install: `npm install @capacitor-firebase/messaging`
3. Download `google-services.json` (Android) and `GoogleService-Info.plist` (iOS)
4. Requires writing a custom WordPress plugin or using WooCommerce webhooks to trigger FCM messages

---

## Common Errors & Fixes

### Fix: Local by Flywheel not accessible from phone

**Symptom**: Phone browser can't reach `http://192.168.x.x` (connection refused or timeout)

**Cause**: Local binds its server to `127.0.0.1` (loopback only), not to the network interface.

**Fix**:
```bash
# 1. Stop your site in Local
# 2. Find your site config:
ls ~/Library/Application\ Support/Local/sites/

# 3. Edit the nginx config for your site
nano "~/Library/Application Support/Local/sites/anuraopticalweb/conf/nginx/site.conf"

# 4. Find the listen line:
#    listen 127.0.0.1:10000;
# Change it to:
#    listen 0.0.0.0:10000;

# 5. Restart site in Local
# 6. Test: curl http://192.168.x.x:10000
```
Then use `http://192.168.x.x:10000` (with port) in your Capacitor config.

---

### Fix: Android — CLEARTEXT communication not permitted

**Symptom**: App loads but site shows blank / net::ERR_CLEARTEXT_NOT_PERMITTED

**Cause**: Missing `cleartext: true` in `capacitor.config.ts` OR missing `network_security_config.xml`

**Fix**:
```bash
npm run dev:lan   # re-runs set-dev-url.js which adds cleartext: true
npx cap sync
```
Also verify `AndroidManifest.xml` has:
```xml
android:networkSecurityConfig="@xml/network_security_config"
```

---

### Fix: iOS — App Transport Security blocked connection

**Symptom**: iOS app shows blank page, Xcode console shows ATS error

**Cause**: `NSAllowsArbitraryLoads` is not set in `Info.plist`

**Fix**: Check `ios/App/App/Info.plist` has the ATS block (already added by this setup). If it's been removed, add it back:
```xml
<key>NSAppTransportSecurity</key>
<dict>
  <key>NSAllowsArbitraryLoads</key>
  <true/>
</dict>
```
DEV ONLY — remove before production!

---

### Fix: WooCommerce redirects to different domain

**Symptom**: Site loads then redirects to a different URL (the WordPress Site URL) and app shows wrong page

**Cause**: WordPress `siteurl`/`home` settings don't match the URL you're loading

**Fix**: In WordPress admin → Settings → General → set **WordPress Address** and **Site Address** to match your LAN IP or ngrok URL during dev. Use a plugin like [Roots Bedrock env](https://github.com/roots/bedrock) or **WP Migrate DB** to keep dev/prod URLs separate.

Or use the **Better Search Replace** plugin to temporarily update URLs in the database.

---

### Fix: `npx cap sync` fails — "No capacitor.config file found"

**Symptom**: `Error: No Capacitor configuration file found`

**Fix**: Make sure you're running commands from the project root:
```bash
cd "/Users/yuvin/Desktop/mobile app ecom"
npx cap sync
```

---

### Fix: Android Studio — SDK not found

**Symptom**: `SDK location not found` error

**Fix**:
```bash
# Create local.properties with your SDK path
echo "sdk.dir=$HOME/Library/Android/sdk" > android/local.properties
```

---

### Fix: Back button not working on WordPress pages

**Symptom**: Android back nav exits app instead of going back to previous page

**Cause**: The back button handler in `www/index.html` fires but `data.canGoBack` is returning false

**Fix**: This is a known quirk when `server.url` loads an external site. The WebView history is sometimes empty on first load. Solution: inject a Capacitor JS file into your WordPress theme to add proper history detection.

Add to your WordPress theme's `functions.php`:
```php
add_action('wp_footer', function() {
  // Signal to Capacitor that navigation is available
  echo '<script>
    if(window.Capacitor && window.Capacitor.Plugins.App) {
      window.addEventListener("popstate", function(){});
    }
  </script>';
});
```

---

### Fix: ngrok shows "ngrok tunnel session expired"

**Cause**: Free ngrok sessions expire after ~2 hours

**Fix**: Restart ngrok and re-run `npm run dev:tunnel` with the new URL:
```bash
ngrok http 10000
node scripts/set-dev-url.js tunnel https://NEW-URL.ngrok-free.app
npx cap sync
```
Consider a paid ngrok plan for a stable reserved domain.
