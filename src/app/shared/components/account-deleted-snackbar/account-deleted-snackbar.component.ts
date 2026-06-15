import { Component, inject, NgZone, OnInit } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { MatSnackBar, MatSnackBarRef } from "@angular/material/snack-bar";
import { ACCOUNT_DELETED_SNACKBAR_DURATION_MS } from "@shared/constants/account-deleted-snackbar.const";

const LOG_PREFIX = "[AccountDeletedSnackbar]";

@Component({
  selector: "app-account-deleted-snackbar",
  standalone: true,
  imports: [MatIconModule],
  templateUrl: "./account-deleted-snackbar.component.html",
  styleUrl: "./account-deleted-snackbar.component.scss",
})
export class AccountDeletedSnackbarComponent implements OnInit {
  private readonly snackBarRef = inject(MatSnackBarRef);
  private readonly snackBar = inject(MatSnackBar);
  private readonly ngZone = inject(NgZone);
  private componentAutoCloseTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    console.log(`${LOG_PREFIX} componente montado — backup timer 20s`);

    this.componentAutoCloseTimer = window.setTimeout(() => {
      console.log(`${LOG_PREFIX} componente backup timer — ejecutando dismiss`);
      this.dismissSnackbar("component-backup-timer");
    }, ACCOUNT_DELETED_SNACKBAR_DURATION_MS);
  }

  close(): void {
    console.log(`${LOG_PREFIX} botón X clickeado`);
    this.dismissSnackbar("close-button");
  }

  private dismissSnackbar(reason: string): void {
    if (this.componentAutoCloseTimer !== null) {
      window.clearTimeout(this.componentAutoCloseTimer);
      this.componentAutoCloseTimer = null;
    }

    console.log(`${LOG_PREFIX} component dismiss — motivo: ${reason}`);

    this.ngZone.run(() => {
      this.snackBarRef.dismiss();
      this.snackBar.dismiss();
    });
  }
}
