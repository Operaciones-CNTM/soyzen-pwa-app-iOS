import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, signal } from '@angular/core';
import HeaderComponent from '../../../../pages/home/header/header.component';
import { FooterComponent } from '../footer/footer.component';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Roles } from '@shared/services/auth.service';

@Component({
  selector: 'app-base-layout',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    FooterComponent,
    RouterModule
  ],
  templateUrl: './base_layout.component.html',
  styleUrl: './base_layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class BaseLayoutComponent implements OnInit { 
  readonly role = signal<string | null>(localStorage.getItem("role"));
  currentComponentName: string | null = null; // Almacenar el nombre del componente actual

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

  get isSubscriber(): boolean {
    return this.role() === Roles.SUBSCRIBE;
  }
}
