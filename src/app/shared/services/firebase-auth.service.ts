import { Injectable, inject } from "@angular/core";
import {
  Auth,
  GoogleAuthProvider,
  FacebookAuthProvider,
  UserCredential,
  signOut,
  User,
  onAuthStateChanged,
  signInWithPopup,
} from "@angular/fire/auth";
import { BehaviorSubject, Observable, firstValueFrom } from "rxjs";
import { AuthSocialDto } from "@interfaces/auth-social.dto";
import { AuthService } from "./auth.service";
import { Router } from "@angular/router";
import { Capacitor, type PluginListenerHandle } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";
import { environment } from "../../../environments/environment";
import { UserAuth } from "@interfaces/user-request.interface";
import {
  NATIVE_GOOGLE_AUTH_CALLBACK_URL,
  NATIVE_GOOGLE_BRIDGE_QUERY,
} from "@shared/utils/native-google-auth.constants";

@Injectable({
  providedIn: "root",
})
export class FirebaseAuthService {
  private auth = inject(Auth);
  private authService = inject(AuthService);
  private router = inject(Router);

  private currentUserSubject: BehaviorSubject<User | null> =
    new BehaviorSubject<User | null>(null);
  public currentUser: Observable<User | null> =
    this.currentUserSubject.asObservable();

  constructor() {
    onAuthStateChanged(this.auth, (user) => {
      this.currentUserSubject.next(user);
    });
  }

  async loginWithGoogle(): Promise<UserCredential> {
    const provider = new GoogleAuthProvider();
    provider.addScope("profile");
    provider.addScope("email");
    return signInWithPopup(this.auth, provider);
  }

  async loginWithFacebook(): Promise<UserCredential> {
    const provider = new FacebookAuthProvider();
    provider.addScope("email");
    provider.addScope("public_profile");
    return signInWithPopup(this.auth, provider);
  }

  getCurrentUser(): User | null {
    return this.auth.currentUser;
  }

  async getUserToken(): Promise<string | null> {
    const user = this.auth.currentUser;
    if (user) {
      return await user.getIdToken();
    }
    return null;
  }

  async logoutFirebase(): Promise<void> {
    return signOut(this.auth);
  }

  isFirebaseAuthenticated(): boolean {
    return !!this.auth.currentUser;
  }

  private isUserCancellation(error: any): boolean {
    const cancellationCodes = [
      "auth/popup-closed-by-user",
      "auth/cancelled-popup-request",
      "auth/popup-blocked",
      "auth/user-cancelled",
    ];
    return (
      cancellationCodes.includes(error?.code) ||
      error?.message?.includes("popup was closed") ||
      error?.message?.includes("User cancelled") ||
      error?.message?.includes("cancelled")
    );
  }

  /**
   * Google login entry point.
   * Native Capacitor (iOS WKWebView) cannot complete Firebase popups — use
   * the hosted web bridge + deep link instead.
   */
  async authenticateWithGoogle(): Promise<void> {
    if (Capacitor.isNativePlatform()) {
      await this.authenticateWithGoogleNativeBridge();
      return;
    }
    await this.authenticateWithGoogleWeb();
    await this.router.navigate(["/home"]);
  }

  /**
   * Used by `/auth/native-google` inside Safari / SFSafariViewController.
   * Returns the SoyZen session so the bridge can deep-link back to the app.
   */
  async authenticateWithGoogleForBridge(): Promise<UserAuth> {
    return this.authenticateWithGoogleWeb();
  }

  private async authenticateWithGoogleWeb(): Promise<UserAuth> {
    try {
      const result = await this.loginWithGoogle();
      const user = result.user;
      const userData: AuthSocialDto = {
        firstname: user.displayName?.split(" ")[0] || "",
        lastname: user.displayName?.split(" ").slice(1).join(" ") || "",
        email: user.email || "",
        uuidSocialGoogle: user.uid,
        uuidSocialFacebook: "",
        avatar: user.photoURL || "",
      };
      return await this.authenticateWithBackend(userData);
    } catch (error: any) {
      console.error("Error en autenticación con Google:", error);
      if (this.isUserCancellation(error)) {
        throw new Error("USER_CANCELLED");
      }
      throw error;
    }
  }

