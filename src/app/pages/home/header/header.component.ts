import { UtilsService } from "./../../../shared/utils/utils.service";
import {
  AfterViewInit,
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
import { RouterLink } from "@angular/router";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";

@Component({
  selector: "app-header",
  standalone: true,
  imports: [
    SearchComponent,
    HeadbandComponent,
    MenuComponent,
    SessionManagementComponent,
    MenuMobileComponent,
    RouterLink
],
  templateUrl: "./header.component.html",
  styleUrls: ["./header.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export default class HeaderComponent implements OnInit, AfterViewInit {
  private readonly utilsService = inject(UtilsService);
  private readonly weglotLanguageService = inject(WeglotLanguageService);

  readonly role = signal<string | null>(localStorage.getItem("role"));
  readonly isMobile = signal<boolean>(false);
  readonly headerScrolled = signal<boolean>(false);
  readonly languageMenuOpen = signal<boolean>(false);
  readonly currentLanguage = this.weglotLanguageService.currentLanguage;
  readonly availableLanguages = this.weglotLanguageService.availableLanguages;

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

  ngAfterViewInit() {
    this.weglotLanguageService.init();
  }

  toggleLanguageMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.languageMenuOpen.update((isOpen) => !isOpen);
  }

  selectLanguage(language: string, event: MouseEvent): void {
    event.stopPropagation();
    this.languageMenuOpen.set(false);
    void this.weglotLanguageService.switchLanguage(language);
  }

  getLanguageLabel(language: string): string {
    return this.weglotLanguageService.getLanguageLabel(language);
  }

  @HostListener("document:click")
  onDocumentClick() {
    this.languageMenuOpen.set(false);
  }

  @HostListener("window:resize")
  onResize() {
    const [isMobile, isTablet] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || isTablet);
  }

  @HostListener('window:scroll')
  onWindowScroll() {
    this.headerScrolled.set(window.pageYOffset > 0);
  }

  get isGuestOrRegistered(): boolean {
    return this.role() !== Roles.SUBSCRIBE;
  }

  logout(): void {
    this.role.set(localStorage.getItem("role"));
  }
}
