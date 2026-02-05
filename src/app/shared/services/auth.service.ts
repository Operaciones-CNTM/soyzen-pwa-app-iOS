import { HttpClient, HttpHeaders, HttpParams } from "@angular/common/http";
import { Injectable, computed, inject, signal } from "@angular/core";
import { environment } from "../../../environments/environment";
import { catchError, tap, throwError } from "rxjs";
import { UserAuth } from "@interfaces/user-request.interface";
import { Router } from "@angular/router";
import { Post } from "@interfaces/post";
import { MatSnackBar } from "@angular/material/snack-bar";
import { OperatorEnum } from "@shared/enums/operators.enums";
import { AuthSocialDto } from "@interfaces/auth-social.dto";
import { UrlParamManagerService } from "../../services/url-param-manager.service";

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
  private token = localStorage.getItem("token");
  private _user = signal<any>(null);
  private readonly urlParamManagerService = inject(UrlParamManagerService);

  #authData = signal<AuthServiceData>({
    loading: false,
    userAuth: null,
    role: null,
    notifications: [],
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
        role: localStorage.getItem("role"),
      }));
  }

  login(data: any) {
    this.#authData.update((value) => ({ ...value, loading: true }));
    return this.http.post<UserAuth>(`${this.urlApi}/auth/login`, data).pipe(
      tap((data: UserAuth) => {
        this.#authData.update((value) => ({
          ...value,
          userAuth: data,
          loading: false,
          role: data.tier.name,
        }));
        if (data?.tier?.name != "guest") {
          localStorage.setItem("token", data.token);
        }

        localStorage.setItem("name", data.firstname);
        localStorage.setItem("programSlug", data.programSlug);
        localStorage.setItem("email", data.email);
        localStorage.setItem(
          "hasCompletedOnboarding",
          data.hasCompletedOnboarding.toString()
        );
        if (data.phone && data.email.includes(data.phone)) {
          localStorage.setItem("phone", data.phone);
        }
        localStorage.setItem("role", data?.tier?.name);

        localStorage.setItem("userId", data.id.toString());

        this.clearOnboardingStorage();
      })
    );
  }

  loginSocial(data: AuthSocialDto) {
    this.#authData.update((value) => ({ ...value, loading: true }));
    return this.http.post<UserAuth>(`${this.urlApi}/auth/social`, data).pipe(
      tap((data: UserAuth) => {
        this.#authData.update((value) => ({
          ...value,
          userAuth: data,
          loading: false,
          role: data.tier.name,
        }));
        if (data?.tier?.name != "guest") {
          localStorage.setItem("token", data.token);
        }

        localStorage.setItem("name", data.firstname);
        localStorage.setItem("programSlug", data.programSlug);
        localStorage.setItem("email", data.email);
        localStorage.setItem(
          "hasCompletedOnboarding",
          data.hasCompletedOnboarding.toString()
        );
        if (data.phone && data.email.includes(data.phone)) {
          localStorage.setItem("phone", data.phone);
        }
        localStorage.setItem("role", data?.tier?.name);
        localStorage.setItem("userId", data.id.toString());

        this.clearOnboardingStorage();
      })
    );
  }

  logout() {
    // Limpiar localStorage
    localStorage.clear();

    // Establecer rol de invitado
    localStorage.setItem("role", "guest");

    // Actualizar estado de autenticación
    this.updateAuthState();

    // Redirigir a la página de login
    this.router.navigate(["/home"]);
  }

  signup(data: any) {
    this.#authData.update((value) => ({ ...value, loading: true }));
    data = { ...data };
    const promotion = this.urlParamManagerService.bp;

    if (promotion) {
      data = { ...data, promotion };
    }
    return this.http.post<UserAuth>(`${this.urlApi}/users`, data).pipe(
      tap(() => {
        this.#authData.update((value) => ({ ...value, loading: false }));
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
            localStorage.clear();
            // window.open(`${data.link}`, "_blank");
            this.router.navigate(["/home"]);
            localStorage.setItem("role", "guest");
            this.updateAuthState(); // Actualizar el estado de autenticación
          } else {
            if (data.error === false) {
              this._snackBar.open(data.message, "", {
                duration: 6000,
                horizontalPosition: "left",
                verticalPosition: "bottom",
                panelClass: "snack-green",
              });
              localStorage.clear();
              this.router.navigate(["/"]);
              localStorage.setItem("role", "guest");
              this.updateAuthState(); // Actualizar el estado de autenticación
            } else {
              this._snackBar.open(data.message, "", {
                duration: 6000,
                horizontalPosition: "left",
                verticalPosition: "bottom",
                panelClass: "snack-red",
              });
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

  finalLoading() {
    this.#authData.update((data) => ({ ...data, loading: false }));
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

  isUnLock(item: Post) {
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
    this.#authData.update((value) => ({ ...value, loading: true }));
    data = { ...data };
    return this.http.patch<any>(`${this.urlApi}/users/${id}`, data).pipe(
      tap(() => {
        this.#authData.update((value) => ({ ...value, loading: false }));
      })
    );
  }

  signupOnboarding(data: any) {
    this.#authData.update((value) => ({ ...value, loading: true }));
    data = { ...data };
    const promotion = this.urlParamManagerService.bp;

    if (promotion) {
      data = { ...data, promotion };
    }
    return this.http
      .post<UserAuth>(`${this.urlApi}/users/onboarding`, data)
      .pipe(
        tap(() => {
          this.#authData.update((value) => ({ ...value, loading: false }));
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
        tap((user) => this._user.set(user)),
        catchError((error) => {
          console.error("Error al consultar al usuario:", error);
          this._user.set(null);
          return throwError(() => error);
        })
      );
  }

  resetpass(data: any) {
    this.#authData.update((value) => ({ ...value, loading: true }));
    data = { ...data };
    return this.http
      .post<any>(`${this.urlApi}/users/reset-password`, data)
      .pipe(
        tap(() => {
          this.#authData.update((value) => ({ ...value, loading: false }));
        })
      );
  }

  resetPassword(data: any) {
    this.#authData.update((value) => ({ ...value, loading: true }));
    data = { ...data };
    return this.http.put<any>(`${this.urlApi}/users/reset-password`, data).pipe(
      tap(() => {
        this.#authData.update((value) => ({ ...value, loading: false }));
      })
    );
  }

  validateResetToken(token: string) {
    return this.http.get<any>(`${this.urlApi}/users/reset-password/validate`, {
      params: { token },
    });
  }

  validateEmail(email: string) {
    return this.http.post<{ isValid: boolean; isExist: boolean }>(
      `${this.urlApi}/users/validate-email`,
      { email }
    );
  }

  stripeSubscription(data: any, countryCode: string) {
    const params = new HttpParams().append("country", countryCode);
    this.#authData.update((value) => ({ ...value, loading: true }));
    const promotion = this.urlParamManagerService.bp;

    if (promotion) {
      data = { ...data, promotion };
    }

    return this.http
      .post<any>(`${this.urlApi}/users/suscription/stripe`, data, { params })
      .pipe(
        tap({
          next: () => {
            this.#authData.update((value) => ({ ...value, loading: false }));
          },
          error: () => {
            this.#authData.update((value) => ({ ...value, loading: false }));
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

  // Método para actualizar el estado de autenticación
  updateAuthState() {
    // Actualizar el estado de autenticación con valores predeterminados
    this.#authData.update((value) => ({
      ...value,
      userAuth: null,
      role: "guest",
      notifications: [],
    }));
  }

  getUserInfo() {
    const token = localStorage.getItem("token");
    if (!token) return null;

    return this.http.get<any>(`${this.urlApi}/auth/user`).pipe(
      tap({
        next: (response) => {
          if (response && response.tier) {
            // Actualizar el rol en localStorage con el tier recibido
            localStorage.setItem("role", response.tier.name);

            // Actualizar el estado de autenticación con los datos del usuario
            this.#authData.update((value) => ({
              ...value,
              userAuth: response,
              role: response.tier.name,
            }));
          }
        },
        error: (err) => {
          console.error("Error obteniendo información del usuario:", err);
        },
      })
    );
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
    localStorage.removeItem("hasCompletedOnboarding");
    this.clearOnboardingStorage();
  }

  clearOnboardingStorage(): void {
    localStorage.removeItem("soyzen_onboarding_session");
    localStorage.removeItem("soyzen_onboarding_id");
  }
}
