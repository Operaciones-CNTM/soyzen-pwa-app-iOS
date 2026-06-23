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
  // Backend sends data-only messages to web (no top-level `notification`)
  // so the SW renders exactly one notification with full control. Fallback
  // to `payload.notification` for back-compat with manual test sends.
  const data = payload.data ?? {};
  const title = data.title ?? payload.notification?.title ?? "Soyzen";
  const body = data.body ?? payload.notification?.body ?? "";

  self.registration.showNotification(title, {
    body,
    icon: "/assets/icons/icon-192x192.png",
    badge: "/assets/icons/icon-72x72.png",
    data,
  });
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const route = event.notification.data?.route;
  const targetUrl = route ? new URL(route, self.location.origin).href : "/";

  event.waitUntil(
    (async () => {
      const windowClients = await clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      // If a tab on our origin is already open, postMessage the route.
      // The Angular app listens on navigator.serviceWorker and runs
      // Router.navigateByUrl — no full reload.
      //
      // We avoid client.navigate() AND client.focus() because this SW is
      // registered on a narrow scope (/firebase-cloud-messaging-push-scope)
      // — the Angular app at / is controlled by ngsw-worker.js. Calling
      // navigate/focus on a client we don't control throws
      // "not the client's active service worker".
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin)) {
          client.postMessage({
            type: "SOYZEN_PUSH_CLICK",
            route: route ?? "/",
          });
          // Best-effort focus. If the SW scope restriction blocks it,
          // the notification click itself usually brings the browser
          // forward already. Swallow the error.
          try {
            await client.focus();
          } catch (err) {
            /* scope restriction — ignore */
          }
          return;
        }
      }

      // No tab open: open a fresh one at the target URL.
      return clients.openWindow(targetUrl);
    })(),
  );
});
