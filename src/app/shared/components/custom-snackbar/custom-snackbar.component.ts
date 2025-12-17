import { Component, Inject, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  MAT_SNACK_BAR_DATA,
  MatSnackBarRef,
} from "@angular/material/snack-bar";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";

export interface SnackbarData {
  message: string;
  type: "success" | "error" | "info" | "alert";
}

@Component({
  selector: "app-custom-snackbar",
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule],
  templateUrl: "./custom-snackbar.component.html",
  styleUrl: "./custom-snackbar.component.scss",
})
export class CustomSnackbarComponent {
  snackBarRef = inject(MatSnackBarRef);

  constructor(@Inject(MAT_SNACK_BAR_DATA) public data: SnackbarData) {}

  close(): void {
    this.snackBarRef.dismiss();
  }
}
