import { Component, inject, Renderer2, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuService } from '../../services/menu.service';
import { MatIcon } from "@angular/material/icon";
import { Roles } from '@shared/services/auth.service';
import { HeadbandComponent } from "../headband/headband.component";

@Component({
  selector: 'app-menu-mobile',
  standalone: true,
  imports: [RouterLink, MatIcon, HeadbandComponent],
  templateUrl: './menu-mobile.component.html',
  styleUrl: './menu-mobile.component.scss'
})
export class MenuMobileComponent {
  private readonly menuService = inject(MenuService);
  private renderer = inject(Renderer2);
  readonly menu = this.menuService.menu;
  readonly role = signal<string | null>(localStorage.getItem("role"));

  isMenuOpen = signal(false);

  expandedIndex = signal<number | null>(null);

  /**
   * Indica si el usuario es invitado o registrado (no suscriptor).
   */
  get isGuestOrRegistered(): boolean {
    return this.role() !== Roles.SUBSCRIBE;
  }

  /**
   * Función para obtener la ruta de una categoría.
   */
  getCategoryRoute = this.menuService.getCategoryRoute;

  /**
   * Cambia el estado del menú (abierto/cerrado).
   */
  toggleMenu(): void {
    this.isMenuOpen.update(value => !value);
     if (this.isMenuOpen()) {
      // 2. Usa el renderer para AÑADIR la clase al body
      this.renderer.addClass(document.body, 'no-scroll');
    } else {
      // 3. Usa el renderer para QUITAR la clase del body
      this.renderer.removeClass(document.body, 'no-scroll');
    }
  }

  /**
   * Expande o colapsa un submenú.
   * Si se hace clic en el mismo que ya está abierto, se cierra.
   * @param index El índice del elemento del menú principal.
   */
  toggleSubmenu(index: number): void {
    this.expandedIndex.update(currentIndex => (currentIndex === index ? null : index));
  }

}
