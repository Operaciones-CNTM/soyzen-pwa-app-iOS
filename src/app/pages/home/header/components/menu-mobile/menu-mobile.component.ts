import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MenuService } from '../../services/menu.service';
import { MatIcon } from "@angular/material/icon";

@Component({
  selector: 'app-menu-mobile',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink, MatIcon],
  templateUrl: './menu-mobile.component.html',
  styleUrl: './menu-mobile.component.scss'
})
export class MenuMobileComponent {
  private readonly menuService = inject(MenuService);
  readonly menu = this.menuService.menu;

  isMenuOpen = signal(false);

  expandedIndex = signal<number | null>(null);

  getCategoryRoute = this.menuService.getCategoryRoute;

  /**
   * Cambia el estado del menú (abierto/cerrado).
   */
  toggleMenu(): void {
    this.isMenuOpen.update(value => !value);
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
