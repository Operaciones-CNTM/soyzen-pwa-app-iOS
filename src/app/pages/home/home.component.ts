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
import { MatChipsModule } from "@angular/material/chips";
import { Title, Meta } from "@angular/platform-browser";
import { MatIconModule } from "@angular/material/icon";
import { SkeletonSectionComponent } from "@shared/components/skeleton_section/skeleton_section.component";
import { CollaboratorsComponent } from "./components/collaborators/collaborators.component";
import { SectionService, SectionServiceData } from "@services/section.service";
import { SectionHomeComponent } from "./components/section_home/section_home.component";
import { environment } from "../../../environments/environment";
import { FormsModule } from "@angular/forms";
import { notifyItem } from "@interfaces/notify-item";
import { AuthService, Roles } from "@services/auth.service";
import { RoleService } from "../../services/role.service";
import { ModalService } from "@shared/services/modal.service";
import { SnackbarService, SHOW_ACCOUNT_DELETED_SNACKBAR_KEY } from "@shared/services/snackbar.service";
import { UtilsService } from "@shared/utils/utils.service";
import { CardComponent } from "@shared/components/card/card.component";
import { CardArticleComponent } from "@shared/components/card_article/card_article.component";
import { Swiper } from "swiper";
import { LocationService } from "../../shared/services/location.service";
import {
  SearchComponent,
  SearchConfig,
} from "@shared/components/search/search.component";
import { DigitalLibraryComponent } from "./components/digital_library/digital_library.component";
import { WelcomeBannerComponent } from "./components/welcome-banner/welcome-banner.component";
import { GamificationService } from "@shared/services/gamification.service";
import { StreakInvitationModalComponent } from "@shared/components/streak-invitation-modal/streak-invitation-modal.component";
import { PainPointsComponent } from "./components/pain-points/pain-points.component";
import { LearnAndConnectComponent } from "./components/learn-and-connect/learn-and-connect.component";
import { TuEspacioComponent } from "./components/tu-espacio/tu-espacio.component";
import { SeleccionParaTiComponent } from "./components/seleccion-para-ti/seleccion-para-ti.component";
import { MOOD_ZEN_SECTION_NAME } from "./components/seleccion-para-ti/seleccion-para-ti.constants";
import { PainPointsSubscriberComponent } from "./components/pain-points-subscriber/pain-points-subscriber.component";

/** Secciones legacy ocultas en Home para todos los roles (SoyZen 3.0). */
const HIDDEN_HOME_SECTIONS = [
  "mood zen del dia",
  "ellas son tus guias",
  "ellos son tus guias",
  "taroscopo",
  "yoga con alegria",
  "5 min de paz",
  "5 minutos de paz",
  "psiquiatips",
  "psicquiatips",
] as const;

@Component({
  selector: "app-home",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatChipsModule,
    MatIconModule,
    SkeletonSectionComponent,
    CollaboratorsComponent,
    SectionHomeComponent,
    CardComponent,
    CardArticleComponent,
    SearchComponent,
    DigitalLibraryComponent,
    WelcomeBannerComponent,
    PainPointsComponent,
    LearnAndConnectComponent,
    TuEspacioComponent,
    SeleccionParaTiComponent,
    PainPointsSubscriberComponent,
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
  scriptLoaded = signal<boolean>(false);
  isVenezuela = signal<boolean>(true);
  countryName = signal<string>("");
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

  // Configuración del nuevo componente de búsqueda
  public searchConfig: SearchConfig = {
    placeholder: "¿En qué te enfocarás hoy?",
    debounceTime: 500,
    minCharacters: 1,
    hideOnRoutes: ["section", "programa", "profile"],
    maxWidth: "361px",
    showOnMobile: true,
    showOnDesktop: false, // Solo mostrar en móvil, ya que en desktop aparece en el header
  };
  private titleService = inject(Title);
  private metaService = inject(Meta);
  private gamificationService = inject(GamificationService);
  private snackbarService = inject(SnackbarService);
  private isStreakModalOpen = false;

  constructor(
    private readonly locationService: LocationService,
    private readonly modalService: ModalService,
    private readonly utilsService: UtilsService,
  ) {
    // Usar los valores del servicio centralizado
    this.isVenezuela.set(this.locationService.isInVenezuela);
    this.countryName.set(this.locationService.countryName);

    // Suscribirse a cambios en el estado de Venezuela
    this.locationService.isVenezuela$.subscribe((isVE) => {
      this.isVenezuela.set(isVE);
    });

    // Suscribirse a cambios en el nombre del país
    this.locationService.countryName$.subscribe((name) => {
      this.countryName.set(name);
    });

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
    // Establecer el title tag
    this.titleService.setTitle(
      "Ejercicios para el bienestar cuerpo y mente | SoyZen",
    );

    // Establecer el meta description
    this.metaService.updateTag({
      name: "description",
      content:
        "Conéctate con tu bienestar en cuerpo y mente. Encuentra paz, equilibrio y claridad en tu vida. Suscríbete y comienza tu viaje hacia una vida más plena.",
    });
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

  /** Mood Zen se muestra en app-seleccion-para-ti para suscriptores. */
  isMoodZenInSeleccionParaTi(section: { name?: string } | null | undefined): boolean {
    return this.isSubscriber() && section?.name === MOOD_ZEN_SECTION_NAME;
  }

  /**
   * Oculta secciones legacy (+ publicidad) en Home para invitado,
   * registrado y suscriptor. Mood Zen en suscriptor va a Selección para ti.
   */
  isHiddenHomeSection(section: { name?: string } | null | undefined): boolean {
    const normalized = this.normalizeSectionName(section?.name);
    if ((HIDDEN_HOME_SECTIONS as readonly string[]).includes(normalized)) {
      return true;
    }
    // Variantes tipo "5 min de paz" / "5 minutos de paz"
    if (/^5\s*min(utos)?\s+de\s+paz$/.test(normalized)) {
      return true;
    }
    // Por si el nombre exacto de Mood Zen no normaliza igual
    if (section?.name === MOOD_ZEN_SECTION_NAME) {
      return true;
    }
    return false;
  }

  shouldShowSection(section: any): boolean {
    if (this.isHiddenHomeSection(section)) {
      return false;
    }
    // Verificamos si la sección tiene una categoría con id 8 (Astrología)
    if (
      section?.category?.id === 8 ||
      section?.category?.name?.toLowerCase() === "astrología" ||
      section?.category?.slug?.includes("astrologia")
    ) {
      return this.isVenezuela();
    }
    return true;
  }

  private normalizeSectionName(name: string | null | undefined): string {
    return (name || "")
      .toLocaleLowerCase("es-ES")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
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