  private async authenticateWithGoogleNativeBridge(): Promise<void> {
    const webAppUrl = environment.webAppUrl;
    if (!webAppUrl) {
      throw new Error(
        "webAppUrl no configurada: no se puede abrir el puente de Google",
      );
    }
    const bridgeUrl = `${webAppUrl.replace(/\/$/, "")}/auth/native-google?${NATIVE_GOOGLE_BRIDGE_QUERY}=1`;
    let settled = false;
    let urlListener: PluginListenerHandle | undefined;
    let finishedListener: PluginListenerHandle | undefined;
    let cancelTimer: ReturnType<typeof setTimeout> | undefined;

    const cleanup = async (): Promise<void> => {
      if (cancelTimer) {
        clearTimeout(cancelTimer);
        cancelTimer = undefined;
      }
      await urlListener?.remove();
      await finishedListener?.remove();
      try {
        await Browser.close();
      } catch {
        // Browser may already be closed after deep link.
      }
    };

    return new Promise<void>((resolve, reject) => {
      const settle = async (
        action: () => void | Promise<void>,
      ): Promise<void> => {
        if (settled) {
          return;
        }
        settled = true;
        await cleanup();
        await action();
      };

      void (async () => {
        try {
          urlListener = await App.addListener("appUrlOpen", ({ url }) => {
            if (!url.startsWith(NATIVE_GOOGLE_AUTH_CALLBACK_URL)) {
              return;
            }
            void settle(async () => {
              try {
                const session = this.parseNativeGoogleCallback(url);
                this.authService.updateAllAuthData(session);
                await this.router.navigate(["/home"]);
                resolve();
              } catch (error) {
                reject(error);
              }
            });
          });

          finishedListener = await Browser.addListener(
            "browserFinished",
            () => {
              cancelTimer = setTimeout(() => {
                void settle(() => {
                  reject(new Error("USER_CANCELLED"));
                });
              }, 700);
            },
          );

          await Browser.open({
            url: bridgeUrl,
            presentationStyle: "popover",
          });
        } catch (error) {
          await settle(() => {
            reject(error);
          });
        }
      })();
    });
  }

  private parseNativeGoogleCallback(url: string): UserAuth {
    const query = this.extractQueryParams(url);
    if (query["error"] === "cancelled") {
      throw new Error("USER_CANCELLED");
    }
    if (query["error"]) {
      throw new Error("GOOGLE_AUTH_FAILED");
    }
    if (!query["data"]) {
      throw new Error("GOOGLE_AUTH_MISSING_PAYLOAD");
    }
    const json = decodeURIComponent(
      escape(atob(decodeURIComponent(query["data"]))),
    );
    return JSON.parse(json) as UserAuth;
  }

  private extractQueryParams(url: string): Record<string, string> {
    const queryIndex = url.indexOf("?");
    if (queryIndex < 0) {
      return {};
    }
    const params = new URLSearchParams(url.slice(queryIndex + 1));
    const result: Record<string, string> = {};
    params.forEach((value, key) => {
      result[key] = value;
    });
    return result;
  }

  async authenticateWithFacebook(): Promise<void> {
    try {
      const result = await this.loginWithFacebook();
      const user = result.user;
      const userData: AuthSocialDto = {
        firstname: user.displayName?.split(" ")[0] || "",
        lastname: user.displayName?.split(" ").slice(1).join(" ") || "",
        email: user.email || "",
        uuidSocialGoogle: "",
        uuidSocialFacebook: user.uid,
        avatar: user.photoURL || "",
      };
      await this.authenticateWithBackend(userData);
      this.router.navigate(["/home"]);
    } catch (error: any) {
      console.error("Error en autenticación con Facebook:", error);
      if (this.isUserCancellation(error)) {
        throw new Error("USER_CANCELLED");
      }
      throw error;
    }
  }

  private async authenticateWithBackend(
    userData: AuthSocialDto,
  ): Promise<UserAuth> {
    return firstValueFrom(this.authService.loginSocial(userData));
  }
}
