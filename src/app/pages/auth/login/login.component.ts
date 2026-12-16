import { CommonModule } from "@angular/common";
import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatDividerModule } from "@angular/material/divider";
import { MatIconModule } from "@angular/material/icon";
import { Router, RouterModule } from "@angular/router";
import { AuthService } from "@services/auth.service";
import { MatSelectModule } from "@angular/material/select";
import { MatInputModule } from "@angular/material/input";
import { MatFormFieldModule } from "@angular/material/form-field";
import { OnlyNumberDirective } from "@shared/directives/only-number.directive";
import { ModalService } from "@shared/services/modal.service";
import { FirebaseAuthService } from "@shared/services/firebase-auth.service";
import { LocationService } from "@shared/services/location.service";
import {
  COUNTRIES,
  COUNTRIES_BY_VALUE,
} from "@shared/constants/countries.const";
import { SnackbarService } from "@shared/services/snackbar.service";
import { LanguageSwitcherComponent } from "@shared/components/language-switcher/language-switcher.component";
import { BreakpointObserver } from "@angular/cdk/layout";
import { toSignal } from "@angular/core/rxjs-interop";
import { map } from "rxjs";
import { clearLocalStorageKeepingLanguage } from "@shared/utils/clear-storage-keeping-language";

enum TypeLogin {
  email,
  movistar,
  digitel,
  bitel,
}

enum Country {
  venezuela,
  peru,
}

