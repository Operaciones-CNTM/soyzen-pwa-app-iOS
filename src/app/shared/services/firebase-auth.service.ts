import { Injectable, inject } from "@angular/core";
import { HttpBackend, HttpClient, HttpErrorResponse } from "@angular/common/http";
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
import { Capacitor, registerPlugin } from "@capacitor/core";
import { environment } from "../../../environments/environment";
import { UserAuth } from "@interfaces/user-request.interface";
import { IOS_GOOGLE_CONTINUE_URI } from "@shared/utils/native-google-auth.constants";

interface GoogleAuthSessionPlugin {
  start(options: {
    url: string;
    callbackHost: string;
    callbackPath: string;
  }): Promise<{ url: string }>;
}

interface CreateAuthUriResponse {
  authUri: string;
  sessionId: string;
}

interface SignInWithIdpResponse {
  localId: string;
  email?: string;
  displayName?: string;
  photoUrl?: string;
  firstName?: string;
  lastName?: string;
  rawUserInfo?: string;
}

const GoogleAuthSession = registerPlugin<GoogleAuthSessionPlugin>(
  "GoogleAuthSession",
);

@Injectable({
  providedIn: "root",
})
export class FirebaseAuthService {
  private auth = inject(Auth);
  private authService = inject(AuthService);
  private router = inject(Router);
  private http = new HttpClient(inject(HttpBackend));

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
   * iOS cannot finish Firebase popups. A Safari-like sheet opens Google and
   * returns the authorization code from the Firebase auth handler.
   */
  async authenticateWithGoogle(): Promise<void> {
    if (Capacitor.getPlatform() === "ios") {
      await this.authenticateWithGoogleOnIos();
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

  private async authenticateWithGoogleOnIos(): Promise<void> {
    const continueUri = IOS_GOOGLE_CONTINUE_URI;
    const callback = new URL(continueUri);
    let authUri: CreateAuthUriResponse;
    try {
      authUri = await this.withTimeout(
        firstValueFrom(
          this.http.post<CreateAuthUriResponse>(
            `https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=${environment.firebaseConfig.apiKey}`,
            {
              providerId: "google.com",
              continueUri,
              oauthScope: "openid email profile",
            },
          ),
        ),
        15000,
        "GOOGLE_AUTH_URI_TIMEOUT",
      );
    } catch (error: unknown) {
      this.throwGoogleFailure(error);
    }
    if (!authUri.authUri || !authUri.sessionId) {
      throw new Error("No se pudo preparar el inicio de sesión con Google.");
    }
    let callbackUrl: string;
    try {
      const result = await GoogleAuthSession.start({
        url: authUri.authUri,
        callbackHost: callback.host,
        callbackPath: callback.pathname,
      });
      callbackUrl = result.url;
    } catch (error: unknown) {
      this.throwGoogleFailure(error);
    }
    const callbackResult = new URL(callbackUrl);
    const oauthError = this.readOAuthParam(callbackResult, "error");
    if (oauthError === "access_denied") {
      throw new Error("USER_CANCELLED");
    }
    if (oauthError) {
      throw new Error("Google rechazó el inicio de sesión.");
    }
    const code = this.readOAuthParam(callbackResult, "code");
    if (!code) {
      throw new Error("Google no devolvió la autorización.");
    }
    let profile: SignInWithIdpResponse;
    try {
      profile = await firstValueFrom(
        this.http.post<SignInWithIdpResponse>(
          `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${environment.firebaseConfig.apiKey}`,
          {
            requestUri: callbackUrl,
            sessionId: authUri.sessionId,
            returnSecureToken: true,
            returnIdpCredential: true,
          },
        ),
      );
    } catch (error: unknown) {
      console.error("Error al validar el código de Google:", error);
      throw new Error(this.googleValidationMessage(error));
    }
    const email = this.googleProfileEmail(profile);
    if (!email || !profile.localId) {
      throw new Error("Google no devolvió el correo de la cuenta.");
    }
    const displayName = profile.displayName || "";
    await this.authenticateWithBackend({
      firstname: profile.firstName || displayName.split(" ")[0] || "",
      lastname:
        profile.lastName || displayName.split(" ").slice(1).join(" ") || "",
      email,
      uuidSocialGoogle: profile.localId,
      uuidSocialFacebook: "",
      avatar: profile.photoUrl || "",
    });
    await this.router.navigate(["/home"]);
  }

  private withTimeout<T>(
    promise: Promise<T>,
    timeoutMs: number,
    timeoutMessage: string,
  ): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(timeoutMessage)), timeoutMs);
      promise.then(
        (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        (error: unknown) => {
          clearTimeout(timer);
          reject(error);
        },
      );
    });
  }

  private throwGoogleFailure(error: unknown): never {
    const message = this.readErrorMessage(error);
    if (message === "USER_CANCELLED") {
      throw new Error("USER_CANCELLED");
    }
    if (message === "GOOGLE_AUTH_URI_TIMEOUT") {
      throw new Error("Google tardó demasiado en responder. Intenta de nuevo.");
    }
    if (!message || message.includes("Http failure")) {
      throw new Error("No se pudo preparar el inicio de sesión con Google.");
    }
    throw new Error(message);
  }

  private readErrorMessage(error: unknown): string {
    if (typeof error === "string") {
      return error;
    }
    if (error instanceof Error) {
      return error.message;
    }
    const record = error as { message?: string; errorMessage?: string };
    return record?.message || record?.errorMessage || "";
  }

  private googleValidationMessage(error: unknown): string {
    const apiMessage = this.identityToolkitError(error);
    const code = apiMessage.split(":")[0]?.trim() || "";
    if (code && code.length < 80 && !code.includes(" ")) {
      return `No se pudo validar la cuenta de Google (${code}).`;
    }
    return "No se pudo validar la cuenta de Google.";
  }

  private identityToolkitError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { error?: { message?: string }; message?: string } | string;
      if (typeof body === "string") {
        return body;
      }
      return body?.error?.message || body?.message || error.message || "";
    }
    return this.readErrorMessage(error);
  }

  private googleProfileEmail(profile: SignInWithIdpResponse): string {
    if (profile.email) {
      return profile.email;
    }
    if (!profile.rawUserInfo) {
      return "";
    }
    try {
      const raw = JSON.parse(profile.rawUserInfo) as { email?: string };
      return raw.email || "";
    } catch {
      return "";
    }
  }

  private readOAuthParam(url: URL, name: string): string | null {
    const fromQuery = url.searchParams.get(name);
    if (fromQuery) {
      return fromQuery;
    }
    const hash = url.hash.startsWith("#") ? url.hash.slice(1) : url.hash;
    if (!hash) {
      return null;
    }
    return new URLSearchParams(hash).get(name);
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
