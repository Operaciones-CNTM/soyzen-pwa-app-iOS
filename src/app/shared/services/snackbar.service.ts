import { Injectable, inject } from "@angular/core";
import { MatSnackBar, MatSnackBarConfig } from "@angular/material/snack-bar";
import {
  CustomSnackbarComponent,
  SnackbarData,
} from "../components/custom-snackbar/custom-snackbar.component";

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
      // duration: 3000,
      horizontalPosition: "center",
      verticalPosition: "bottom",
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
}