@Component({
  selector: "app-login",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    ReactiveFormsModule,
    MatDividerModule,
    RouterModule,
    MatSelectModule,
    MatInputModule,
    MatFormFieldModule,
    OnlyNumberDirective,
    LanguageSwitcherComponent,
  ],
  templateUrl: "./login.component.html",
  styleUrls: ["./login.component.scss", "./login-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class LoginComponent implements OnInit, AfterViewChecked {
  private readonly snackbarService = inject(SnackbarService);
  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private firebaseAuthService = inject(FirebaseAuthService);
  private locationService = inject(LocationService);
  private cdr = inject(ChangeDetectorRef);
  private modalService = inject(ModalService);
  authData = this.authService.authData;
  passwordVisible = false;
  typeLogin = signal<TypeLogin>(TypeLogin.email);
  typesLogin = TypeLogin;
  selectedCountry = signal<Country>(Country.venezuela);
  countries = Country;
  countriesList = COUNTRIES;
  codePhoneList = signal<any[]>([]);
  phoneNotRegisteredError = signal<boolean>(false);
  phoneInvalidError = signal<boolean>(false);
  phoneMessageError = signal<string>("");
  // Variables para loading de botones sociales
  googleLoading = false;
  facebookLoading = false;
  form = this.formBuilder.group({
    email: [null, [Validators.required, Validators.email]],
    password: [null, Validators.required],
  });

  formNumber = this.formBuilder.group({
    code: [""],
    phone: [null, [Validators.required]],
  });

  selectedOperator: TypeLogin | null = null;

  /** Mismo corte que login-mobile.component.scss. */
  readonly isMobile = toSignal(
    inject(BreakpointObserver)
      .observe("(width < 540px), (max-device-width: 540px)")
      .pipe(map((state) => state.matches)),
    { initialValue: false }
  );

  constructor() {
    // Detectar país automáticamente
    this.detectCountry();
  }

  ngOnInit(): void {
    this.formNumber.get("phone")?.valueChanges.subscribe(() => {
      this.clearBackendErrors();
    });

    this.formNumber.get("code")?.valueChanges.subscribe(() => {
      this.clearBackendErrors();
    });

    this.form.valueChanges.subscribe(() => {
      const emailControl = this.form.get("email");
      const passwordControl = this.form.get("password");

      if (emailControl?.hasError("invalidCredentials")) {
        emailControl.updateValueAndValidity({ emitEvent: false });
      }
      if (passwordControl?.hasError("invalidCredentials")) {
        passwordControl.updateValueAndValidity({ emitEvent: false });
      }
    });
  }

  ngAfterViewChecked(): void {
    // Solo actualizamos los códigos disponibles, no forzamos valores
    this.updatePhoneCodes();
  }

  private clearBackendErrors(): void {
    this.phoneNotRegisteredError.set(false);
    this.phoneInvalidError.set(false);
    this.phoneMessageError.set("");
  }

  get emailFormHasError() {
    return (
      this.getTypeError("email", "required") ||
      this.getTypeError("password", "required") ||
      this.getTypeError("email", "email") ||
      this.getTypeError("email", "invalidCredentials")
    );
  }

  get numberFormHasError() {
    return (
      this.getNumberFormError("phone", "minlength") ||
      this.getNumberFormError("phone", "required") ||
      this.phoneNotRegisteredError() ||
      this.phoneInvalidError() ||
      this.phoneMessageError()
    );
  }

  // Método para obtener el mensaje de error prioritario (solo uno a la vez)
  get phoneErrorMessage(): {
    hasError: boolean;
    message: string;
    icon: string;
  } {
    // Prioridad 1: Errores de validación del formulario (más importante)
    if (this.getNumberFormError("phone", "required")) {
      return {
        hasError: true,
        message: "Campo requerido.",
        icon: "error_outline",
      };
    }

    if (this.getNumberFormError("phone", "minlength")) {
      const minLength =
        this.selectedCountry() === Country.venezuela ? "7" : "9";
      return {
        hasError: true,
        message: `La longitud mínima es ${minLength}.`,
        icon: "error_outline",
      };
    }

    // Prioridad 2: Errores del backend (solo si no hay errores de validación)
    if (this.phoneNotRegisteredError()) {
      return {
        hasError: true,
        message: "Número de teléfono no registrado",
        icon: "error_outline",
      };
    }

    if (this.phoneInvalidError()) {
      return {
        hasError: true,
        message: "Número de teléfono inválido",
        icon: "error_outline",
      };
    }

    if (this.phoneMessageError()) {
      return {
        hasError: true,
        message: this.phoneMessageError(),
        icon: "error_outline",
      };
    }

    // Sin errores
    return {
      hasError: false,
      message: "",
      icon: "",
    };
  }

  get iconMovistar(): string {
    return this.selectedOperator === TypeLogin.movistar
      ? "movistar-icon"
      : "movistar-outline-icon";
  }

  get iconDigitel(): string {
    return this.selectedOperator === TypeLogin.digitel
      ? "digitel-icon"
      : "digitel-outline-icon";
  }

  get iconBitel(): string {
    return this.selectedOperator === TypeLogin.bitel
      ? "bitel-icon"
      : "bitel-outline-icon";
  }

  get colorMovistarBtn(): string {
    return this.selectedOperator === TypeLogin.movistar ? "white" : "";
  }

  get colorDigitelBtn(): string {
    return this.selectedOperator === TypeLogin.digitel ? "white" : "";
  }

  get colorBitelBtn(): string {
    return this.selectedOperator === TypeLogin.bitel ? "" : "";
  }

  openBottomSheet(): void {
    this.modalService.openTermsAndConditions({
      panelClass: "custom-terms-modal",
    });
  }

  login() {
    if (this.typeLogin() == this.typesLogin.email) {
      if (this.form.invalid) {
        this.form.markAllAsTouched();
        return;
      }

      this.authService.login(this.form.value).subscribe({
        next: (response) => {
          if (response.active) {
            this.router.navigate(["/home"]);
            const dataLogin: any = {
              Name: [response.firstname, response.lastname]
                .filter(Boolean)
                .join(" "),
              Identity: response.id,
              Email: response.email,
            };

            if (response.phone) {
              dataLogin.Phone = `+${response.phone}`;
            }
          } else {
            this.snackbarService.error("Usuario Inactivo");
            clearLocalStorageKeepingLanguage();
          }
        },
        error: (err) => {
          this.authService.finalLoading();
          const error = err?.error ?? err;
          const status = err?.status ?? error?.statusCode;

          if (status === 401 || error?.statusCode === 401) {
            this.form.get("email")?.setErrors({ invalidCredentials: true });
            this.form.get("password")?.setErrors({ invalidCredentials: true });
            this.form.markAllAsTouched();
            return;
          }

          console.error(error);
          const rawMessage = String(err?.message ?? error?.message ?? "");
          const networkHint =
            status === 0 || /load failed|failed to fetch/i.test(rawMessage)
              ? ` Red iOS: ${rawMessage || "Load failed"}`
              : "";
          this.snackbarService.error(
            `Ha ocurrido un error inesperado, por favor intente más tarde.${networkHint}`
          );
          return;
        },
        complete: () => {
          this.authService.finalLoading();
        },
      });
    } else {
      // Resetear errores de teléfono al intentar login
      this.phoneNotRegisteredError.set(false);
      this.phoneInvalidError.set(false);
      this.phoneMessageError.set("");
      if (this.formNumber.invalid) {
        this.formNumber.markAllAsTouched();
        return;
      }

      const phoneNumber =
        this.selectedCountry() === Country.venezuela
          ? `${this.getCountryPrefix()}${this.formNumber.value.code}${
              this.formNumber.value.phone
            }`
          : `${this.getCountryPrefix()}${this.formNumber.value.phone}`;

      this.authService
        .login({
          phoneNumber: phoneNumber,
        })
        .subscribe({
          next: (response) => {
            this.router.navigate(["/home"]);
            const dataLogin: any = {
              Name: [response.firstname, response.lastname]
                .filter(Boolean)
                .join(" "),
              Identity: response.id,
              Email: response.email,
            };

            if (response.phone) {
              dataLogin.Phone = `+${response.phone}`;
            }
          },
          error: ({ error }) => {
            this.authService.finalLoading();

            // Resetear estados de error previos
            this.phoneNotRegisteredError.set(false);
            this.phoneInvalidError.set(false);

            // Verificar tipo de error
            if (error?.message === "Número de teléfono no registrado") {
              this.phoneNotRegisteredError.set(true);
            } else if (error?.message === "Número de teléfono inválido") {
              this.phoneInvalidError.set(true);
            } else {
              this.phoneMessageError.set(error?.message);
            }
          },
          complete: () => {
            this.authService.finalLoading();
          },
        });
    }
  }

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }

  onCountryChange(country: Country) {
    this.selectedCountry.set(country);

    // Si estamos en login por operadora, resetear a email para que el usuario
    // vea las nuevas operadoras disponibles según el país
    if (this.typeLogin() !== TypeLogin.email) {
      this.setTypeLogin(TypeLogin.email);
    }

    // Actualizamos los códigos de teléfono según el país y operador actual
    this.updatePhoneCodes();
    // Configurar validaciones según el país
    this.updateFormValidations();
  }

  private updatePhoneCodes() {
    const isVenezuela = this.selectedCountry() === Country.venezuela;
    const currentType = this.typeLogin();

    if (currentType === TypeLogin.movistar) {
      if (isVenezuela) {
        this.codePhoneList.set([
          { code: "0414", value: "414" },
          { code: "0424", value: "424" },
        ]);
      } else {
        // Perú - No necesita códigos adicionales
        this.codePhoneList.set([]);
      }
    } else if (currentType === TypeLogin.digitel) {
      if (isVenezuela) {
        this.codePhoneList.set([
          { code: "0412", value: "412" },
          { code: "0422", value: "422" },
        ]);
      } else {
        // Perú - No necesita códigos adicionales
        this.codePhoneList.set([]);
      }
    }

    // Solo resetear el valor si no hay un valor seleccionado o si cambiamos de operador
    const currentCodeValue = this.formNumber.get("code")?.value;
    if (!currentCodeValue || this.selectedOperator !== currentType) {
      this.formNumber.get("code")?.setValue("");
    }
  }

  private updateFormValidations() {
    const isVenezuela = this.selectedCountry() === Country.venezuela;
    const phoneControl = this.formNumber.get("phone");
    const codeControl = this.formNumber.get("code");

    if (isVenezuela) {
      // Venezuela: requiere código y teléfono de 7 dígitos
      codeControl?.setValidators([Validators.required]);
      phoneControl?.setValidators([
        Validators.required,
        Validators.minLength(7),
      ]);
    } else {
      // Perú: solo teléfono de 9 dígitos, sin código
      codeControl?.clearValidators();
      phoneControl?.setValidators([
        Validators.required,
        Validators.minLength(9),
      ]);
    }

    codeControl?.updateValueAndValidity();
    phoneControl?.updateValueAndValidity();
  }

  private getCountryPrefix(): string {
    return this.selectedCountry() === Country.venezuela ? "58" : "51";
  }

  getSelectedCountryFlag(): string {
    const countryValue =
      this.selectedCountry() === Country.venezuela ? "venezuela" : "peru";
    return (
      COUNTRIES_BY_VALUE[countryValue]?.flag ||
      "/assets/images/bandera_venezuela.svg"
    );
  }

  getSelectedCountryName(): string {
    const countryValue =
      this.selectedCountry() === Country.venezuela ? "venezuela" : "peru";
    return COUNTRIES_BY_VALUE[countryValue]?.name || "Venezuela";
  }

  getSelectedCountryPrefix(): string {
    const countryValue =
      this.selectedCountry() === Country.venezuela ? "venezuela" : "peru";
    return COUNTRIES_BY_VALUE[countryValue]?.prefix || "+58";
  }

  private detectCountry(): void {
    if (this.locationService.isGeoLocationEnabled) {
      this.locationService.checkLocation().subscribe({
        next: (locationData) => {
          if (locationData.countryCode === "VE") {
            this.selectedCountry.set(Country.venezuela);
          } else if (locationData.countryCode === "PE") {
            this.selectedCountry.set(Country.peru);
          } else {
            // Si no es Venezuela ni Perú, mantener Venezuela como default
            this.selectedCountry.set(Country.venezuela);
          }
          // Configurar validaciones según el país detectado
          this.updateFormValidations();
        },
        error: (error) => {
          console.error("Error detectando país:", error);
          // En caso de error, mantener Venezuela como default
          this.selectedCountry.set(Country.venezuela);
          this.updateFormValidations();
        },
      });
    } else {
      // Si la geolocalización está deshabilitada, usar Venezuela por defecto
      this.selectedCountry.set(Country.venezuela);
      this.updateFormValidations();
    }
  }

  setTypeLogin(type: TypeLogin) {
    // Si ya estamos en el mismo tipo, no hacemos nada más
    if (type === this.typeLogin()) {
      return;
    }

    // Guardamos el operador seleccionado
    this.selectedOperator = type;

    // Establecemos el tipo de login
    this.typeLogin.set(type);

    // Configuramos los prefijos usando el método centralizado
    if (type === TypeLogin.movistar || type === TypeLogin.digitel) {
      this.updatePhoneCodes();

      // Establecer valor inicial solo al cambiar de operador
      setTimeout(() => {
        if (type === TypeLogin.movistar) {
          this.formNumber.get("code")?.setValue("414");
        } else if (type === TypeLogin.digitel) {
          this.formNumber.get("code")?.setValue("412");
        }
      }, 0);
    } else {
      this.selectedOperator = null;
      this.formNumber.reset();
    }
  }

  getTypeError(field: any, type: any) {
    return (
      this.form.get(field)?.invalid &&
      this.form.get(field)?.touched &&
      this.form.get(field)?.hasError(type)
    );
  }

  getInputError(field: any) {
    return this.form.get(field)?.invalid && this.form.get(field)?.touched;
  }

  getInputNumberError(field: any) {
    return (
      this.formNumber.get(field)?.invalid && this.formNumber.get(field)?.touched
    );
  }

  getNumberFormError(field: any, type: any) {
    return (
      this.formNumber.get(field)?.invalid &&
      this.formNumber.get(field)?.touched &&
      this.formNumber.get(field)?.hasError(type)
    );
  }

  // Método para iniciar sesión con Google
  async signInWithGoogle(): Promise<void> {
    this.googleLoading = true;
    this.cdr.markForCheck();
    try {
      await this.firebaseAuthService.authenticateWithGoogle();
    } catch (error: any) {
      if (error?.message !== "USER_CANCELLED") {
        console.error("Error en autenticación con Google:", error);
        this.snackbarService.error(
          this.googleAuthErrorMessage(error, "Error al iniciar sesión con Google"),
        );
      }
    } finally {
      this.googleLoading = false;
      this.cdr.markForCheck();
    }
  }

  private googleAuthErrorMessage(error: { message?: string }, fallback: string): string {
    const message = error?.message || "";
    if (!message || message.includes("Http failure")) {
      return fallback;
    }
    return message;
  }

  // Método para iniciar sesión con Facebook
  async signInWithFacebook(): Promise<void> {
    this.facebookLoading = true;
    this.cdr.markForCheck();
    try {
      await this.firebaseAuthService.authenticateWithFacebook();
    } catch (error: any) {
      if (error?.message !== "USER_CANCELLED") {
        console.error("Error en autenticación con Facebook:", error);
        this.snackbarService.error("Error al iniciar sesión con Facebook");
      }
    } finally {
      this.facebookLoading = false;
      this.cdr.markForCheck();
    }
  }
}
