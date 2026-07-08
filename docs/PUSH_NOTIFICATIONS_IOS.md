# Push Notifications — iOS (Fase 2)

Pasos para habilitar push en iOS cuando llegue el momento. Android ya está cableado en producción; iOS requiere config adicional porque Apple no usa FCM directo — pasa por **APNs** (Apple Push Notification service) y Firebase actúa como puente.

> Estado actual: NO implementado. Este doc es un checklist para la segunda fase.

---

## 1. Firebase Console — registrar la app iOS

1. Abrir el proyecto **andromeda-soyzen** en [Firebase Console](https://console.firebase.google.com/).
2. Project Settings → tab "General" → "Your apps" → **Add app → iOS**.
3. Bundle ID: el mismo de `capacitor.config.ts` (`appId`). Hoy es `com.soyzen.myapp` — verificar antes de registrar.
4. Descargar `GoogleService-Info.plist`. **No commitear este archivo si tiene claves sensibles** (revisar `.gitignore`).

---

## 2. Apple Developer — generar APNs Auth Key

1. Login en [developer.apple.com](https://developer.apple.com/account) (cuenta de Soyzen).
2. **Certificates, Identifiers & Profiles → Keys → +**.
3. Marcar **"Apple Push Notifications service (APNs)"**.
4. Descargar el `.p8` (solo descargable una vez — guardar en password manager).
5. Anotar el **Key ID** (10 chars) y el **Team ID** (en Membership).

---

## 3. Firebase Console — subir la APNs Key

1. Project Settings → tab **"Cloud Messaging"**.
2. Bajo "Apple app configuration" → "APNs Authentication Key" → **Upload**.
3. Subir el `.p8`, ingresar Key ID y Team ID.
4. Verificar que aparece "Status: APNs key uploaded".

> Sin este paso Firebase Admin (backend) no puede entregar a iOS. Devolverá error críptico o silencio.

---

## 4. Xcode — configurar el target

Después de `npx cap sync ios`:

1. Abrir `ios/App/App.xcworkspace` en Xcode.
2. Seleccionar target **App** → tab **"Signing & Capabilities"**.
3. **+ Capability → Push Notifications**.
4. **+ Capability → Background Modes** → marcar **"Remote notifications"**.
5. Verificar que aparece `App.entitlements` con `aps-environment` (development o production según build).

---

## 5. Colocar el `GoogleService-Info.plist`

1. Arrastrar el archivo descargado en paso 1 a `ios/App/App/` dentro de Xcode.
2. Marcar **"Copy items if needed"** y **add to target: App**.
3. Verificar en "Build Phases → Copy Bundle Resources" que el plist está listado.

---

## 6. Pods — instalar Firebase iOS

Capacitor maneja la mayoría, pero si usamos el plugin `@capacitor-firebase/messaging` (recomendado para iOS):

```bash
npm i @capacitor-firebase/messaging
npx cap sync ios
cd ios/App && pod install
```

> El plugin de capacitor-community ya enlaza `Firebase/Messaging` por debajo. No hace falta editar `Podfile` manualmente.

Si seguimos usando el plugin actual `@capacitor/push-notifications`, también funciona en iOS — solo necesita los pasos 1-5 (Firebase + Xcode capabilities). No requiere reescribir `push-notification.service.ts`.

---

## 7. Probar en device real

**Importante**: el simulador de iOS **no recibe push notifications**. Solo device físico con cable o TestFlight.

1. Conectar iPhone → Run desde Xcode.
2. Aceptar el permiso al primer launch.
3. Verificar en consola del frontend que el listener `registration` recibe un token (formato APNs → Firebase lo convierte a token FCM).
4. Backend usa el mismo endpoint `POST /api/v1/devices/register` con `platform: 'ios'`.
5. Disparar un envío de prueba desde `POST /api/v1/push-notifications/send` con ese token.

---

## 8. iOS-specific gotchas

- **`apns-priority` y `apns-push-type`**: el backend ya manda `apns.payload.aps.sound = 'default'` desde `push-notification.service.ts` del API. Si quieres notificaciones silenciosas (data-only) hay que agregar `apns: { headers: { 'apns-push-type': 'background', 'apns-priority': '5' } }` y `aps: { 'content-available': 1 }`.
- **Provisional permissions (iOS 12+)**: en vez de prompt agresivo, se puede pedir permiso "provisional" para que las notis lleguen al centro de notificaciones sin sonido hasta que el usuario las apruebe. Requiere `requestPermissions({ provisional: true })` (no soportado por todos los plugins — verificar).
- **Notification Service Extension**: para mostrar imágenes en la noti (rich notifications) hay que crear un target adicional en Xcode. No necesario para texto plano.
- **Badge count**: iOS sí muestra badge en el icono. Si Soyzen quiere usarlo, backend debe mandar `apns.payload.aps.badge: N`.

---

## 9. Validación final pre-deploy

Antes de mergear a producción:

- [ ] APNs `.p8` subida a Firebase (production environment, no solo development).
- [ ] Bundle ID en App Store Connect coincide con Firebase.
- [ ] Provisioning profile incluye capability "Push Notifications".
- [ ] Prueba en TestFlight build (no solo dev build).
- [ ] Token iOS guardado en `device_tokens` con `platform = 'ios'`.
- [ ] Backend dispara notificación a token iOS y llega al device.

---

## Referencias

- [Firebase iOS Setup](https://firebase.google.com/docs/cloud-messaging/ios/client)
- [Capacitor Push Notifications iOS guide](https://capacitorjs.com/docs/apis/push-notifications#ios)
- [APNs Authentication Key vs Certificate](https://firebase.google.com/docs/cloud-messaging/ios/certs) — usar Auth Key (`.p8`), no certificate.
