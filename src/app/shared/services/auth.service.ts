import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { Injectable, computed, inject, signal } from "@angular/core";
import { environment } from "../../../environments/environment";
import {
  Observable,
  catchError,
  finalize,
  shareReplay,
  tap,
  throwError,
} from "rxjs";
import { UserAuth } from "@interfaces/user-request.interface";
import { Router } from "@angular/router";
import { Post, PostSummary } from "@interfaces/post";
import { MatSnackBar } from "@angular/material/snack-bar";
import { OperatorEnum } from "@shared/enums/operators.enums";
import { AuthSocialDto } from "@interfaces/auth-social.dto";
import { UrlParamManagerService } from "../../services/url-param-manager.service";
import { GamificationService } from "@shared/services/gamification.service";
import { PushNotificationService } from "../../services/push-notification.service";
import {
  SHOW_ACCOUNT_DELETED_SNACKBAR_KEY,
} from "@shared/services/snackbar.service";
import { UserLanguageSyncService } from "@shared/services/user-language-sync.service";
import { clearLocalStorageKeepingLanguage } from "@shared/utils/clear-storage-keeping-language";

export enum Roles {
  GUEST = "guest",
  SUBSCRIBE = "subscribe",
  REGISTER = "register",
}

export interface AuthServiceData {
  loading: boolean;
  userAuth: UserAuth | null;
  role: string | null;
  notifications: Notification[];
  hasCompletedOnboarding: boolean;
}

export interface LinkServiceData {
  link: any;
}

