import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  signal,
} from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import { MatDividerModule } from "@angular/material/divider";
import { Router, RouterModule } from "@angular/router";
import { AuthService } from "@services/auth.service";
import { tap } from "rxjs";
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar";
import { MatBottomSheetModule } from "@angular/material/bottom-sheet";
import { ModalService } from "../../../shared/services/modal.service";
import { ClevertapService } from "@shared/services/clevertap.service";
import { FirebaseAuthService } from "@shared/services/firebase-auth.service";
import { OnboardingStateService } from "../../onboarding/services/onboarding-state.service";

@Component({
  selector: "app-signup",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    ReactiveFormsModule,
    MatDividerModule,
    RouterModule,
    MatSnackBarModule,
    MatBottomSheetModule,
  ],
  templateUrl: "./signup.component.html",
  styleUrls: ["./signup.component.scss", "./signup-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SignupComponent implements AfterViewInit {
  private clevertapService = inject(ClevertapService);
  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private firebaseAuthService = inject(FirebaseAuthService);
  private cdr = inject(ChangeDetectorRef);
  public errMessage = signal<string | null>(null);
  private _snackBar = inject(MatSnackBar);
  errorEmail: any;
  public authData = this.authService.authData;
  passwordVisible = false;
  // Variables para loading de botones sociales
  googleLoading = false;
  facebookLoading = false;
  public form = this.formBuilder.group({
    email: [null, [Validators.required, Validators.email]],
    firstname: [null, Validators.required],
    lastname: [null, Validators.required],
    password: [null, [Validators.required, Validators.minLength(6)]],
    name: [""],
    // Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).+$'),
  });
  private onboardingStateService = inject(OnboardingStateService);

  private modalService = inject(ModalService);

  ngAfterViewInit() {
    this.form.valueChanges
      .pipe(
        tap(() => {
          this.errMessage() && this.errMessage.set(null);
        })
      )
      .subscribe();
  }

  get formHasError() {
    return (
      this.getTypeError("email", "required") ||
      this.getTypeError("password", "required") ||
      this.getTypeError("firstname", "required") ||
      this.getTypeError("lastname", "required") ||
      this.getTypeError("email", "email") ||
      this.getTypeError("password", "maxlength") ||
      this.getTypeError("password", "minlength") ||
      (this.errMessage() && !this.errorEmail)
    );
  }

  openBottomSheet(): void {
    this.modalService.openTermsAndConditions({
      panelClass: "custom-terms-modal",
    });
  }

  signup() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.form.controls["name"].setValue(
      this.form.controls["firstname"].value +
        " " +
        this.form.controls["lastname"].value
    );
    this.authService.signup(this.form.value).subscribe({
      next: (value) => {
        // this._snackBar.open('Has sido registrado exitosamente.', '', {
        //   duration:5000,
        //   horizontalPosition: 'left',
        //   verticalPosition: 'bottom',
        // });

        localStorage.setItem(
          "name",
          JSON.parse(JSON.stringify(value)).firstname
        );
        localStorage.setItem("token", JSON.parse(JSON.stringify(value)).token);
        localStorage.setItem("email", JSON.parse(JSON.stringify(value)).email);
        this.onboardingStateService.hasCompletedOnboarding =
          value.hasCompletedOnboarding.toString();
        localStorage.setItem(
          "role",
          JSON.parse(JSON.stringify(value))?.tier?.name
        );
        localStorage.setItem(
          "userId",
          JSON.parse(JSON.stringify(value)).id.toString()
        );
        const dataLogin: any = {
          Name: value.name ?? `${value.firstname} ${value.lastname}`,
          Identity: value.id,
          Email: value.email,
        };

        if (value.phone) {
          dataLogin.Phone = `+${value.phone}`;
        }

        const dataClevertap = {
          signup_date: new Date(),
          id_name: value.firstname ?? "",
          id_lastname: value.lastname ?? "",
          email: value.email,
          user_subscription: value.tier.name,
        };
        this.sendEventClevertap(dataLogin, dataClevertap);
        this.router.navigate(["/auth/account-success"]);
      },
      error: (err) => {
        if (err?.error?.statusCode == 406) {
          this.errorEmail = err?.error?.message;
        }

        err?.error?.message
          ? this.errMessage.set(err?.error?.message)
          : this.errMessage.set("ha ocurrido un error");
        this.authService.finalLoading();
      },
    });
  }

  limitPasswordInput(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.value.length > 10) {
      input.value = input.value.substring(0, 10);
    }
  }
  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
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

  allowOnlyLetters(event: KeyboardEvent): boolean {
    const inputChar = event.key;

    // Verificar si la tecla presionada no es una letra (mayúscula o minúscula)
    const isLetter = /^[a-zA-ZñÑáéíóúÁÉÍÓÚ\s]+$/.test(inputChar);

    if (!isLetter && event.key !== "Backspace") {
      // Si no es letra y no es la tecla de retroceso
      event.preventDefault(); // Evitar que se escriba
      return false;
    }
    return true;
  }
  limitInputLength(event: any) {
    const maxLength = 40;
    const inputField = event.target;

    if (inputField.value.length > maxLength) {
      inputField.value = inputField.value.slice(0, maxLength);
    }
  }
  sendEventClevertap(dataLogin: any, dataClevertap: any) {
    this.clevertapService.sendEventLogin(dataLogin);
    this.clevertapService.sendEvent("Login", dataClevertap);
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
      this._snackBar.open("Error al registrarse con Google", "", {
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
      this._snackBar.open("Error al registrarse con Facebook", "", {
        duration: 5000,
        horizontalPosition: "left",
        verticalPosition: "bottom",
        panelClass: "snack-red",
      });
    }
  }
}
