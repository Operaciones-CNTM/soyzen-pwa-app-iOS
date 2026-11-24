import { RoleService } from './../../../../services/role.service';
import { Roles } from '../../../../shared/services/auth.service';
import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import HeaderComponent from '../../../../pages/home/header/header.component';
import { HeadbandComponent } from '../../../../pages/home/header/components/headband/headband.component';
import { ExplorarService } from '../../../../pages/explorar/services/explorar.service';
import { FooterComponent } from '../footer/footer.component';
import { MobileNavComponent } from '../mobile-nav/mobile-nav.component';
import { ContentHeaderComponent } from '../content-header/content-header.component';
import { ActivatedRoute, NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, map } from 'rxjs/operators';

@Component({
  selector: 'app-base-layout',
  standalone: true,
  imports: [
    CommonModule,
    HeaderComponent,
    HeadbandComponent,
    FooterComponent,
    MobileNavComponent,
    ContentHeaderComponent,
    RouterModule,
  ],
  templateUrl: './base_layout.component.html',
  styleUrl: './base_layout.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class BaseLayoutComponent implements OnInit {
  currentComponentName: string | null = null;

  readonly roleService = inject(RoleService);
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly explorarService = inject(ExplorarService);

  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      map((event) => event.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** Clase en el layout para CSS global (scroll Explorar + categoría). */
  readonly isExplorarPage = computed(() =>
    this.explorarService.isExplorarChromeUrl(this.currentUrl() ?? ''),
  );

  /** Router.url usa la ruta interna incluso cuando el bloqueo conserva la URL del post. */
  readonly isContentUnavailablePage = computed(() => {
    const path = (this.currentUrl() ?? '').split(/[?#]/)[0].replace(/\/+$/, '');
    return path === '/home/contenido-no-disponible' ||
      path === '/home/contenido-no-disponible/idioma';
  });

  /** Home raíz para guest/registered: nav dentro del hero; cintillo Figma 544:109 arriba. */
  readonly isGuestHomeHero = computed(() => {
    const path = (this.currentUrl() ?? '').split('?')[0].replace(/\/+$/, '') || '/';
    const isHomeRoot = path === '/home';
    const role = this.roleService.roleSignal();
    return isHomeRoot && role !== Roles.SUBSCRIBE;
  });

  /** Home suscrito: sin app-header; chrome = header fixed de Tu Espacio (Figma 1426:3553). */
  readonly isSubscriberHome = computed(() => {
    const path = (this.currentUrl() ?? '').split('?')[0].replace(/\/+$/, '') || '/';
    const isHomeRoot = path === '/home';
    return isHomeRoot && this.roleService.roleSignal() === Roles.SUBSCRIBE;
  });

  readonly showAppHeader = computed(
    () => !this.isGuestHomeHero() && !this.isSubscriberHome(),
  );

  ngOnInit() {
    this.activatedRoute.params.subscribe(() => {
      this.getComponentName();
    });
  }

  getComponentName() {
    let route = this.activatedRoute.firstChild;

    while (route) {
      if (route.snapshot && route.snapshot.component) {
        this.currentComponentName = (route.snapshot.component as any).name;
        break;
      }
      route = route.firstChild;
    }
  }
}
