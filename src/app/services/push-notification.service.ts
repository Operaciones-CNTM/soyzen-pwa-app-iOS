import { Injectable, NgZone, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { Capacitor } from "@capacitor/core";
import {
  PushNotifications,
  Token,
  ActionPerformed,
  PushNotificationSchema,
} from "@capacitor/push-notifications";
import { LocalNotifications } from "@capacitor/local-notifications";
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getMessaging,
  getToken,
  onMessage,
  isSupported,
} from "firebase/messaging";
import {
  DevicePlatform,
  DevicesService,
} from "../shared/services/devices.service";
import { environment } from "../../environments/environment";

const FCM_SW_SCOPE = "/firebase-cloud-messaging-push-scope";
const FCM_SW_PATH = "/firebase-messaging-sw.js";

/** localStorage key used to skip auto re-prompt for N days after dismissal. */
const PUSH_PROMPT_DISMISS_KEY = "soyzen.push.prompt.dismissed_at";
const PUSH_PROMPT_DISMISS_DAYS = 7;

/**
 * UI state for the in-app custom permission prompt.
 *  - hidden      → nothing to show (granted/unsupported/already-dismissed).
 *  - pre-prompt  → show our custom "enable notifications" modal before the
 *                  native browser prompt. Native prompt fires only after the
 *                  user accepts here.
 *  - instructions → permission is "denied" at browser level. Native prompt
 *                  can no longer fire; show instructions to re-enable.
 */
export type PushPromptState = "hidden" | "pre-prompt" | "instructions";

@Injectable({
  providedIn: "root",
})
export class PushNotificationService {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly devicesService = inject(DevicesService);

  /** Last token registered locally — kept so logout can call unregister. */
  private currentToken: string | null = null;

  /**
   * Guard against double-initialization. `initialize()` is invoked on every
   * login/app-start; without this flag, each call would register a NEW set of
   * Capacitor listeners on top of the previous ones, so a single FCM push
   * would fan out into N LocalNotifications (observed: 49+ duplicates).
   */
  private listenersBound = false;

  /** Same guard but for the web `onMessage` handler (different code path). */
  private webOnMessageBound = false;

  /** Top-level guard so initialize() is effectively a no-op after first call. */
  private initialized = false;

  /** Reactive prompt state consumed by <app-push-permission-prompt>. */
  readonly promptState = signal<PushPromptState>("hidden");

  /**
   * Initializes push notification listeners.
   * Best to call this on app startup.
   */
  async initialize() {
    if (this.initialized) return;
    this.initialized = true;

    if (Capacitor.getPlatform() === "web") {
      // Listen for "click on background notification" messages from the
      // firebase-messaging-sw.js service worker so we can navigate via
      // Angular Router without a page reload.
      this.wireWebSwClickListener();
      return;
    }

    if (Capacitor.getPlatform() === "android") {
      await PushNotifications.createChannel({
        id: "fcm_default_channel",
        name: "Default",
        description: "Canal por defecto para notificaciones",
        importance: 5, // 5 es la importancia máxima (mostrará el banner)
        visibility: 1,
        sound: "default",
      });
    }

    this.addListeners();
  }

  /**
   * Requests permissions and registers for push notifications.
   * This should be called when the user logs in or registers.
   */
  async getUserToken() {
    if (Capacitor.getPlatform() === "web") {
      await this.registerWebPush();
      return;
    }

    let permStatus = await PushNotifications.checkPermissions();

    if (permStatus.receive === "prompt") {
      permStatus = await PushNotifications.requestPermissions();
    }

    if (permStatus.receive !== "granted") {
      console.warn(
        "[PushNotificationService] Push notification permission not granted.",
      );
      return;
    }

    await PushNotifications.register();
  }

  /**
   * Call on logout to remove this device's token from the backend so it
   * stops receiving notifications meant for the previous user.
   */
  async unregisterCurrentDevice(): Promise<void> {
    if (!this.currentToken) return;
    const tokenToRemove = this.currentToken;
    this.currentToken = null;
    this.devicesService.unregister(tokenToRemove).subscribe({
      error: (err) =>
        console.warn(
          "[PushNotificationService] Failed to unregister token:",
          err,
        ),
    });
  }