@Injectable({
  providedIn: "root",
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private urlApi = environment.apiUrl;
  private _snackBar = inject(MatSnackBar);
  private pushService = inject(PushNotificationService);
  private token = localStorage.getItem("token");
  private userInfoRequest$: Observable<any> | null = null;
  private _user = signal<any>(null);
  private readonly urlParamManagerService = inject(UrlParamManagerService);
  private readonly gamificationService = inject(GamificationService);
  private readonly userLanguageSync = inject(UserLanguageSyncService);

  #authData = signal<AuthServiceData>({
    loading: false,
    userAuth: null,
    role: null,
    notifications: [],
    hasCompletedOnboarding: false,
  });

  #linkData = signal<LinkServiceData>({
    link: [],
  });

  #resumenData = signal<any>(null);
  #resumenData2 = signal<any>(null); // Nueva señal para almacenar el resumen

  public authData = computed(() => this.#authData());
  public linkData = computed(() => this.#linkData());
  public resumenData = computed(() => this.#resumenData());
  public resumenData2 = computed(() => this.#resumenData2()); // Computed para acceder al resumen
  public isTokenExpired = signal(false);

  constructor() {
    !this.#authData().role &&
      this.#authData.update((value) => ({
        ...value,
        role: localStorage.getItem("role") ?? "guest",
      }));
  }

  startLoading(): void {
    this.#authData.update((value) => ({ ...value, loading: true }));
  }

  finalLoading(): void {
    this.#authData.update((value) => ({ ...value, loading: false }));
  }

  // Actualizar el estado de autenticación con valores predeterminados
  updateInitialAuthState() {
    this.#authData.update((value) => ({
      ...value,
      userAuth: null,
      role: "guest",
      notifications: [],
      hasCompletedOnboarding: false,
    }));
    this.gamificationService.clearState();
  }

  updateAuthState(data: UserAuth) {
    this.#authData.update((value) => ({
      ...value,
      userAuth: data,
      loading: false,
      role: data.tier?.name ?? value.role,
      hasCompletedOnboarding: data.hasCompletedOnboarding,
    }));
  }
  private updateStoredToken(token?: string | null): void {
    if (!token) return;
    localStorage.setItem("token", token);
    this.token = token;
  }

  saveUserInLocalStorage(data: UserAuth) {
    if (data?.tier?.name != "guest") {
      this.updateStoredToken(data.token);
    }

    localStorage.setItem("name", data.firstname);
    localStorage.setItem("programSlug", data.programSlug);
    localStorage.setItem("email", data.email);
    if (data.phone && data.email.includes(data.phone)) {
      localStorage.setItem("phone", data.phone);
    }
    localStorage.setItem("role", data?.tier?.name);

    localStorage.setItem("userId", data.id.toString());
  }

  syncUserProfileState(updatedUser: Partial<UserAuth>): void {
    const currentState = this.#authData();
    const currentUser = currentState.userAuth;
    if (currentUser) {
      const mergedUser = { ...currentUser, ...updatedUser };
      this.#authData.update((value) => ({
        ...value,
        userAuth: mergedUser,
      }));
    }
    if (updatedUser.firstname !== undefined) {
      localStorage.setItem("name", updatedUser.firstname ?? "");
    }
    if (updatedUser.email !== undefined) {
      localStorage.setItem("email", updatedUser.email ?? "");
    }
    if (updatedUser.phone !== undefined) {
      if (updatedUser.phone) {
        localStorage.setItem("phone", updatedUser.phone);
      } else {
        localStorage.removeItem("phone");
      }
    }
  }

  updateAllAuthData(data: UserAuth) {
    this.clearOnboardingStorage();
    this.updateAuthState(data);
    this.saveUserInLocalStorage(data);
    this.userLanguageSync.syncFromUser(data);
    if (data?.tier?.name !== "guest") {
      setTimeout(() => this.pushService.getUserToken(), 0);
    }
  }

  login(data: any) {
    this.startLoading();
    return this.http.post<UserAuth>(`${this.urlApi}/auth/login`, data).pipe(
      finalize(() => this.finalLoading()),
      tap((data: UserAuth) => {
        this.updateAllAuthData(data);
      })
    );
  }

  /**
   * Auto-login by phone number (Digitel HE header flow).
   * Calls login but only persists session when tier is subscribe.
   * When silent is true, failures are ignored so the user stays on screen.
   */
  userLogin(
    phoneNumber: string,
    silent = false,
    callbacks?: { onError?: () => void }
  ): void {
    if (this.isAuthenticated() && this.isSubscribed()) {
      return;
    }
    if (!silent) {
      this.startLoading();
    }
    this.http
      .post<UserAuth>(`${this.urlApi}/auth/login`, { phoneNumber })
      .pipe(
        finalize(() => {
          if (!silent) {
            this.finalLoading();
          }
        }),
      )
      .subscribe({
        next: (data: UserAuth) => {
          if (data?.tier?.name === Roles.SUBSCRIBE) {
            this.updateAllAuthData(data);
          }
        },
        error: (err) => {
          callbacks?.onError?.();
          if (!silent) {
            console.error("[AuthService] userLogin failed:", err);
          }
        },
      });
  }

  loginSocial(data: AuthSocialDto) {
    this.startLoading();
    return this.http.post<UserAuth>(`${this.urlApi}/auth/social`, data).pipe(
      finalize(() => this.finalLoading()),
      tap((data: UserAuth) => {
        this.updateAllAuthData(data);
      })
    );
  }

  loginWithPhoneNumber(phoneNumber: string | null) {
    this.startLoading();
    const userId = localStorage.getItem("userId");
    return this.http
      .post<any>(`${this.urlApi}/users/addphonenumber`, {
        phoneNumber,
        userId,
      })
      .pipe(
        finalize(() => this.finalLoading()),
        tap((response: any) => {
          if (response) {
            this.updateAllAuthData(response.data);
          }
        })
      );
  }

  logout() {
    // Unregister FCM token while the JWT is still in localStorage so the
    // DELETE /devices/:token request can authenticate.
    this.pushService.unregisterCurrentDevice();
    clearLocalStorageKeepingLanguage();
    localStorage.setItem("role", "guest");
    this.resetInMemoryAuthState();
    this.updateInitialAuthState();
    this.router.navigate(["/home"]);
  }

  logoutAfterAccountDeletion(): void {
    clearLocalStorageKeepingLanguage();
    sessionStorage.clear();
    this.resetInMemoryAuthState();
    localStorage.setItem("role", "guest");
    this.updateInitialAuthState();
    sessionStorage.setItem(SHOW_ACCOUNT_DELETED_SNACKBAR_KEY, "1");
    this.router.navigate(["/home"]);
  }

  private resetInMemoryAuthState(): void {
    this.token = null;
    this.userInfoRequest$ = null;
    this._user.set(null);
    this.#resumenData.set(null);
    this.#resumenData2.set(null);
  }

  signup(data: any) {
    this.startLoading();
    data = { ...data };
    const promotion = this.urlParamManagerService.bp;

    if (promotion) {
      data = { ...data, promotion };
    }

    return this.http.post<UserAuth>(`${this.urlApi}/users`, data).pipe(
      finalize(() => this.finalLoading()),
      tap((value) => {
        this.updateAllAuthData(value);
      })
    );
  }

  getNotification() {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    return this.http
      .get<any>(`${this.urlApi}/notifications/user/${userId}`)
      .subscribe((data) => {
        this.#authData.update((value) => ({
          ...value,
          notifications: data.filter((data: any) => !data.read && data),
        }));
      });
  }

  getCancelar() {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    return this.http.get<any>(`${this.urlApi}/auth/cancelacion`).pipe(
      tap({
        next: (data) => {
          if (
            data.operator == OperatorEnum.DIGITEL ||
            data.operator == OperatorEnum.MOVISTAR
          ) {
            clearLocalStorageKeepingLanguage();
            // window.open(`${data.link}`, "_blank");
            this.router.navigate(["/home"]);
            localStorage.setItem("role", "guest");
            this.updateInitialAuthState(); // Actualizar el estado de autenticación
          } else {
            // Stripe (y otros no-operadora): éxito si error===false o success===true
            const isCancelSuccess =
              data?.error === false || data?.success === true;
            if (isCancelSuccess) {
              this._snackBar.open(
                data.message || "Tu suscripción ha sido cancelada",
                "",
                {
                  duration: 6000,
                  horizontalPosition: "left",
                  verticalPosition: "bottom",
                  panelClass: "snack-green",
                }
              );
              clearLocalStorageKeepingLanguage();
              this.router.navigate(["/"]);
              localStorage.setItem("role", "guest");
              this.updateInitialAuthState(); // Actualizar el estado de autenticación
            } else {
              this._snackBar.open(
                data.message || "No se pudo cancelar la suscripción",
                "",
                {
                  duration: 6000,
                  horizontalPosition: "left",
                  verticalPosition: "bottom",
                  panelClass: "snack-red",
                }
              );
            }
          }
        },
        error: (error) => {
          if (error.status === 500) {
            this._snackBar.open(
              "Error al procesar la solicitud. Por favor, intente nuevamente.",
              "",
              {
                duration: 6000,
                horizontalPosition: "left",
                verticalPosition: "bottom",
                panelClass: "snack-red",
              }
            );
          } else {
            this._snackBar.open("Ha ocurrido un error inesperado", "", {
              duration: 6000,
              horizontalPosition: "left",
              verticalPosition: "bottom",
              panelClass: "snack-red",
            });
          }
        },
      })
    );
  }

  clearNotification() {
    const headers = new HttpHeaders({
      "Content-Type": "application/json",
      Authorization: `Bearer ${this.token}`,
    });
    this.#authData.update((data) => ({ ...data, notifications: [] }));
    this.http
      .get<any>(`${this.urlApi}/notifications/read/all/user`, {
        headers: headers,
      })
      .subscribe();
  }

  isUnLock(item: Post | PostSummary) {
    const rol = localStorage.getItem("role");
    const tier = item.tier?.name ?? item.tier;
    return (
      tier == Roles.GUEST ||
      (tier == Roles.REGISTER && rol != Roles.GUEST) ||
      (tier == Roles.SUBSCRIBE && rol == Roles.SUBSCRIBE)
    );
  }

  getResumen(uuidtoken: string) {
    return this.http
      .get<any>(`${this.urlApi}/guest/resume/bytoken/${uuidtoken}`)
      .pipe(
        tap({
          next: (resumen) => {
            this.#resumenData.set(resumen.content);
            this.#resumenData2.set(resumen.title); // Actualizar la señal con el contenido del resumen
          },
          error: (err) => {
            console.error("Error fetching resumen:", err);
            this.finalLoading();
          },
        })
      );
  }

  update(id: any, data: any) {
    this.startLoading();
    data = { ...data };
    return this.http.patch<any>(`${this.urlApi}/users/${id}`, data).pipe(
      tap(() => {
        this.finalLoading();
      })
    );
  }

  signupOnboarding(data: any) {
    this.startLoading();
    data = { ...data };
    const promotion = this.urlParamManagerService.bp;

    if (promotion) {
      data = { ...data, promotion };
    }
    return this.http
      .post<UserAuth>(`${this.urlApi}/users/onboarding`, data)
      .pipe(
        tap(() => {
          this.finalLoading();
        })
      );
  }

  get user(): any {
    return this._user();
  }

  getUser() {
    const userId = localStorage.getItem("userId");
    if (!userId) return;

    const token = localStorage.getItem("token");
    const headers = new HttpHeaders({
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    });

    return this.http
      .get<any>(`${this.urlApi}/users/${userId}`, { headers })
      .pipe(
        tap((user) => {
          this._user.set(user);
          this.userLanguageSync.syncFromUser(user);
        }),
        catchError((error) => {
          console.error("Error al consultar al usuario:", error);
          this._user.set(null);
          return throwError(() => error);
        })
      );
  }

  resetpass(data: any) {
    this.startLoading();
    data = { ...data };
    return this.http
      .post<any>(`${this.urlApi}/users/reset-password`, data)
      .pipe(
        tap(() => {
          this.finalLoading();
        })
      );
  }

  resetPassword(data: any) {
    this.startLoading();
    data = { ...data };
    return this.http.put<any>(`${this.urlApi}/users/reset-password`, data).pipe(
      tap(() => {
        this.finalLoading();
      })
    );
  }

  validateResetToken(token: string) {
    return this.http.get<any>(`${this.urlApi}/users/reset-password/validate`, {
      params: { token },
    });
  }

  validateEmail(email: string) {
    this.startLoading();
    return this.http
      .post<{ isValid: boolean; isExist: boolean }>(
        `${this.urlApi}/users/validate-email`,
        { email }
      )
      .pipe(
        tap(() => {
          this.finalLoading();
        })
      );
  }

  resetPasswordResend(data: { token: string; isOnboarding?: boolean }) {
    this.startLoading();
    return this.http
      .post<any>(`${this.urlApi}/users/reset-password/resend`, data)
      .pipe(
        tap(() => {
          this.finalLoading();
        })
      );
  }

  stripeSubscription(data: any, countryCode: string) {
    const params = new HttpParams().append("country", countryCode);
    this.startLoading();
    const promotion = this.urlParamManagerService.bp;

    if (promotion) {
      data = { ...data, promotion };
    }

    return this.http
      .post<any>(`${this.urlApi}/users/suscription/stripe`, data, { params })
      .pipe(
        tap({
          next: () => {
            this.finalLoading();
          },
          error: () => {
            this.finalLoading();
          },
        })
      );
  }

  getOperatorDetail(operator: string) {
    return this.http.get<any>(`${this.urlApi}/operators/${operator}/detail`);
  }

  userSubscription(operator: string, data: any) {
    // Verificar si hay un token en localStorage y agregarlo a la cabecera
    const authToken = localStorage.getItem("token");
    const promotion = this.urlParamManagerService.bp;

    if (promotion) {
      data = { ...data, promotion };
    }

    if (authToken) {
      // Si hay token, agregar la cabecera de autorización
      const headers = new HttpHeaders({
        Authorization: `Bearer ${authToken}`,
        "Content-Type": "application/json",
      });

      return this.http.post<any>(
        `${this.urlApi}/users/suscription/${operator}`,
        data,
        { headers }
      );
    } else {
      // Si no hay token, hacer la petición normal
      return this.http.post<any>(
        `${this.urlApi}/users/suscription/${operator}`,
        data
      );
    }
  }

  getUserInfo() {
    const token = localStorage.getItem("token");
    if (!token) return null;
    if (this.userInfoRequest$) {
      return this.userInfoRequest$;
    }

    this.userInfoRequest$ = this.http.get<any>(`${this.urlApi}/auth/user`).pipe(
      tap({
        next: (response) => {
          // Respuesta de una sesión ya cerrada (logout, otro usuario): no debe
          // restaurar su token, rol ni estado sobre la sesión actual.
          if (localStorage.getItem("token") !== token) return;
          // El backend solo envía token cuando cambió el tier.
          // Si viene, debemos reemplazar el token local por el nuevo.
          if (response?.token) {
            this.updateStoredToken(response.token);
          }
          if (response && response.tier) {
            // Actualizar el rol en localStorage con el tier recibido
            localStorage.setItem("role", response.tier.name);

            // Actualizar el estado de autenticación con los datos del usuario
            this.updateAuthState(response);
            this.userLanguageSync.syncFromUser(response);
          }
        },
        error: (err) => {
          console.error("Error obteniendo información del usuario:", err);
        },
      }),
      finalize(() => {
        this.userInfoRequest$ = null;
      }),
      shareReplay(1)
    );

    return this.userInfoRequest$;
  }

  // Métodos para compatibilidad con biblioteca-details
  userData() {
    return this.authData().userAuth;
  }

  getProfile() {
    return this.getUser();
  }

  receiveMAil(formData: any, resourceId: number, id: number) {
    const token = localStorage.getItem("token");
    const headers = token
      ? new HttpHeaders({
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        })
      : undefined;

    const data = {
      ...formData,
      id,
    };

    return this.http.post<any>(
      `${this.urlApi}/posts/shared/${resourceId}`,
      data,
      { headers }
    );
  }

  isDigitel() {
    const phone = this.userData()?.phone;

    return (
      phone &&
      this.userData()?.subscription_source === "operadora" &&
      (phone.startsWith("58412") || phone.startsWith("58422"))
    );
  }

  isMovistar() {
    const phone = this.userData()?.phone;

    return (
      phone &&
      this.userData()?.subscription_source === "operadora" &&
      (phone.startsWith("58414") || phone.startsWith("58424"))
    );
  }

  isBitel() {
    const phone = this.userData()?.phone;

    return (
      phone &&
      this.userData()?.subscription_source === "operadora" &&
      phone.startsWith("51")
    );
  }

  isAuthenticated() {
    const token = localStorage.getItem("token");
    return !!token;
  }

  isSubscribed() {
    const role = localStorage.getItem("role")?.toLowerCase();
    return role === Roles.SUBSCRIBE;
  }

  isRegistered() {
    const role = localStorage.getItem("role")?.toLowerCase();
    return role === Roles.REGISTER;
  }

  isGuest() {
    const role = localStorage.getItem("role")?.toLowerCase();
    return role === Roles.GUEST;
  }

  setGuestRoleAndClearLocalStorage(): void {
    localStorage.setItem("role", "guest");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("email");
    localStorage.removeItem("token");
    localStorage.removeItem("userId");
    localStorage.removeItem("userSignIn");
    localStorage.removeItem("name");
    this.clearOnboardingStorage();
  }

  clearOnboardingStorage(): void {
    localStorage.removeItem("soyzen_onboarding_session");
    localStorage.removeItem("soyzen_onboarding_id");
  }
}
