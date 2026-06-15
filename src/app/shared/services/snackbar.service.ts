import { Injectable, inject } from "@angular/core";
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

export const SHOW_ACCOUNT_DELETED_SNACKBAR_KEY = "showAccountDeletedSnackbar";
export const ACCOUNT_DELETED_SNACKBAR_DURATION_MS = 20000;

@Injectable({
  providedIn: "root",
})
export class SnackbarService {
  private snackBar = inject(MatSnackBar);

  /**
   * Configuración base para los snackbars
   */
  private getBaseConfig(): MatSnackBarConfig {
    return {
      duration: 6000,
    };
  }

  /**
   * Método privado para abrir snackbar con componente personalizado
   */
  private openCustomSnackbar(
    message: string,
    type: SnackbarData["type"],
    config?: MatSnackBarConfig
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
      finalConfig
    );
  }

  /**
   * Muestra un snackbar personalizado
   * @param message Mensaje a mostrar
   * @param type Tipo de snackbar (success, error, info, alert)
   * @param config Configuración adicional (opcional)
   */
  custom(
    message: string,
    type: SnackbarData["type"] = "info",
    config?: MatSnackBarConfig
  ) {
    return this.openCustomSnackbar(message, type, config);
  }

  /**
   * Muestra un snackbar de éxito
   * @param message Mensaje a mostrar
   * @param config Configuración adicional (opcional)
   */
  success(message: string, config?: MatSnackBarConfig) {
    return this.openCustomSnackbar(message, "success", config);
  }

  /**
   * Muestra un snackbar de error
   * @param message Mensaje a mostrar
   * @param config Configuración adicional (opcional)
   */
  error(message: string, config?: MatSnackBarConfig) {
    return this.openCustomSnackbar(message, "error", config);
  }

  /**
   * Muestra un snackbar de información
   * @param message Mensaje a mostrar
   * @param config Configuración adicional (opcional)
   */
  info(message: string, config?: MatSnackBarConfig) {
    return this.openCustomSnackbar(message, "info", config);
  }

  /**
   * Muestra un snackbar de alerta
   * @param message Mensaje a mostrar
   * @param config Configuración adicional (opcional)
   */
  alert(message: string, config?: MatSnackBarConfig) {
    return this.openCustomSnackbar(message, "alert", config);
  }

  showAccountDeleted(config?: MatSnackBarConfig) {
    const snackBarRef = this.snackBar.openFromComponent(
      AccountDeletedSnackbarComponent,
      {
        duration: ACCOUNT_DELETED_SNACKBAR_DURATION_MS,
        horizontalPosition: "center",
        verticalPosition: "bottom",
        panelClass: ["account-deleted-snackbar-container"],
        ...config,
      },
    );

    this.attachBackdropDismiss(snackBarRef);
    return snackBarRef;
  }

  private attachBackdropDismiss(
    snackBarRef: MatSnackBarRef<AccountDeletedSnackbarComponent>,
  ): void {
    snackBarRef.afterOpened().subscribe(() => {
      const backdrop = document.createElement("div");
      backdrop.className = "account-deleted-snackbar-backdrop";
      backdrop.addEventListener("click", () => snackBarRef.dismiss());
      document.body.appendChild(backdrop);

      snackBarRef.afterDismissed().subscribe(() => backdrop.remove());
    });
  }
}
