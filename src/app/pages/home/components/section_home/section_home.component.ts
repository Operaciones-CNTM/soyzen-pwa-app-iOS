import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  HostListener,
  inject,
  input,
  OnInit,
  signal,
  viewChild,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { RouterModule } from "@angular/router";
import { SectionPost } from "@interfaces/section_post";
import { AuthService, Roles } from "@services/auth.service";
import { CardComponent } from "@shared/components/card/card.component";
import { CardArticleComponent } from "@shared/components/card_article/card_article.component";
import { environment } from "../../../../../environments/environment";
import { PostSummary } from "@interfaces/post";
import { LocationService } from "@shared/services/location.service";
import { lastValueFrom } from "rxjs";
import {
  Advertisement,
  SectionService,
} from "@shared/services/section.service";
import { UtilsService } from "@shared/utils/utils.service";
import { StreakStatusCardComponent } from "@shared/components/streak-status-card/streak-status-card.component";
import { GamificationService } from "@shared/services/gamification.service";
import { GamificationCardState } from "@shared/enums/gamification.enum";

@Component({
  selector: "app-section-home",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    CardComponent,
    RouterModule,
    CardArticleComponent,
    StreakStatusCardComponent,
  ],
  templateUrl: "./section_home.component.html",
  styleUrls: [
    "./section_home.component.scss",
    "./section_home-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class SectionHomeComponent implements OnInit {
  section = input.required<SectionPost>();
  epomScriptLoaded = input<boolean>(false);

  private readonly authService = inject(AuthService);
  private readonly locationService = inject(LocationService);
  private readonly sectionService = inject(SectionService);
  private readonly utilsService = inject(UtilsService);
  private readonly gamificationService = inject(GamificationService);

  private readonly urlMedia = environment.urlMedia;

  readonly isAuthenticated = computed(() => {
    const role = this.authService.authData().role;
    return !!role && role !== Roles.GUEST;
  });

  readonly streakCount = computed(
    () => this.gamificationService.gamificationState()?.streak?.currentCount ?? 0,
  );

  readonly gamificationCardState = computed(
    () =>
      this.gamificationService.gamificationState()?.cardState ??
      GamificationCardState.NEW,
  );

  swiperRef = viewChild<ElementRef>("swiper");

  ads = signal<Advertisement | null>(null);
  isMobile = signal<boolean>(false);
  activeSlideIndex = signal<number>(0);
  scriptLoaded = signal<boolean>(false);

  get isTextColorGray(): boolean {
    return this.section().textColor?.toUpperCase() === "#373A40";
  }

  get isMoodZenDelDia(): boolean {
    return this.section().name === "Mood Zen del día";
  }

  get isTaroscopo(): boolean {
    return this.section()?.name === "Taróscopo";
  }

  async ngOnInit() {
    this.onResize();
    await this.getAds();

    if (
      this.epomScriptLoaded() &&
      this.isMobile() &&
      this.section()?.hasAds &&
      this.isAcustico(this.section()?.url_ads)
    ) {
      this.loadEpomMobile();
    }
    if (
      this.epomScriptLoaded() &&
      !this.isMobile() &&
      this.section()?.hasAds &&
      this.isAcustico(this.section()?.url_ads)
    ) {
      this.loadEpomDesktop();
    }
  }

  async getAds() {
    if (this.section().hasAds) {
      const country = await lastValueFrom(this.locationService.checkLocation());
      const sectionId = this.section().id;
      const ads = await lastValueFrom(
        this.sectionService.getAdvertisementBySectionAndCountry(
          sectionId,
          country.countryCode,
        ),
      );
      this.ads.set(ads);
    }
  }

  itemIsBlog(item: PostSummary): boolean {
    return item.postType?.name === "blog";
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
  }

  isUnLock(item: PostSummary): boolean {
    return this.authService.isUnLock(item);
  }

  getBackground(): string {
    return this.section()?.background != ""
      ? `${this.urlMedia}${this.section()?.background}`
      : "/assets/images/bg_yoga.webp";
  }

  getCompleteUrl(url: string | undefined | null): string {
    if (!url) {
      return "";
    }

    return `${this.urlMedia}${url}`;
  }

  getIndexByItem(item: PostSummary): number | undefined {
    const filterPostSummary = this.section()?.posts;
    const index = filterPostSummary?.findIndex((data) => data == item);
    return index;
  }

  onSwiper(): void {
    this.activeSlideIndex.set(
      this.swiperRef()?.nativeElement.swiper.activeIndex,
    );
  }

  loadEpomDesktop(): void {
    if (this.scriptLoaded()) {
      return;
    }
    this.scriptLoaded.set(true);

    // Método mejorado para cargar el script
    const script = document.createElement("script");
    script.src = "https://cdn77.aj3021.bid/c76be367.js";
    script.async = true;
    script.onload = () => console.log("Script Epom cargado correctamente");
    script.onerror = (e) => console.error("Error al cargar script Epom:", e);
    document.body.appendChild(script);
  }

  loadEpomMobile(): void {
    if (this.scriptLoaded()) {
      return;
    }
    this.scriptLoaded.set(true);

    // Método mejorado para cargar el script
    const script = document.createElement("script");
    script.src = "https://cdn77.aj3021.bid/c76be367.js";
    script.async = true;
    script.onload = () => console.log("Script Epom cargado correctamente");
    script.onerror = (e) => console.error("Error al cargar script Epom:", e);
    document.body.appendChild(script);
  }

  isAcustico(url: string | undefined): boolean {
    return url?.includes("aqustico.com") ?? false;
  }
}
