import { Injectable, NgZone, inject } from "@angular/core";
import { Router } from "@angular/router";
import { Capacitor } from "@capacitor/core";
import {
  PushNotifications,
  Token,
  ActionPerformed,
  PushNotificationSchema,
} from "@capacitor/push-notifications";
import { LocalNotifications } from "@capacitor/local-notifications";
import {
  DevicePlatform,
  DevicesService,
} from "../shared/services/devices.service";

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
   * Initializes push notification listeners.
   * Best to call this on app startup.
   */
  async initialize() {
    if (Capacitor.getPlatform() === "web") {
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
      console.log(
        "[PushNotificationService] Push notifications are not supported on web.",
      );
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

    console.log("[PushNotificationService] Calling register()...");
    await PushNotifications.register();
    console.log("[PushNotificationService] register() returned");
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
    console.log(
      "[PushNotificationService] POST device-token apiUrl=",
      this.devicesService.apiUrlForDebug,
      "origin=",
      typeof window !== "undefined" ? window.location.origin : "n/a",
      "platform=",
      platform,
      "tokenPreview=",
      token.slice(0, 12) + "...",
    );
    this.devicesService.register({ token, platform }).subscribe({
      next: () =>
        console.log(
          "[PushNotificationService] Token registered on backend",
        ),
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

  private addListeners() {
    PushNotifications.addListener("registration", (token: Token) => {
      console.log(
        "[PushNotificationService] Push registration success, token:",
        token.value,
      );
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
        console.log("Push recibida en foreground:", notification);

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
        console.log(
          "[PushNotificationService] Push action performed:",
          notification,
        );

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