  private saveTokenToBackend(token: string): void {
    const platform = Capacitor.getPlatform() as DevicePlatform;
    this.devicesService.register({ token, platform }).subscribe({
      error: (err) =>
        console.error(
          "[PushNotificationService] Failed to register token on backend:",
          "status=", err?.status,
          "message=", err?.message,
          "url=", err?.url,
          "body=", JSON.stringify(err?.error),
        ),
    });
  }

  /**
   * Web push entry-point called from the auth flow after login.
   * Decides what to do based on the current Notification permission:
   *   - granted     → register the token silently.
   *   - default     → fire the native browser prompt directly.
   *   - denied      → show the instructions modal (browser blocks re-asking).
   *   - unsupported → stay hidden, log.
   */
  private async registerWebPush(): Promise<void> {
    if (typeof window === "undefined" || typeof navigator === "undefined") {
      return;
    }

    if (!("serviceWorker" in navigator) || !("Notification" in window)) {
      console.warn(
        "[PushNotificationService] Web push not supported by this browser.",
      );
      this.promptState.set("hidden");
      return;
    }

    const supported = await isSupported().catch(() => false);
    if (!supported) {
      console.warn(
        "[PushNotificationService] Firebase messaging not supported here.",
      );
      this.promptState.set("hidden");
      return;
    }

    const permission = Notification.permission;

    if (permission === "granted") {
      await this.completeWebPushRegistration();
      return;
    }

    if (permission === "denied") {
      // Browser remembers denial — native prompt won't appear again.
      // Show instructions if we haven't nagged recently.
      if (this.shouldShowPrompt()) {
        this.promptState.set("instructions");
      }
      return;
    }

    // "default" — fire native browser prompt directly. If the user
    // dismisses or denies, the next login lands in the 'denied' branch.
    try {
      const result = await Notification.requestPermission();
      if (result === "granted") {
        await this.completeWebPushRegistration();
      } else if (result === "denied" && this.shouldShowPrompt()) {
        this.promptState.set("instructions");
      }
    } catch (err: any) {
      console.error(
        "[PushNotificationService] native prompt failed:",
        err?.message,
      );
    }
  }

