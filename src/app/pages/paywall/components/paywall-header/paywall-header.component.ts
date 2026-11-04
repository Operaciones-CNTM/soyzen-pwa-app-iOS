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
import { LanguageSwitcherComponent } from "@shared/components/language-switcher/language-switcher.component";

@Component({
  selector: "app-paywall-header",
  standalone: true,
  imports: [CommonModule, MatIconModule, RouterModule, LanguageSwitcherComponent],
  templateUrl: "./paywall-header.component.html",
  styleUrls: ["./paywall-header.component.scss"],
})
export class PaywallHeaderComponent implements OnInit {
  isPaywall = input<boolean>(true);
  paywallCommonHeader = input<boolean>(false); // Para activar estilos comunes de paywall
  close = output<void>();
  back = output<void>();

  isMobile = signal(false);

  private router = inject(Router);
  private utilsService = inject(UtilsService);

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
}
