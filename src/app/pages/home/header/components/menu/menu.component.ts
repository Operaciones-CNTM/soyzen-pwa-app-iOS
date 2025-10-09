import { MatButtonModule } from '@angular/material/button';
import { MenuService } from './../../services/menu.service';
import { Component, inject } from '@angular/core';
import { MatMenuModule } from '@angular/material/menu';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from "@angular/router";

@Component({
  selector: 'app-menu',
  standalone: true,
  imports: [MatButtonModule, MatMenuModule, NgTemplateOutlet, RouterLink],
  templateUrl: './menu.component.html',
  styleUrl: './menu.component.scss'
})
export class MenuComponent {
  private readonly menuService = inject(MenuService);
  readonly menu = this.menuService.menu;

  getCategoryRoute = this.menuService.getCategoryRoute;
}
