import {
  DayPeriod,
  UtilsService,
} from "./../../../../shared/utils/utils.service";
import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  HostListener,
  inject,
  signal,
} from "@angular/core";
import { RouterModule } from "@angular/router";
import { RoleService } from "../../../../services/role.service";

/**
 * Diccionario de mensajes
 */
const TITLES_MESSAGES: Record<DayPeriod, string> = {
  MORNING: "Inicia tu día con calma",
  AFTERNOON: "Respira, fluye y equilibra tu tarde",
  NIGHT: "Hola, restaura tu energía y cierra este día en gratitud.",
};

/**
 * Diccionario de mensajes
 */
const SUBTITLES_MESSAGES: Record<DayPeriod, string> = {
  MORNING: "Establece tu intención de hoy antes de que el mundo acelere",
  AFTERNOON: "Un momento para pausar, retomar fuerzas y seguir con intención",
  NIGHT: "Hola, restaura tu energía y cierra este día en gratitud.",
};

@Component({
  selector: "app-welcome-banner",
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: "./welcome-banner.component.html",
  styleUrls: [
    "./welcome-banner.component.scss",
    "./welcome-banner-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class WelcomeBannerComponent {
  readonly roleService = inject(RoleService);
  readonly utilsService = inject(UtilsService);

  readonly isMobile = signal<boolean>(false);
  readonly hasCompletedOnboarding = signal<boolean>(
    localStorage.getItem("hasCompletedOnboarding") === "true"
  );

  @HostListener("window:resize")
  onResize(): void {
    const [isMobile, isTable] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile || isTable);
  }

  get titleMessage(): string {
    return this.hasCompletedOnboarding()
      ? this.titleMessageCompleteOnboarding
      : "Tu bienestar empieza ahora";
  }

  get subtitleMessage(): string {
    return this.hasCompletedOnboarding()
      ? this.subtitleMessageCompleteOnboarding
      : "Pequeños hábitos logran grandes cambios";
  }

  private get titleMessageCompleteOnboarding(): string {
    const currentTime = this.utilsService.getCurrentTime();
    const dayPeriod = this.utilsService.getDayPeriod(currentTime);
    return TITLES_MESSAGES[dayPeriod];
  }

  private get subtitleMessageCompleteOnboarding(): string {
    const currentTime = this.utilsService.getCurrentTime();
    const dayPeriod = this.utilsService.getDayPeriod(currentTime);
    return SUBTITLES_MESSAGES[dayPeriod];
  }
}
