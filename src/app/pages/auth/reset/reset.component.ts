import { Component, inject, computed, signal } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { CommonModule, Location } from "@angular/common";
import { FormBuilder, ReactiveFormsModule, Validators } from "@angular/forms";
import { AuthService } from "@services/auth.service";
import { finalize, startWith } from "rxjs";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatSnackBar } from "@angular/material/snack-bar";
import { toSignal } from "@angular/core/rxjs-interop";

@Component({
  selector: "app-reset",
  standalone: true,
  imports: [
    MatIconModule,
    RouterModule,
    CommonModule,
    MatFormFieldModule,
    ReactiveFormsModule,
  ],
  templateUrl: "./reset.component.html",
  styleUrls: ["./reset.component.scss"],
})
export default class ResetComponent {
  private readonly fb = inject(FormBuilder);
  private readonly location = inject(Location);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly _snackBar = inject(MatSnackBar);
  readonly isTokenExpired = this.authService.isTokenExpired;

  readonly passwordVisible = signal(false);
  readonly loading = signal(false);

  readonly passwordForm = this.fb.nonNullable.group({
    password: [
      "",
      [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d.*\-/_]+$/),
        Validators.pattern(/^\S*$/),
      ],
    ],
  });

  private readonly queryParams = toSignal(this.activatedRoute.queryParamMap);

  readonly token = computed(() => this.queryParams()?.get("token"));

  readonly onboarding = computed(
    () => this.queryParams()?.get("onboarding") === "true"
  );

  readonly title = computed(() =>
    this.onboarding() ? "Crear contraseña" : "Restablecer contraseña"
  );

  readonly buttonText = computed(() =>
    this.onboarding() ? "Crear contraseña" : "Recuperar contraseña"
  );

  private readonly passwordValue = toSignal(
    this.passwordForm.controls.password.valueChanges.pipe(
      startWith(this.passwordForm.controls.password.value)
    ),
    { initialValue: "" }
  );

  readonly passwordStrength = computed(() => {
    const val = this.passwordValue();
    return {
      hasUpperLowerCase: /[a-z]/.test(val) && /[A-Z]/.test(val),
      hasMinLength: val.length >= 8,
      hasNoSpaces: val.length > 0 && !/\s/.test(val),
      hasNumber: /\d/.test(val),
    };
  });

  isPasswordValid() {
    return this.passwordForm.controls.password.valid;
  }

  togglePasswordVisibility() {
    this.passwordVisible.update((v) => !v);
  }

  goBack() {
    this.location.back();
  }

  goToForgotPassword() {
    this.loading.set(true);
    this.authService
      .resetPasswordResend({
        token: this.token() || "",
        isOnboarding: this.onboarding(),
      })
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.router.navigate([`/auth/email-sent`]);
        },
        error: (response) => {
          if (response.error) {
            this.loading.set(false);
            this._snackBar.open(response.error.message, "", {
              duration: 6000,
              horizontalPosition: "left",
              verticalPosition: "bottom",
              panelClass: "snack-red",
            });
          }
        },
      });
  }

  changePass(): void {
    const token = this.token();
    if (!token) {
      return;
    }

    this.loading.set(true);
    this.passwordForm.disable();

    const data = {
      token,
      password: this.passwordForm.controls.password.value,
    };

    this.authService
      .resetPassword(data)
      .pipe(
        finalize(() => {
          this.loading.set(false);
          this.passwordForm.enable();
        })
      )
      .subscribe({
        next: () => {
          localStorage.clear();
          const isOnboarding = this.onboarding() ? "?onboarding=true" : "";
          this.router.navigate([`/auth/success-reset${isOnboarding}`]);
        },
        error: (response) => {
          if (response.error) {
            this._snackBar.open(response.error.message, "", {
              duration: 6000,
              horizontalPosition: "left",
              verticalPosition: "bottom",
              panelClass: "snack-red",
            });
          }
        },
      });
  }
}
