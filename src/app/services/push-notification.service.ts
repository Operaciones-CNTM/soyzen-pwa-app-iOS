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

@Injectable({
  providedIn: "root",
})
export class PushNotificationService {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);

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

    await PushNotifications.register();
  }

  private addListeners() {
    PushNotifications.addListener("registration", (token: Token) => {
      console.log(
        "[PushNotificationService] Push registration success, token:",
        token.value,
      );
      // TODO: Save token to backend or service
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
              smallIcon: "fcm_push_icon",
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
