import { CommonModule } from "@angular/common";
import {
  ChangeDetectionStrategy,
  Component,
  signal,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  computed,
  AfterViewInit,
  Renderer2,
  viewChild,
  HostListener,
  OnInit,
  ElementRef,
  effect,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { SectionService, SectionServiceData } from "@services/section.service";
import { environment } from "../../../environments/environment";
import { notifyItem } from "@interfaces/notify-item";
import { AuthService, Roles } from "@services/auth.service";
import { RoleService } from "../../services/role.service";
import { ModalService } from "@shared/services/modal.service";
import { PageTitleService } from "@shared/services/page-title.service";
import { SnackbarService, SHOW_ACCOUNT_DELETED_SNACKBAR_KEY } from "@shared/services/snackbar.service";
import { UtilsService } from "@shared/utils/utils.service";
import { CardComponent } from "@shared/components/card/card.component";
import { CardArticleComponent } from "@shared/components/card_article/card_article.component";
import { Swiper } from "swiper";
import { LocationService } from "../../shared/services/location.service";
import { DigitalLibraryComponent } from "./components/digital_library/digital_library.component";
import { WelcomeBannerComponent } from "./components/welcome-banner/welcome-banner.component";
import { GamificationService } from "@shared/services/gamification.service";
import { StreakInvitationModalComponent } from "@shared/components/streak-invitation-modal/streak-invitation-modal.component";
import { PainPointsComponent } from "./components/pain-points/pain-points.component";
import { LearnAndConnectComponent } from "./components/learn-and-connect/learn-and-connect.component";
import { TuEspacioComponent } from "./components/tu-espacio/tu-espacio.component";
import { SeleccionParaTiComponent } from "./components/seleccion-para-ti/seleccion-para-ti.component";
import { PainPointsSubscriberComponent } from "./components/pain-points-subscriber/pain-points-subscriber.component";
import { WellnessRoutesComponent } from "./components/wellness-routes/wellness-routes.component";

@Component({
  selector: "app-home",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    CardComponent,
    CardArticleComponent,
    DigitalLibraryComponent,
    WelcomeBannerComponent,
    PainPointsComponent,
    LearnAndConnectComponent,
    TuEspacioComponent,
    SeleccionParaTiComponent,
    PainPointsSubscriberComponent,
    WellnessRoutesComponent,
  ],
  templateUrl: "./home.component.html",
  styleUrls: ["./home.component.scss", "./home-mobile.component.scss"],
  changeDetection: ChangeDetectionStrategy.Default,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export default class HomeComponent implements OnInit, AfterViewInit {
  // Signals para estado reactivo
  isMobile = signal<boolean>(false);
  isTablet = signal<boolean>(false);
  isDesktop = signal<boolean>(false);
  private lastKnownRole = signal<string | null>(null);

  // ViewChild moderno
  selectedChip = viewChild<ElementRef>("selectedChip");
  swiperRef = viewChild<ElementRef>("swiper");
  swiperComponent: Swiper | undefined;

  // Servicios inyectados
  sectionService = inject(SectionService);
  private urlMedia = environment.urlMedia;
  private renderer = inject(Renderer2);
  public role = localStorage.getItem("role");
  private authService = inject(AuthService);
  private readonly roleService = inject(RoleService);
  public authData = computed(() => this.authService.authData());

  readonly isSubscriber = computed(
    () => this.roleService.roleSignal() === Roles.SUBSCRIBE,
  );

  public notifications = signal<notifyItem[]>([]);
  public sectionData = computed<SectionServiceData>(() =>
    this.sectionService.sectionData(),
  );

  private pageTitleService = inject(PageTitleService);
  private gamificationService = inject(GamificationService);
  private snackbarService = inject(SnackbarService);
  private isStreakModalOpen = false;

  constructor(
    private readonly locationService: LocationService,
    private readonly modalService: ModalService,
    private readonly utilsService: UtilsService,
  ) {
    // Effect para detectar cambios en authData y recargar secciones cuando sea necesario
    effect(
      () => {
        const authData = this.authData();
        const currentRole = authData.role;
        const previousRole = this.lastKnownRole();

        // Esperar a que el rol esté definido antes de cargar
        // Así evitamos la doble llamada: (null→role) + (role→role)
        if (currentRole === null) return;

        // Recargar secciones solo si el rol cambió
        if (currentRole !== previousRole) {
          this.loadSectionData();
        }

        // Actualizar el rol conocido
        this.lastKnownRole.set(currentRole);
      },
      { allowSignalWrites: true },
    );

    // Effect para mostrar invitación de racha de gamificación
    effect(() => {
      const state = this.gamificationService.gamificationState();
      const isAuthenticated = this.authService.isAuthenticated();
      if (isAuthenticated && state?.invite?.show && !this.isStreakModalOpen) {
        this.showStreakInvitation();
      }
    });
  }

  detectDevice() {
    const [isMobile, isTablet, isDesktop] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
    this.isTablet.set(isTablet);
    this.isDesktop.set(isDesktop);
  }

  ngOnInit() {
    this.detectDevice();
    // this.loadSectionData();
    this.setHomeSEO();

    localStorage.setItem("goback", "home");

    if (sessionStorage.getItem(SHOW_ACCOUNT_DELETED_SNACKBAR_KEY) === "1") {
      sessionStorage.removeItem(SHOW_ACCOUNT_DELETED_SNACKBAR_KEY);
      this.snackbarService.showAccountDeleted();
    }

    // Cargar progreso de gamificación para verificar invitaciones
    if (this.authService.isAuthenticated()) {
      const countryCode = this.locationService.countryCodeValue || "VE";
      this.gamificationService.loadHome(false, countryCode);
    }
  }

  /**
   * Establece el SEO específico para la página de home
   */
  private setHomeSEO(): void {
    this.pageTitleService.setTitle(
      {
        es: "Ejercicios para el bienestar cuerpo y mente | SoyZen",
        en: "Exercises for body and mind wellness | SoyZen",
      },
      {
        es: "Conéctate con tu bienestar en cuerpo y mente. Encuentra paz, equilibrio y claridad en tu vida. Suscríbete y comienza tu viaje hacia una vida más plena.",
        en: "Connect with your body and mind wellness. Find peace, balance and clarity in your life. Subscribe and start your journey toward a fuller life.",
      },
    );
  }

  loadSectionData() {
    if (!this.sectionData().idCategoryHomeFilter) {
      this.sectionService.getSections(); // Método que obtiene las secciones
    }
    if (
      this.sectionData().idCategoryHomeFilter &&
      !this.sectionData().idSubCategoryHomeFilter
    ) {
      this.sectionService.filterSections(
        this.sectionData().idCategoryHomeFilter,
      );
    }
    if (
      this.sectionData().idCategoryHomeFilter &&
      this.sectionData().idSubCategoryHomeFilter
    ) {
      this.sectionService.filterSections(
        this.sectionData().idCategoryHomeFilter,
        this.sectionData().idSubCategoryHomeFilter,
      );
    }
  }

  @HostListener("window:resize", ["$event"])
  onResize() {
    this.detectDevice();
  }

  ngAfterViewInit(): void {
    const swiperEl = this.swiperRef()?.nativeElement;
    if (swiperEl) {
      Object.assign(swiperEl, {
        injectStyles: [`.swiper-wrapper { display: flex; }`],
      });
      swiperEl.initialize();
    }
  }

  scrollToChip(elementId: string, isCategory: boolean = false) {
    setTimeout(() => {
      const selectedChip = document.getElementById(elementId);
      if (selectedChip) {
        if (isCategory) {
          // Para Swiper en Angular 17
          const swiperEl = this.swiperRef()?.nativeElement;
          if (swiperEl) {
            swiperEl.swiper.slideTo(0);
          }
        } else {
          selectedChip.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
            inline: "start",
          });
        }
      }
    }, 0);
  }

  getImg(url: string) {
    return `${this.urlMedia}${url}`;
  }

  selectSection(id: number | null) {
    this.sectionService.setIdCategoryHomeFilter(id);
    this.sectionService.clearIdSubCategoryHomeFilter();
    if (id) {
      this.sectionService.filterSections(id);
    } else {
      this.sectionService.getSections();
    }
    this.scrollToChip("chip-category-" + id);
  }

  selectSubCategory(id: number | null) {
    this.sectionService.setIdSubCategoryHomeFilter(id);
    this.sectionService.clearPosts();
    if (id) {
      this.sectionService.filterSections(
        this.sectionData().idCategoryHomeFilter,
        id,
      );
    } else {
      this.sectionService.getSections();
    }
    this.scrollToChip(
      "chip-category-" + this.sectionData().idCategoryHomeFilter,
      true,
    );
  }

  loadpaginate() {
    if (this.sectionData().idSubCategoryHomeFilter) {
      this.sectionService.filterSections(
        this.sectionData().idCategoryHomeFilter,
        this.sectionData().idSubCategoryHomeFilter,
      );
    }
  }

  removeFilter() {
    this.sectionService.clearIdCategoryHomeFilter();
    this.sectionService.clearIdSubCategoryHomeFilter();
    this.sectionService.clearCategory();
    this.sectionService.clearSubCategory();
    this.sectionService.getSections();
  }

  removeSubCategory() {
    this.sectionService.clearIdSubCategoryHomeFilter();
    this.sectionService.filterSections(this.sectionData().idCategoryHomeFilter);
  }

  isUnLock(item: any) {
    return this.authService.isUnLock(item);
  }

  close() {
    this.modalService.closeAll();
  }

  get showLoadMoreButton() {
    const posts = this.sectionData().posts;
    const total = this.sectionData().total;

    // Mostrar botón mientras no hayamos cargado todos los posts
    return posts.length > 0 && posts.length < total;
  }
  //SCRIPT VENTANA AL LADO TYPE FORM ACTIVAR EN EL ONINIT CUANDO SE SOLICITE
  loadTypeformScript() {
    const script = document.createElement("script");
    script.src = "https://embed.typeform.com/next/embed.js";
    script.async = true;
    document.body.appendChild(script);
  }

  private showStreakInvitation(): void {
    this.isStreakModalOpen = true;
    const modalRef = this.modalService.openCustomModal(
      StreakInvitationModalComponent,
      {
        panelClass: "streak-invitation-dialog",
        maxWidth: "378px",
        width: "100%",
      },
    );

    modalRef.afterClosed().subscribe(() => {
      this.isStreakModalOpen = false;
    });
  }
}
