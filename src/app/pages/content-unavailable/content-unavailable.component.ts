import { Component, inject } from "@angular/core";
import { Router } from "@angular/router";

/**
 * "Contenido no disponible": un contenido publicado existe pero está bloqueado
 * en el país del usuario. Se muestra sin cambiar la URL del contenido (ver
 * `showContentUnavailable`); los textos los traduce Weglot.
 */
@Component({
  selector: "app-content-unavailable",
  standalone: true,
  templateUrl: "./content-unavailable.component.html",
  styleUrl: "./content-unavailable.component.scss",
})
export default class ContentUnavailableComponent {
  private readonly router = inject(Router);

  goHome(): void {
    void this.router.navigate(["/home"]);
  }
}
