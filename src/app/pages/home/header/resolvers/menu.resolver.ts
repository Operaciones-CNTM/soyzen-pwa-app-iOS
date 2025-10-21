import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { MenuService } from '../services/menu.service';
import { Menu } from '../dto/menu.dto';

export const menuResolver: ResolveFn<Menu[]> = () => {
  const menuService = inject(MenuService);
  return menuService.getMenu();
};
