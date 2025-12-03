import { Injectable, inject } from "@angular/core";
import { MatSnackBar, MatSnackBarConfig } from "@angular/material/snack-bar";

const DEFAULT_ACTION = "×";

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
      duration: 3000,
      horizontalPosition: "center",
      verticalPosition: "bottom",
    };
  }

  /**
   * Muestra un snackbar personalizado
   * @param message Mensaje a mostrar
   * @param action Texto del botón de acción (opcional)
   * @param config Configuración adicional (opcional)
   */
  custom(message: string, action = DEFAULT_ACTION, config?: MatSnackBarConfig) {
    const finalConfig = {
      ...this.getBaseConfig(),
      ...config,
    };

    return this.snackBar.open(message, action, finalConfig);
  }

  /**
   * Muestra un snackbar de éxito
   * @param message Mensaje a mostrar
   * @param action Texto del botón de acción (opcional)
   * @param config Configuración adicional (opcional)
   */
  success(
    message: string,
    action = DEFAULT_ACTION,
    config?: MatSnackBarConfig
  ) {
    const finalConfig = {
      ...this.getBaseConfig(),
      panelClass: ["success-snackbar", "bottom-snackbar"],
      ...config,
    };

    return this.snackBar.open(message, action, finalConfig);
  }

  /**
   * Muestra un snackbar de error
   * @param message Mensaje a mostrar
   * @param action Texto del botón de acción (opcional)
   * @param config Configuración adicional (opcional)
   */
  error(message: string, action = DEFAULT_ACTION, config?: MatSnackBarConfig) {
    const finalConfig = {
      ...this.getBaseConfig(),
      panelClass: ["error-snackbar", "bottom-snackbar"],
      ...config,
    };

    return this.snackBar.open(message, action, finalConfig);
  }

  /**
   * Muestra un snackbar de información
   * @param message Mensaje a mostrar
   * @param action Texto del botón de acción (opcional)
   * @param config Configuración adicional (opcional)
   */
  info(message: string, action = DEFAULT_ACTION, config?: MatSnackBarConfig) {
    const finalConfig = {
      ...this.getBaseConfig(),
      panelClass: ["info-snackbar", "bottom-snackbar"],
      ...config,
    };

    return this.snackBar.open(message, action, finalConfig);
  }

  /**
   * Muestra un snackbar de alerta
   * @param message Mensaje a mostrar
   * @param action Texto del botón de acción (opcional)
   * @param config Configuración adicional (opcional)
   */
  alert(message: string, action = DEFAULT_ACTION, config?: MatSnackBarConfig) {
    const finalConfig = {
      ...this.getBaseConfig(),
      panelClass: ["alert-snackbar", "bottom-snackbar"],
      ...config,
    };

    return this.snackBar.open(message, action, finalConfig);
  }
}
