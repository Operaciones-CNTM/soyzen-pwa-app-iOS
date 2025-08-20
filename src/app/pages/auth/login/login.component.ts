import { CommonModule } from "@angular/common";
import {
  AfterViewChecked,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  signal,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatDividerModule } from "@angular/material/divider";
import { MatIconModule } from "@angular/material/icon";
import { MatBottomSheet } from "@angular/material/bottom-sheet";
import { Router, RouterModule } from "@angular/router";
import { AuthService } from "@services/auth.service";
import { MatSelectModule } from "@angular/material/select";
import { MatInputModule } from "@angular/material/input";
import { MatFormFieldModule } from "@angular/material/form-field";
import { OnlyNumberDirective } from "@shared/directives/only-number.directive";
import { MatSnackBar } from "@angular/material/snack-bar";
import { ClevertapService } from "@shared/services/clevertap.service";
import { ModalService } from "@shared/services/modal.service";
import { FirebaseAuthService } from "@shared/services/firebase-auth.service";
enum TypeLogin {
  email,
  movistar,
  digitel,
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
  ],
  templateUrl: "./login.component.html",
  styleUrls: ["./login.component.scss", "./login-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class LoginComponent implements AfterViewChecked {
  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private firebaseAuthService = inject(FirebaseAuthService);
  private cdr = inject(ChangeDetectorRef);
  public authData = this.authService.authData;
  private _snackBar = inject(MatSnackBar);
  private modalService = inject(ModalService);
  passwordVisible = false;
  public typeLogin = signal<TypeLogin>(TypeLogin.email);
  public typesLogin = TypeLogin;
  public codePhoneList = signal<any[]>([]);
  public errorType = signal<number | null>(null);
  clevertapService = inject(ClevertapService);

  // Variables para loading de botones sociales
  googleLoading = false;
  facebookLoading = false;
  public form = this.formBuilder.group({
    email: [null, [Validators.required, Validators.email]],
    password: [null, Validators.required],
  });

  public formNumber = this.formBuilder.group({
    code: ["", [Validators.required]],
    phone: [null, [Validators.required, Validators.minLength(7)]],
  });

  private _bottomSheet = inject(MatBottomSheet);

  selectedOperator: TypeLogin | null = null;
  private formInitialized = false;

  constructor() {
    // Inicializar el formulario con valores predeterminados
    this.formNumber = this.formBuilder.group({
      code: ["", [Validators.required]],
      phone: [null, [Validators.required, Validators.minLength(7)]],
    });
  }

  ngAfterViewChecked(): void {
    // Solo establecemos el valor del código si hemos cambiado de operador
    // y el código aún no ha sido establecido
    if (this.selectedOperator && !this.formInitialized) {
      if (this.selectedOperator === TypeLogin.movistar) {
        this.formNumber.get("code")?.setValue("414");
        this.formInitialized = true;
      } else if (this.selectedOperator === TypeLogin.digitel) {
        this.formNumber.get("code")?.setValue("412");
        this.formInitialized = true;
      }
    }
  }

  get emailFormHasError() {
    return this.getTypeError('email', 'required') ||
            this.getTypeError('password', 'required') ||
            this.getTypeError('email', 'email') ||
            this.errorType() === 1  || this.errorType() === 2;
  }

  get numberFormHasError() {
    return this.getNumberFormError('phone', 'minlength') ||
            this.getNumberFormError('phone', 'required');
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

  get colorMovistarBtn(): string {
    return this.selectedOperator === TypeLogin.movistar ? "white" : "";
  }

  get colorDigitelBtn(): string {
    return this.selectedOperator === TypeLogin.digitel ? "white" : "";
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
              Name:
                response.name ?? `${response.firstname} ${response.lastname}`,
              Identity: response.id,
              Email: response.email,
            };

            if (response.phone) {
              dataLogin.Phone = `+${response.phone}`;
            }

            this.clevertapService.sendEventLogin(dataLogin);

            const dataClevertap = {
              timestamp: new Date(),
              user_id: response.email,
              device_type: this.clevertapService.detectDevice(),
              user_subscription: response.tier.name ?? "",
            };

            this.clevertapService.sendEvent("Login", dataClevertap);
          } else {
            this._snackBar.open("Usuario Inactivo", "", {
              duration: 6000,
              horizontalPosition: "left",
              verticalPosition: "bottom",
              panelClass: "snack-red",
            });
            localStorage.clear();
          }
        },
        error: ({ error }) => {
          this.authService.finalLoading();

          if (!error?.message) {
            this.errorType.set(1);
            return;
          }

          (error.message == "Invalid email" ||
            error.message == "User not found") &&
            this.errorType.set(1);
          error.message == "Invalid credentials" && this.errorType.set(2);
        },
        complete: () => {
          this.authService.finalLoading();
        },
      });
    } else {
      if (this.formNumber.invalid) {
        this.formNumber.markAllAsTouched();
        return;
      }

      this.authService
        .login({
          phoneNumber: `58${this.formNumber.value.code}${this.formNumber.value.phone}`,
        })
        .subscribe({
          next: (response) => {
            this.router.navigate(["/home"]);
            const dataLogin: any = {
              Name:
                response.name ?? `${response.firstname} ${response.lastname}`,
              Identity: response.id,
              Email: response.email,
            };

            if (response.phone) {
              dataLogin.Phone = `+${response.phone}`;
            }

            this.clevertapService.sendEventLogin(dataLogin);

            const dataClevertap = {
              timestamp: new Date(),
              user_id: response.phone,
              device_type: this.clevertapService.detectDevice(),
              user_subscription: response.tier.name ?? "",
            };

            this.clevertapService.sendEvent("Login", dataClevertap);
          },
          error: ({ error }) => {
            this.authService.finalLoading();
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

  setTypeLogin(type: TypeLogin) {
    // Si ya estamos en el mismo tipo, no hacemos nada más
    if (type === this.typeLogin()) {
      return;
    }

    // Reseteamos el flag para que se vuelva a inicializar
    this.formInitialized = false;
    // Guardamos el operador seleccionado para usarlo en ngAfterViewChecked
    this.selectedOperator = type;

    // Establecemos el tipo de login
    this.typeLogin.set(type);

    // Configuramos los prefijos según el operador
    if (type == TypeLogin.movistar) {
      this.codePhoneList.set([
        { code: "0414", value: "414" },
        { code: "0424", value: "424" },
      ]);
    } else if (type == TypeLogin.digitel) {
      this.codePhoneList.set([
        { code: "0412", value: "412" },
        { code: "0422", value: "422" },
      ]);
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
    try {
      this.googleLoading = true;
      await this.firebaseAuthService.authenticateWithGoogle();
      this.googleLoading = false;
    } catch (error: any) {
      this.googleLoading = false;
      this.cdr.detectChanges(); // Forzar actualización de la vista

      // Si el usuario canceló, no mostrar mensaje de error
      if (error?.message === "USER_CANCELLED") {
        return;
      }

      console.error("Error en autenticación con Google:", error);
      this._snackBar.open("Error al iniciar sesión con Google", "", {
        duration: 5000,
        horizontalPosition: "left",
        verticalPosition: "bottom",
        panelClass: "snack-red",
      });
    }
  }

  // Método para iniciar sesión con Facebook
  async signInWithFacebook(): Promise<void> {
    try {
      this.facebookLoading = true;
      await this.firebaseAuthService.authenticateWithFacebook();
      this.facebookLoading = false;
    } catch (error: any) {
      this.facebookLoading = false;
      this.cdr.detectChanges(); // Forzar actualización de la vista

      // Si el usuario canceló, no mostrar mensaje de error
      if (error?.message === "USER_CANCELLED") {
        return;
      }

      console.error("Error en autenticación con Facebook:", error);
      this._snackBar.open("Error al iniciar sesión con Facebook", "", {
        duration: 5000,
        horizontalPosition: "left",
        verticalPosition: "bottom",
        panelClass: "snack-red",
      });
    }
  }
}
