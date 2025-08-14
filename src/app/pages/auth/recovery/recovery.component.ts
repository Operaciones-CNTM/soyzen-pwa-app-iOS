import { CommonModule } from "@angular/common";
import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  inject,
  signal,
  TemplateRef,
  ViewChild,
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
import {
  MatBottomSheet,
  MatBottomSheetModule,
} from "@angular/material/bottom-sheet";
import { Location } from "@angular/common";

@Component({
  selector: "app-recovery",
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
  templateUrl: "./recovery.component.html",
  styleUrl: "./recovery.component.scss",
})
export default class RecoveryComponent implements AfterViewInit {
  @ViewChild("modalInfo") modalInfo!: TemplateRef<any>;

  private formBuilder = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  public errMessage = signal<string | null>(null);
  private _snackBar = inject(MatSnackBar);
  public authData = this.authService.authData;
  passwordVisible = false;
  public form = this.formBuilder.group({
    email: [null, [Validators.required, Validators.email]],
    mobile:[true]
  });
  private _bottomSheet = inject(MatBottomSheet);

  constructor(private location: Location) {}

  ngAfterViewInit() {
    this.form.valueChanges
      .pipe(
        tap(() => {
          this.errMessage() && this.errMessage.set(null);
        })
      )
      .subscribe();
  }

  openBottomSheet(): void {
    this._bottomSheet.open(this.modalInfo);
  }

  closeSheet(): void {
    this._bottomSheet.dismiss();
  }

  goBack() {
    this.location.back();
  }

  signup() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.authService.resetpass(this.form.value).subscribe({
      next: (value) => {
    
        this.authService.finalLoading();

        this.router.navigate(["/auth/email-sent"]);
      },
      error: (err) => {
        console.error("err", err);
        const messa = err?.error?.message;
        err?.error?.message
          ? this.errMessage.set(err?.error?.message)
          : this.errMessage.set("ha ocurrido un error");
        // this._snackBar.open(messa, "", {
        //   duration: 5000,
        //   horizontalPosition: "left",
        //   verticalPosition: "bottom",
        //   panelClass: "snack-red",
        // });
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
}