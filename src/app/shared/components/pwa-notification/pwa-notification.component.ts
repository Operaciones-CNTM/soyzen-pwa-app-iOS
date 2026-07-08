import {
  Component,
  OnInit,
  OnDestroy,
  NgZone,
  inject,
  signal,
  computed,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import { Subject, takeUntil } from "rxjs";
import {
  PwaImprovedService,
  PwaInstallabilityState,
} from "@shared/services/pwa-improved.service";
import { PushNotificationService } from "../../../services/push-notification.service";

@Component({
  selector: "app-pwa-notification",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./pwa-notification.component.html",
  styleUrl: "./pwa-notification.component.scss",
})
export class PwaNotificationComponent implements OnInit, OnDestroy {
  // Signals
  private pwaState = signal<PwaInstallabilityState | null>(null);
  private modalShownThisSession = signal(false);
  private timerCompleted = signal(false);

  // Computed signals
  showInstallPrompt = computed(() => {
    const state = this.pwaState();
    const pushState = this.pushService.promptState();
    const pushVisible = pushState !== "hidden";
    const result =
      state &&
      this.timerCompleted() &&
      !this.modalShownThisSession() &&
      !pushVisible &&
      state.canInstall &&
      !state.isInstalled &&
      state.supportsInstallation;
    return result;
  });

  isIOS = computed(() => this.pwaState()?.platform.isIOS || false);
  isAndroid = computed(() => this.pwaState()?.platform.isAndroid || false);

  private destroy$ = new Subject<void>();
  private pwaService = inject(PwaImprovedService);
  private pushService = inject(PushNotificationService);
  private zone = inject(NgZone);

  ngOnInit(): void {
    this.pwaService.installabilityState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state) => {
        this.pwaState.set(state);
      });

    setTimeout(() => {
      this.timerCompleted.set(true);
    }, 35000);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Instala la PWA usando el servicio mejorado
   */
  async installPwa(): Promise<void> {
    const state = this.pwaState();
    if (!state) {
      return;
    }

    if (state.platform.isIOS) {
      return;
    }

    try {
      const installed = await this.pwaService.showInstallPrompt();
      if (installed) {
        this.hideInstallPrompt();
      }
    } catch (error) {
      console.error("Error during installation:", error);
    }
  }

  /**
   * Oculta el prompt de instalación
   */
  hideInstallPrompt(): void {
    this.zone.run(() => {
      this.modalShownThisSession.set(true);
    });
  }

  /**
   * Marca como instalada (para iOS cuando el usuario sigue las instrucciones)
   */
  markAsInstalled(): void {
    this.pwaService.markAsInstalled();
    this.hideInstallPrompt();
  }
}
