# Push Notifications — Visuals & Assets (client side)

What the **client** is responsible for when it comes to how a push notification looks.

> The API decides **WHAT** to show (text, color value, icon name).
> The client owns the **actual assets** the API references and the **channel definition**.
> Cross-reference: `soyzen-api/src/services/push-notification/VISUAL_CONFIG.md`.

---

## Android

### 1. Small icon — `fcm_push_icon`

The API sends `android.notification.icon = 'fcm_push_icon'`. Android looks for a drawable resource with that name in:

```
android/app/src/main/res/
  drawable-mdpi/fcm_push_icon.png      (24×24)
  drawable-hdpi/fcm_push_icon.png      (36×36)
  drawable-xhdpi/fcm_push_icon.png     (48×48)
  drawable-xxhdpi/fcm_push_icon.png    (72×72)
  drawable-xxxhdpi/fcm_push_icon.png   (96×96)
```

**Rules** (Material design for notification icons):

- **White silhouette on transparent background**. Anything colorful renders as a solid white square — common bug.
- Use vector source ideally, export to PNGs at all densities.
- Visible padding around the shape — Android crops aggressively.

**Easy way to generate**:

1. Open Android Studio → right-click `app/src/main/res` → **New → Image Asset**.
2. Icon Type: **Notification Icons**.
3. Source: SVG of the Soyzen mark (logomark only, not the full wordmark).
4. Android Studio generates all 5 densities automatically.

**Color tinting**: the API sends `color: '#004F49'` and Android tints the silhouette with that. Brand color comes from `src/assets/theme/custom.scss` (`--onboarding-primary`). If brand color changes, update both places.

### 2. Notification channel — `fcm_default_channel`

Already configured in `src/app/services/push-notification.service.ts`:

```ts
await PushNotifications.createChannel({
  id: "fcm_default_channel",
  name: "Default",
  description: "Canal por defecto para notificaciones",
  importance: 5,        // 5 = HIGH; shows heads-up banner
  visibility: 1,        // 1 = PUBLIC on lock screen
  sound: "default",
});
```

**Important**: changing the channel **after** users installed the app does NOT update existing channels on their devices. The API treats channels as immutable. To change importance/sound for an existing channel:

1. Bump the ID (`fcm_default_channel_v2`).
2. Update API `channelId` to match.
3. Old channel stays orphaned on user devices but unused.

This is a known Android Notification Channels limitation.

### 3. Custom sound (optional)

If you want a Soyzen-branded "ding" instead of the system default:

1. Place `soyzen_ding.mp3` in `android/app/src/main/res/raw/`.
2. Update the channel definition: `sound: "soyzen_ding"`.
3. Update API: `android.notification.sound = 'soyzen_ding'`.
4. Bump channel ID (per the note above).

### 4. Permissions — already done

`AndroidManifest.xml` has `<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />` for Android 13+ runtime permission. Without this, `requestPermissions()` silently fails.

---

## iOS (Fase 2 — no implementado)

See `PUSH_NOTIFICATIONS_IOS.md` for the full setup. Visual asset details:

- **App icon** also serves as notification icon (no separate notification icon resource like Android).
- **Custom sound**: `.caf`, `.wav`, or `.aiff` (under 30s) added to the iOS app bundle in Xcode. Reference by filename in the API: `aps.sound = 'soyzen_ding.caf'`.
- **Rich notifications** (images, custom layouts): require a **Notification Service Extension** target in Xcode. The extension reads `image` from `data` and attaches it before display. `mutable-content: 1` is already sent from the API to enable this hook.
- **Badge counter**: iOS only. Set per-call via `aps.badge: N` from the backend after computing unread count.

---

## Web (Fase 2 — no implementado)

See `PUSH_NOTIFICATIONS_WEB.md` for the full setup. Visual asset details:

- Icons must be **absolute URLs** to assets hosted on a public origin (e.g. `dev-media.soyzen.com`).
- The API references `icon-192x192.png` and `badge-72x72.png` — these must exist at the URLs sent in `webpush.notification.icon` / `.badge`.
- The **service worker** (`firebase-messaging-sw.js`) can override icon/title/body before `showNotification()` — useful for localized copy or A/B variants.
- **Foreground notifications** (app tab open) are NOT shown by the OS automatically. Use `onMessage()` callback to render an in-app toast or call `showNotification()` manually.

---

## Foreground behavior (all platforms)

When the app is **open and focused**, Capacitor's `pushNotificationReceived` fires but Android/iOS do NOT automatically show the system notification — the OS assumes the app handles it.

Current behavior in `push-notification.service.ts`:

```ts
PushNotifications.addListener("pushNotificationReceived", (notification) => {
  LocalNotifications.schedule({ ... });   // re-schedule as local notification
});
```

This re-issues the payload as a `LocalNotifications`, which IS shown by the system. If you want different in-app UI for foreground (e.g. a Material toast, a banner inside the app), replace `LocalNotifications.schedule()` with your own component logic.

---

## Brand consistency checklist

When updating the brand or rolling out a refresh:

- [ ] Android: regenerate `fcm_push_icon` at all 5 densities.
- [ ] Android: update API `BRAND_COLOR` in `push-notification.service.ts` if hex changed.
- [ ] iOS: replace app icon (auto-applies to notifications).
- [ ] Web: update icon assets at the public URLs the API references.
- [ ] If channel importance/sound must change: bump channel ID on both ends.
- [ ] Test on a real device per platform after the change — emulators sometimes lie.

---

## Where things live

| Asset / config             | Location                                                              |
|----------------------------|-----------------------------------------------------------------------|
| Android small icon         | `android/app/src/main/res/drawable-*/fcm_push_icon.png`               |
| Android custom sound       | `android/app/src/main/res/raw/<name>.mp3`                             |
| Android channel definition | `src/app/services/push-notification.service.ts` → `createChannel()`   |
| iOS app icon               | Xcode `Assets.xcassets/AppIcon`                                       |
| iOS custom sound           | iOS bundle (drag into Xcode target)                                   |
| Web icon URLs              | hosted at `dev-media.soyzen.com` (or whichever CDN) — referenced from API |
| Brand color hex            | `src/assets/theme/custom.scss` AND API `BRAND_COLOR` constant         |
