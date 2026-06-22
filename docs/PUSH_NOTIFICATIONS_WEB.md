# Push Notifications — Web (Fase 2)

Pasos para habilitar push en navegadores (Chrome, Firefox, Edge) cuando llegue el momento. Hoy solo Android está cableado.

> Estado actual: NO implementado. `Capacitor.getPlatform() === 'web'` retorna temprano en `push-notification.service.ts` sin registrar nada.

---

## Por qué web es distinto a Capacitor

Capacitor solo cubre apps nativas. En navegador hay que usar el **SDK web de Firebase** (`firebase/messaging`) que funciona vía:

- **Service Worker** dedicado (`firebase-messaging-sw.js`) que vive en `public/` y maneja notifs en background.
- **VAPID key** (Voluntary Application Server Identification) — par de claves que Firebase exige para identificar al servidor que envía.
- **Notification API** del navegador para pedir permiso.

Es un flujo completamente paralelo al de Capacitor — comparten Firebase pero no comparten código cliente.

---

## 1. Generar VAPID keys

El archivo `generate-vapid-keys.js` en la raíz del repo es un stub. Hay que arreglarlo o ir directo por Firebase Console:

**Opción A — Firebase Console (recomendado):**

1. Project Settings → tab "Cloud Messaging" → "Web configuration" → **"Web push certificates"**.
2. Click **"Generate key pair"**.
3. Copiar la clave pública que aparece (formato base64 URL-safe).
4. Guardar como `VAPID_PUBLIC_KEY` en `environment.ts` (o en una env var si build lo soporta).

> La privada nunca sale de Firebase — el backend tampoco la necesita porque firebase-admin SDK la maneja internamente.

**Opción B — generar localmente** (fix del stub):

```js
// generate-vapid-keys.js
const webpush = require("web-push");
const keys = webpush.generateVAPIDKeys();
console.log("Public key:", keys.publicKey);
console.log("Private key:", keys.privateKey);
```

Esta opción solo aplica si NO usas Firebase como transport (ej. backend Node con `web-push` directo). Como Soyzen usa firebase-admin, ir por opción A.

---

## 2. Crear el Service Worker

Archivo: `src/firebase-messaging-sw.js` (debe quedar accesible en raíz al hacer build → ver `angular.json` "assets").

```js
// firebase-messaging-sw.js
importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js",
);
importScripts(
  "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js",
);

firebase.initializeApp({
  apiKey: "AIzaSyCe5fbNPYCU27A5D_X82BmyGKfdVYC5vV4",
  authDomain: "andromeda-soyzen.firebaseapp.com",
  projectId: "andromeda-soyzen",
  storageBucket: "andromeda-soyzen.firebasestorage.app",
  messagingSenderId: "730963416229",
  appId: "1:730963416229:web:6b11104df4d3962766a94c",
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const { title, body } = payload.notification ?? {};
  self.registration.showNotification(title ?? "Soyzen", {
    body: body ?? "",
    icon: "/assets/icons/icon-192x192.png",
    data: payload.data,
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const route = event.notification.data?.route;
  if (route) {
    event.waitUntil(clients.openWindow(route));
  }
});
```

> Versiones de firebase scripts deben coincidir con la del `package.json` (hoy `10.14.1`).

---

## 3. Configurar `angular.json`

Para que el SW se copie al `dist/` al build:

```json
"assets": [
  "src/firebase-messaging-sw.js",
  // ...resto de assets existentes
]
```

---

## 4. Conflicto con Angular Service Worker (PWA)

El repo ya tiene `@angular/service-worker` registrado (`app.config.ts` con `ServiceWorkerModule.register('ngsw-worker.js')`). **No se puede registrar dos service workers en el mismo scope** — uno gana.

Opciones:

**A. Scope distinto**: registrar `firebase-messaging-sw.js` con scope `/firebase-cloud-messaging-push-scope` y dejar Angular SW en `/`. Funciona pero firebase intercepta solo en su scope.

```ts
const registration = await navigator.serviceWorker.register(
  "/firebase-messaging-sw.js",
  { scope: "/firebase-cloud-messaging-push-scope" },
);
getMessaging().getToken({ vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
```

**B. Fusionar**: usar `ngsw-config.json` para que el Angular SW también maneje FCM. Más complejo y frágil — preferir A.

---

## 5. Cliente Angular — pedir token y registrarlo

Extender `push-notification.service.ts` (o crear `push-notification-web.service.ts`) para el branch `Capacitor.getPlatform() === 'web'`:

```ts
import { initializeApp } from "firebase/app";
import { getMessaging, getToken, onMessage } from "firebase/messaging";
import { environment } from "../../environments/environment";

async function registerWebPush(devicesService: DevicesService) {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return;

  const app = initializeApp(environment.firebaseConfig);
  const messaging = getMessaging(app);

  const registration = await navigator.serviceWorker.register(
    "/firebase-messaging-sw.js",
  );

  const token = await getToken(messaging, {
    vapidKey: environment.vapidPublicKey,
    serviceWorkerRegistration: registration,
  });

  if (!token) return;

  devicesService.register({ token, platform: "web" }).subscribe();

  onMessage(messaging, (payload) => {
    // Foreground messages — el SW solo dispara en background
    console.log("Foreground push:", payload);
  });
}
```

Llamar desde el branch `web` de `initialize()` después de que el usuario está logueado.

---

## 6. Permisos del navegador

A diferencia de móvil, web no tiene "API de permiso unificada". Cada navegador maneja:

- **Chrome/Edge**: prompt nativo al llamar `Notification.requestPermission()`.
- **Firefox**: similar, pero hay setting "no preguntar más" que mata el flow.
- **Safari macOS**: requiere HTTPS y soporta Web Push desde macOS 13 (Ventura). En iOS Safari soporta desde 16.4 y solo si la PWA fue **añadida a la pantalla de inicio**.

> Safari iOS: el usuario debe instalar la PWA antes de poder recibir push. Si la abre en el navegador normal, no funciona.

---

## 7. HTTPS obligatorio

Service workers solo funcionan en `https://` o `http://localhost`. En staging/prod cualquier dominio sin TLS válido **rompe push completo sin error visible**.

---

## 8. Validación final

- [ ] VAPID public key en `environment.ts` / `environment.production.ts`.
- [ ] `firebase-messaging-sw.js` accesible en `https://soyzen.com/firebase-messaging-sw.js`.
- [ ] Token web aparece en BD con `platform = 'web'`.
- [ ] Notificación enviada desde backend llega:
  - En foreground → `onMessage` callback.
  - En background → `onBackgroundMessage` muestra la noti del SO.
- [ ] Click en la noti abre el deep link de `data.route`.

---

## Referencias

- [Firebase Web Push Setup](https://firebase.google.com/docs/cloud-messaging/js/client)
- [Web Push Notifications — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Push_API)
- [Safari Web Push (iOS 16.4+)](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
