import { Component, inject, OnInit } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
import { CommonModule, Location } from "@angular/common";
import {
  AbstractControlOptions,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { AuthService } from '@services/auth.service';
import { finalize } from "rxjs";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatSnackBar } from "@angular/material/snack-bar";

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
export default class ResetComponent implements OnInit {
  passwordVisible = false;
  confirmPasswordVisible = false;
  passwordForm: FormGroup;
  token!: string | null;
  loading: boolean = false;

  private _snackBar = inject(MatSnackBar);
  private authService = inject(AuthService);
  private router = inject(Router);

  hasUpperLowerCaseValid = false;
  hasMinLengthValid = false;
  hasNoSpacesValid = false;
  hasNumberValid = false;

  constructor(
    private fb: FormBuilder,
    private location: Location,
    private activatedRoute: ActivatedRoute
  ) {
    this.passwordForm = this.fb.group(
      {
        password: [
          "",
          [
            Validators.required,
            Validators.minLength(6),
            Validators.pattern(
              "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)[A-Za-z\\d.*\\-_]+$"
            ),
            Validators.pattern("^\\S*$"), // Sin espacios en blanco.
          ],
        ],
      
      },
   
    );
  }

  ngOnInit(): void {
    this.activatedRoute.queryParamMap.subscribe((data) => {
      if (data.get("token")) {
        this.token = data.get("token");
      }
    });
    // Suscribirse a los cambios del campo de la contraseña
    this.passwordForm.get("password")?.valueChanges.subscribe(() => {
      this.checkPasswordStrength();
    });
  }

  passwordsMatch(form: FormGroup) {
    const password = form.get("password")?.value;
    const confirmPassword = form.get("confirmPassword")?.value;
    return password === confirmPassword ? null : { mismatch: true };
  }

  isPasswordValid() {
    return this.passwordForm.controls["password"].valid;
  }

  togglePasswordVisibility() {
    this.passwordVisible = !this.passwordVisible;
  }

  toggleConfirmPasswordVisibility() {
    this.confirmPasswordVisible = !this.confirmPasswordVisible;
  }

  goBack() {
    this.location.back();
  }

  // Verificar si cada condición se cumple
  hasUpperLowerCase(): boolean {
    const value = this.passwordForm.get("password")?.value || "";
    return /[a-z]/.test(value) && /[A-Z]/.test(value);
  }

  hasMinLength(): boolean {
    const value = this.passwordForm.get("password")?.value || "";
    return value.length >= 6;
  }

  hasNoSpaces(): boolean {
    const value = this.passwordForm.get("password")?.value || "";

    if (value) {
      return !/\s/.test(value);
    }

    return false;
  }

  hasNumber(): boolean {
    const value = this.passwordForm.get("password")?.value || "";
    return /\d/.test(value);
  }



  // Nueva función para verificar todas las validaciones al escribir
  checkPasswordStrength() {
    const value = this.passwordForm.get("password")?.value || "";

    // Actualiza las propiedades con los resultados de las validaciones
    this.hasUpperLowerCaseValid = /[a-z]/.test(value) && /[A-Z]/.test(value);
    this.hasMinLengthValid = value.length >= 6;
    this.hasNoSpacesValid = !/\s/.test(value);
    this.hasNumberValid = /\d/.test(value);

    console.log('veamos',this.hasUpperLowerCaseValid)
  }

  // resetpass
  changePass(): void {
    // Return if the form is invalid
    if (!this.token) {
      return;
    }
    this.loading = true;

    // Disable the form
    // this.resetPasswordForm.disable();

    // Hide the alert
    // this.showAlert = false;
    const data = {
      token: this.token,
      password: this.passwordForm.get("password")?.value,
    };
    // Send the request to the server
    this.authService
      .resetPassword(data)
      .pipe(
        finalize(() => {
          // Re-enable the form
          this.passwordForm.enable();
        })
      )
      .subscribe(
        (response) => {
          this.loading = false;

          localStorage.clear();
          this.router.navigate(["/auth/success-reset"]);
        },
        (response) => {
          this.loading = false;

          if (response.error) {
            this._snackBar.open(response.error.message, "", {
              duration: 6000,
              horizontalPosition: "left",
              verticalPosition: "bottom",
              panelClass: "snack-red",
            });
          }
        }
      );
  }
}