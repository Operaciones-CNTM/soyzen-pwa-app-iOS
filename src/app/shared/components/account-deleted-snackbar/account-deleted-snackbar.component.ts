import { Component, inject } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { MatSnackBarRef } from "@angular/material/snack-bar";

@Component({
  selector: "app-account-deleted-snackbar",
  standalone: true,
  imports: [MatIconModule],
  templateUrl: "./account-deleted-snackbar.component.html",
  styleUrl: "./account-deleted-snackbar.component.scss",
})
export class AccountDeletedSnackbarComponent {
  private readonly snackBarRef = inject(MatSnackBarRef);

  close(): void {
    this.snackBarRef.dismiss();
  }
}
