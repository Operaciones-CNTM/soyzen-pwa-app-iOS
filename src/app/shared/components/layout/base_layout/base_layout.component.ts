import { RoleService } from './../../../../services/role.service';
import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import HeaderComponent from '../../../../pages/home/header/header.component';
import { FooterComponent } from '../footer/footer.component';
import { MobileNavComponent } from '../mobile-nav/mobile-nav.component';
import { ActivatedRoute, RouterModule } from '@angular/router';

@Component({
  selector: 'app-base-layout',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    FooterComponent,
    MobileNavComponent,
    RouterModule
  ],
  templateUrl: './base_layout.component.html',
  styleUrl: './base_layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class BaseLayoutComponent implements OnInit { 

  currentComponentName: string | null = null; // Almacenar el nombre del componente actual

  readonly roleService = inject(RoleService);

  constructor(private activatedRoute: ActivatedRoute) {}

  ngOnInit(){
    this.activatedRoute.params.subscribe(() => {
      this.getComponentName()
    })
  }

  getComponentName() {
    // Recorremos las rutas secundarias para encontrar el nombre del componente
    let route = this.activatedRoute.firstChild;

    while (route) {
      if (route.snapshot && route.snapshot.component) {
        // Obtenemos el nombre del componente
        this.currentComponentName = (route.snapshot.component as any).name;
        break;
      }
      route = route.firstChild;
    }
  }
}
