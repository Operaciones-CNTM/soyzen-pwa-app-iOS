import { UtilsService } from "@shared/utils/utils.service";
import {
  Component,
  input,
  output,
  signal,
  HostListener,
  OnInit,
  inject
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { MatIconModule } from "@angular/material/icon";
import { Router, RouterModule } from "@angular/router";
import { WeglotLanguageService } from "@shared/services/weglot-language.service";

@Component({
  selector: "app-paywall-header",
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule],
  templateUrl: "./paywall-header.component.html",
  styleUrls: ["./paywall-header.component.scss"],
})
export class PaywallHeaderComponent implements OnInit {
  isPaywall = input<boolean>(true);
  paywallCommonHeader = input<boolean>(false); // Para activar estilos comunes de paywall
  close = output<void>();
  back = output<void>();

  isMobile = signal(false);
  languageMenuOpen = signal(false);

  private router = inject(Router);
  private utilsService = inject(UtilsService);
  private weglotLanguageService = inject(WeglotLanguageService);
  readonly currentLanguage = this.weglotLanguageService.currentLanguage;
  readonly availableLanguages = this.weglotLanguageService.availableLanguages;

  ngOnInit(): void {
    this.onResize();
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  onClose(): void {
    this.router.navigate(["/"]);
    this.close.emit();
  }

  onBack(): void {
    this.back.emit();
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

  @HostListener("document:keydown.escape")
  onEscape(): void {
    this.languageMenuOpen.set(false);
  }

  @HostListener("document:click")
  onDocumentClick() {
    this.languageMenuOpen.set(false);
  }
}
