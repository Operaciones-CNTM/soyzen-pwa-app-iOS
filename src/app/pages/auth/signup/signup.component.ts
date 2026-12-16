import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  inject,
  signal,
} from "@angular/core";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import { MatDividerModule } from "@angular/material/divider";
import { Router, RouterModule } from "@angular/router";
import { AuthService } from "@services/auth.service";
import { map, tap } from "rxjs";
import { MatBottomSheetModule } from "@angular/material/bottom-sheet";
import { BreakpointObserver } from "@angular/cdk/layout";
import { toSignal } from "@angular/core/rxjs-interop";
import { ModalService } from "../../../shared/services/modal.service";
import { FirebaseAuthService } from "@shared/services/firebase-auth.service";
import { SnackbarService } from "@shared/services/snackbar.service";
import { LanguageSwitcherComponent } from "@shared/components/language-switcher/language-switcher.component";

@Component({
  selector: "app-signup",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    ReactiveFormsModule,
    MatDividerModule,
    RouterModule,
    MatBottomSheetModule,
    LanguageSwitcherComponent,
  ],
  templateUrl: "./signup.component.html",
  styleUrls: ["./signup.component.scss", "./signup-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class SignupComponent implements AfterViewInit {
  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private firebaseAuthService = inject(FirebaseAuthService);
  private cdr = inject(ChangeDetectorRef);
  public errMessage = signal<string | null>(null);
  private readonly snackbarService = inject(SnackbarService);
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
    // Validators.pattern('^(?=.*[a-z])(?=.*[A-Z])(?=.*[0-9]).+$'),
  });

  private modalService = inject(ModalService);

  /** Mismo corte que signup-mobile.component.scss. */
  readonly isMobile = toSignal(
    inject(BreakpointObserver)
      .observe("(width < 500px), (max-device-width: 500px)")
      .pipe(map((state) => state.matches)),
    { initialValue: false }
  );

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
    this.authService.signup(this.form.value).subscribe({
      next: () => {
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
          this.googleAuthErrorMessage(error, "Error al registrarse con Google"),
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
        this.snackbarService.error("Error al registrarse con Facebook");
      }
    } finally {
      this.facebookLoading = false;
      this.cdr.markForCheck();
    }
  }
}