  /**
   * Triggered when the user clicks "Activar" on the pre-prompt modal.
   * Fires the native permission request, then completes registration.
   */
  async enablePushFromPrompt(): Promise<void> {
    if (typeof window === "undefined" || !("Notification" in window)) return;

    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        this.promptState.set("hidden");
        await this.completeWebPushRegistration();
      } else if (permission === "denied") {
        this.promptState.set("instructions");
      } else {
        // "default" again (user closed the prompt without choosing).
        this.promptState.set("hidden");
        this.rememberDismissed();
      }
    } catch (err: any) {
      console.error(
        "[PushNotificationService] requestPermission failed:",
        err?.message,
      );
      this.promptState.set("hidden");
    }
  }

  /** Dismiss any open prompt and remember it for PUSH_PROMPT_DISMISS_DAYS. */
  dismissPushPrompt(): void {
    this.promptState.set("hidden");
    this.rememberDismissed();
  }

  /**
   * Actual Firebase getToken + SW + backend registration.
   * Called when permission is (or has just become) "granted".
   */
  private async completeWebPushRegistration(): Promise<void> {
    try {
      const app = getApps().length
        ? getApp()
        : initializeApp(environment.firebaseConfig);
      const messaging = getMessaging(app);

      const existing = await navigator.serviceWorker.getRegistration(
        FCM_SW_SCOPE,
      );
      const registration =
        existing ??
        (await navigator.serviceWorker.register(FCM_SW_PATH, {
          scope: FCM_SW_SCOPE,
        }));

      const token = await getToken(messaging, {
        vapidKey: environment.vapidPublicKey,
        serviceWorkerRegistration: registration,
      });

      if (!token) {
        console.warn(
          "[PushNotificationService] getToken returned empty token.",
        );
        return;
      }

      this.currentToken = token;
      this.saveTokenToBackend(token);

      // Idempotency: completeWebPushRegistration() can be called more than
      // once per session (re-login, re-prompt). Without this guard each call
      // would stack another onMessage handler → N duplicate notifications.
      if (!this.webOnMessageBound) {
        this.webOnMessageBound = true;
        onMessage(messaging, (payload) => {
          const data = payload.data as Record<string, string> | undefined;
          const title =
            data?.["title"] ?? payload.notification?.title ?? "Soyzen";
          const body = data?.["body"] ?? payload.notification?.body ?? "";

          if (
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            const notification = new Notification(title, {
              body,
              icon: "/assets/icons/icon-192x192.png",
              data,
            });
            // Foreground notifications go through this Notification instance,
            // NOT through the SW notificationclick listener. We have to wire
            // navigation ourselves.
            notification.onclick = (event) => {
              event.preventDefault();
              const route = data?.["route"];
              window.focus();
              notification.close();
              if (route) {
                this.zone.run(() => this.router.navigateByUrl(route));
              }
            };
          }
        });
      }
    } catch (err: any) {
      console.error(
        "[PushNotificationService] Web push registration failed:",
        err?.code,
        err?.message,
      );
    }
  }

  /**
   * Subscribes to `message` events on navigator.serviceWorker. The web SW
   * (`firebase-messaging-sw.js`) posts `{ type: 'SOYZEN_PUSH_CLICK', route }`
   * when a user clicks a background notification. We can't use client.navigate
   * because the SW lives on a narrow scope outside the Angular app's scope.
   */
  private wireWebSwClickListener(): void {
    if (
      typeof navigator === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }
    navigator.serviceWorker.addEventListener("message", (event) => {
      const msg = event.data as
        | { type?: string; route?: string }
        | undefined;
      if (msg?.type !== "SOYZEN_PUSH_CLICK") return;
      const route = msg.route ?? "/";
      this.zone.run(() => this.router.navigateByUrl(route));
    });
  }

  /** Returns true if no dismissal stored or it's older than the cooloff window. */
  private shouldShowPrompt(): boolean {
    if (typeof localStorage === "undefined") return true;
    const raw = localStorage.getItem(PUSH_PROMPT_DISMISS_KEY);
    if (!raw) return true;
    const dismissedAt = Number(raw);
    if (!Number.isFinite(dismissedAt)) return true;
    const ageDays = (Date.now() - dismissedAt) / (1000 * 60 * 60 * 24);
    return ageDays >= PUSH_PROMPT_DISMISS_DAYS;
  }

  private rememberDismissed(): void {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(PUSH_PROMPT_DISMISS_KEY, String(Date.now()));
  }

  private async addListeners(): Promise<void> {
    // Idempotency: bail if listeners already wired in this process. Without
    // this, every call to initialize() would stack ANOTHER set of listeners
    // on top of the previous ones (1 push → N duplicate notifications).
    if (this.listenersBound) return;
    this.listenersBound = true;

    // Defensive: clear any listeners left over from a previous Angular
    // bootstrap (e.g. hot-reload during development) before registering ours.
    await PushNotifications.removeAllListeners();

    PushNotifications.addListener("registration", (token: Token) => {
      this.currentToken = token.value;
      this.saveTokenToBackend(token.value);
    });

    PushNotifications.addListener("registrationError", (error: any) => {
      console.error(
        "[PushNotificationService] Error on registration:",
        JSON.stringify(error),
      );
    });

    PushNotifications.addListener(
      "pushNotificationReceived",
      (notification: PushNotificationSchema) => {
        // When the app is in background, Android already renders the system
        // tray notification from the FCM `notification` field. Re-scheduling
        // a LocalNotification here would duplicate it. So we only render
        // locally in foreground (Android does NOT render `notification` in
        // foreground by design; you opt in by showing it yourself).
        if (document.visibilityState !== "visible") return;

        LocalNotifications.schedule({
          notifications: [
            {
              title: notification.title || "",
              body: notification.body || "",
              id: new Date().getTime(),
              extra: notification.data,
              smallIcon: "ic_stat_soyzen",
              iconColor: "#004F49",
              largeBody: notification.body || "",
              summaryText: "SoyZen",
            },
          ],
        });
      },
    );

    PushNotifications.addListener(
      "pushNotificationActionPerformed",
      (notification: ActionPerformed) => {
        const data = notification.notification.data;
        if (data?.route) {
          this.zone.run(() => {
            setTimeout(() => {
              this.router.navigateByUrl(data.route);
            }, 500);
          });
        }
      },
    );
  }
}
