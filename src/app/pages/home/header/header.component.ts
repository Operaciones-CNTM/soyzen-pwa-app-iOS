import { UtilsService } from "./../../../shared/utils/utils.service";
import {
  ChangeDetectionStrategy,
  Component,
  HostListener,
  inject,
  OnInit,
  signal,
} from "@angular/core";
import { Roles } from "@services/auth.service";
import {
  SearchComponent,
  SearchConfig,
} from "@shared/components/search/search.component";
import { HeadbandComponent } from "./components/headband/headband.component";
import { MenuComponent } from "./components/menu/menu.component";
import { SessionManagementComponent } from "./components/session-management/session-management.component";
import { MenuMobileComponent } from "./components/menu-mobile/menu-mobile.component";
@Component({
  selector: "app-header",
  standalone: true,
  imports: [
    SearchComponent,
    HeadbandComponent,
    MenuComponent,
    SessionManagementComponent,
    MenuMobileComponent
],
  templateUrl: "./header.component.html",
  styleUrls: ["./header.component.scss", "./header-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class HeaderComponent implements OnInit {
  private readonly utilsService = inject(UtilsService);

  roles = Roles;
  readonly role = signal<string | null>(localStorage.getItem("role"));
  readonly isMobile = signal<boolean>(false);

  // Configuración del nuevo componente de búsqueda
  searchConfig: SearchConfig = {
    placeholder: "¿En qué te enfocarás hoy?",
    debounceTime: 500,
    minCharacters: 1,
    // hideOnRoutes: ["section", "programa", "profile"],
    maxWidth: "350px",
    showOnMobile: false, // Mantener comportamiento actual del header
  };

  ngOnInit() {
    this.onResize();
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  get isGuestOrRegistered(): boolean {
    return this.role() !== Roles.SUBSCRIBE;
  }

  logout(): void {
    this.role.set(localStorage.getItem("role"));
  }
}
