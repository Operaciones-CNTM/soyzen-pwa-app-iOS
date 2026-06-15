import { Injectable, NgZone, inject } from "@angular/core";
import {
  MatSnackBar,
  MatSnackBarConfig,
  MatSnackBarRef,
} from "@angular/material/snack-bar";
import {
  CustomSnackbarComponent,
  SnackbarData,
} from "../components/custom-snackbar/custom-snackbar.component";
import { AccountDeletedSnackbarComponent } from "../components/account-deleted-snackbar/account-deleted-snackbar.component";
import {
  ACCOUNT_DELETED_SNACKBAR_DURATION_MS,
  SHOW_ACCOUNT_DELETED_SNACKBAR_KEY,
} from "../constants/account-deleted-snackbar.const";

export { SHOW_ACCOUNT_DELETED_SNACKBAR_KEY, ACCOUNT_DELETED_SNACKBAR_DURATION_MS };

const LOG_PREFIX = "[AccountDeletedSnackbar]";

@Injectable({
  providedIn: "root",
})
export class SnackbarService {
  private readonly snackBar = inject(MatSnackBar);
  private readonly ngZone = inject(NgZone);
  private accountDeletedBackdrop: HTMLDivElement | null = null;
  private accountDeletedAutoCloseTimer: ReturnType<typeof setTimeout> | null =
    null;
  private accountDeletedCountdownInterval: ReturnType<typeof setInterval> | null =
    null;
  private accountDeletedSnackBarRef: MatSnackBarRef<AccountDeletedSnackbarComponent> | null =
    null;

  private getBaseConfig(): MatSnackBarConfig {
    return {
      duration: 6000,
    };
  }

  private openCustomSnackbar(
    message: string,
    type: SnackbarData["type"],
    config?: MatSnackBarConfig,
  ) {
    const finalConfig: MatSnackBarConfig = {
      ...this.getBaseConfig(),
      ...config,
      data: { message, type } as SnackbarData,
      panelClass: [
        "custom-snackbar-container",
        ...(config?.panelClass
          ? Array.isArray(config.panelClass)
            ? config.panelClass
            : [config.panelClass]
          : []),
      ],
    };

    return this.snackBar.openFromComponent(
      CustomSnackbarComponent,
      finalConfig,
    );
  }

  custom(
    message: string,
    type: SnackbarData["type"] = "info",
    config?: MatSnackBarConfig,
  ) {
    return this.openCustomSnackbar(message, type, config);
  }

  success(message: string, config?: MatSnackBarConfig) {
    return this.openCustomSnackbar(message, "success", config);
  }

  error(message: string, config?: MatSnackBarConfig) {
    return this.openCustomSnackbar(message, "error", config);
  }

  info(message: string, config?: MatSnackBarConfig) {
    return this.openCustomSnackbar(message, "info", config);
  }

  alert(message: string, config?: MatSnackBarConfig) {
    return this.openCustomSnackbar(message, "alert", config);
  }

  showAccountDeleted(config?: MatSnackBarConfig) {
    console.log(`${LOG_PREFIX} showAccountDeleted() llamado`);
    this.clearAccountDeletedHandlers();

    const snackBarRef = this.snackBar.openFromComponent(
      AccountDeletedSnackbarComponent,
      {
        horizontalPosition: "center",
        verticalPosition: "bottom",
        panelClass: ["account-deleted-snackbar-container"],
        ...config,
        duration: 0,
      },
    );

    this.accountDeletedSnackBarRef = snackBarRef;
    this.attachAccountDeletedHandlers(snackBarRef);
    this.scheduleAccountDeletedAutoClose("openFromComponent");

    return snackBarRef;
  }

  private attachAccountDeletedHandlers(
    snackBarRef: MatSnackBarRef<AccountDeletedSnackbarComponent>,
  ): void {
    snackBarRef.afterOpened().subscribe(() => {
      console.log(`${LOG_PREFIX} afterOpened — snackbar visible`);
      this.createAccountDeletedBackdrop(() => this.dismissAccountDeleted("backdrop-click"));
      this.scheduleAccountDeletedAutoClose("afterOpened");
    });

    snackBarRef.afterDismissed().subscribe(() => {
      console.log(`${LOG_PREFIX} afterDismissed — snackbar cerrado`);
      this.accountDeletedSnackBarRef = null;
      this.clearAccountDeletedHandlers();
    });
  }

  private createAccountDeletedBackdrop(onClick: () => void): void {
    if (this.accountDeletedBackdrop) {
      return;
    }

    this.accountDeletedBackdrop = document.createElement("div");
    this.accountDeletedBackdrop.className = "account-deleted-snackbar-backdrop";
    this.accountDeletedBackdrop.setAttribute("aria-hidden", "true");
    this.accountDeletedBackdrop.addEventListener("click", onClick);
    document.body.appendChild(this.accountDeletedBackdrop);
    console.log(`${LOG_PREFIX} backdrop creado (clic fuera cierra)`);
  }

  private scheduleAccountDeletedAutoClose(source: string): void {
    if (this.accountDeletedAutoCloseTimer !== null) {
      console.log(`${LOG_PREFIX} timer ya activo, skip (${source})`);
      return;
    }

    console.log(
      `${LOG_PREFIX} timer iniciado (${source}) — cierre en ${ACCOUNT_DELETED_SNACKBAR_DURATION_MS / 1000}s`,
    );

    this.startAccountDeletedCountdownLog();

    this.accountDeletedAutoCloseTimer = window.setTimeout(() => {
      console.log(`${LOG_PREFIX} timer completado — ejecutando auto-close`);
      this.dismissAccountDeleted("auto-close-20s");
    }, ACCOUNT_DELETED_SNACKBAR_DURATION_MS);
  }

  private startAccountDeletedCountdownLog(): void {
    if (this.accountDeletedCountdownInterval !== null) {
      return;
    }

    let elapsedSeconds = 0;
    this.accountDeletedCountdownInterval = window.setInterval(() => {
      elapsedSeconds += 5;
      console.log(`${LOG_PREFIX} ${elapsedSeconds}s transcurridos`);
    }, 5000);
  }

  private dismissAccountDeleted(reason: string): void {
    console.log(`${LOG_PREFIX} dismiss solicitado — motivo: ${reason}`);

    this.ngZone.run(() => {
      this.accountDeletedSnackBarRef?.dismiss();
      this.snackBar.dismiss();
    });
  }

  private clearAccountDeletedHandlers(): void {
    if (this.accountDeletedAutoCloseTimer !== null) {
      window.clearTimeout(this.accountDeletedAutoCloseTimer);
      this.accountDeletedAutoCloseTimer = null;
      console.log(`${LOG_PREFIX} timer limpiado`);
    }

    if (this.accountDeletedCountdownInterval !== null) {
      window.clearInterval(this.accountDeletedCountdownInterval);
      this.accountDeletedCountdownInterval = null;
      console.log(`${LOG_PREFIX} countdown limpiado`);
    }

    this.accountDeletedBackdrop?.remove();
    this.accountDeletedBackdrop = null;
  }
}
