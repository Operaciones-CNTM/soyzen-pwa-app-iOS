import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import HeaderComponent from '../../../../pages/home/header/header.component';
import { FooterComponent } from '../footer/footer.component';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';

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
export default class BaseLayoutComponent { 
  currentComponentName: string | null = null; // Almacenar el nombre del componente actual

  constructor(private router: Router, private activatedRoute: ActivatedRoute) {}
  ngOnInit(){
    this.activatedRoute.params.subscribe(params => {
      this.getComponentName()
    })
  }
ngOnChanges(){
  //console.log('hola chango')
}
  getComponentName() {
    // Recorremos las rutas secundarias para encontrar el nombre del componente
    let route = this.activatedRoute.firstChild;

    while (route) {
      if (route.snapshot && route.snapshot.component) {
        // Obtenemos el nombre del componente
        this.currentComponentName = (route.snapshot.component as any).name;
        //console.log('Nombre del componente actual:', this.currentComponentName);
        break;
      }
      route = route.firstChild;
    }
  }
}
