import {
  ChangeDetectionStrategy,
  Component,
  signal,
} from "@angular/core";
import {
  Roles,
} from "@services/auth.service";
import {
  SearchComponent,
  SearchConfig,
} from "@shared/components/search/search.component";
import { HeadbandComponent } from "./components/headband/headband.component";
import { MenuComponent } from "./components/menu/menu.component";
import { SessionManagementComponent } from "./components/session-management/session-management.component";
@Component({
  selector: "app-header",
  standalone: true,
  imports: [
    SearchComponent,
    HeadbandComponent,
    MenuComponent,
    SessionManagementComponent
],
  templateUrl: "./header.component.html",
  styleUrls: ["./header.component.scss", "./header-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class HeaderComponent {
  public roles = Roles;
  public role = signal<string | null>(localStorage.getItem("role"));

  // Configuración del nuevo componente de búsqueda
  public searchConfig: SearchConfig = {
    placeholder: "¿En qué te enfocarás hoy?",
    debounceTime: 500,
    minCharacters: 1,
    // hideOnRoutes: ["section", "programa", "profile"],
    maxWidth: "350px",
    showOnMobile: false, // Mantener comportamiento actual del header
  };

  get isGuestOrRegistered(): boolean {
    return this.role() !== Roles.SUBSCRIBE;
  }

  logout(): void {
    this.role.set(localStorage.getItem("role"));
  }
}
