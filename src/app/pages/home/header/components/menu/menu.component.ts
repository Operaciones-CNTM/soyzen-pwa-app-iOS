import { MatButtonModule } from '@angular/material/button';
import { MenuService } from './../../services/menu.service';
import { Component, inject } from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';
import { NgTemplateOutlet } from '@angular/common';

@Component({
  selector: 'app-menu',
  standalone: true,
  imports: [MatButtonModule, MatMenuModule, NgTemplateOutlet],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss'
})
export class MenuComponent {
  private readonly MenuService = inject(MenuService);
  readonly menu = this.MenuService.menu;

  goToCategory(slug: string): void {
    this.MenuService.goToCategory(slug);
  }
}
