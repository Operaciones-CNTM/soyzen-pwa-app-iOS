import {
  ChangeDetectionStrategy,
  Component,
  signal,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  computed,
  effect,
  HostListener,
  OnInit,
} from "@angular/core";
import { ActivatedRoute, RouterModule } from "@angular/router";
import { Title, Meta } from "@angular/platform-browser";
import { FilterOption } from "@interfaces/filter_option.interface";
import { filter_options_data } from "../home/data/filter_options_data";
import { MatChipsModule } from "@angular/material/chips";
import { AuthService, Roles } from "@services/auth.service";
import { CardComponent } from "@shared/components/card/card.component";
import { SectionService, SectionServiceData } from "@services/section.service";
import { environment } from "../../../environments/environment";
import { SectionDetailSwiperComponent } from "./section-detail-swiper/section-detail-swiper.component";
import { SectionDetailType } from "@interfaces/section_detail";
import { DomSanitizer } from "@angular/platform-browser";
import { FormsModule } from "@angular/forms";
import { Post } from "@interfaces/post";
import { CardArticleComponent } from "@shared/components/card_article/card_article.component";
import { SkeletonSectionComponent } from "@shared/components/skeleton_section/skeleton_section.component";
import {
  SearchComponent,
  SearchConfig,
} from "@shared/components/search/search.component";
import { UtilsService, PostsLayoutResult } from "@shared/utils/utils.service";
import { ChipSliderComponent } from "@shared/components/chip-slider/chip-slider.component";

@Component({
  selector: "app-section-detail",
  standalone: true,
  imports: [
    SectionDetailSwiperComponent,
    MatChipsModule,
    RouterModule,
    FormsModule,
    CardComponent,
    CardArticleComponent,
    SkeletonSectionComponent,
    SearchComponent,
    ChipSliderComponent,
  ],
  templateUrl: "./section-detail.component.html",
  styleUrls: [
    "./section-detail.component.scss",
    "./section-detail-mobile.component.scss",
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export default class SectionDetailComponent implements OnInit {
  isMobile: boolean = false;
  isShow: boolean = false;

  private routeActive = inject(ActivatedRoute);
  private sectionService = inject(SectionService);
  private authSevice = inject(AuthService);
  private readonly utilsService = inject(UtilsService);
  private titleService = inject(Title);
  private metaService = inject(Meta);

  filter_options = signal<FilterOption[]>([]);
  public subscribe = localStorage.getItem("role") == Roles.SUBSCRIBE;
  public sectionData = computed<SectionServiceData>(() =>
    this.sectionService.sectionData()
  );
  public subcategorySelect = signal<number | null>(null);
  public sectionDetailType = SectionDetailType;
  public urlMedia = environment.urlMedia;
  private sanitizer = inject(DomSanitizer);
  private id: string = "";
  public showLoadMoreButton: boolean = false;
  postsForTwoColumns: Post[] = [];
  categoryAct: number | null = null;
  url_img: string = "";
  title: string = "";
  category: string = "";

  // Configuración del componente de búsqueda
  public searchConfig: SearchConfig = {
    placeholder: "¿En qué te enfocarás hoy?",
    debounceTime: 500,
    minCharacters: 1,
    maxWidth: "350px",
    showOnMobile: true,
    showOnDesktop: false,
  };

  constructor() {
    this.filter_options.set(filter_options_data);

    // Aquí sincronizamos el categoryId para el SearchComponent desde sectionData.subcategoriesDetail.
    effect(() => {
      const subcategoriesDetail = this.sectionData().subcategoriesDetail;
      const categoryId: number | null =
        subcategoriesDetail?.[0]?.category?.id ?? null;

      if (!categoryId) {
        // Si todavía no hay data (o se limpió por cambio de ruta), evitar usar un categoryId anterior
        if (this.categoryAct !== null) {
          this.categoryAct = null;
          this.searchConfig = {
            ...this.searchConfig,
            categoryId: undefined,
          };
        }
        return;
      }

      if (this.categoryAct === categoryId) return;

      this.categoryAct = categoryId;
      this.searchConfig = {
        ...this.searchConfig,
        categoryId: this.categoryAct,
      };
    });
  }

  @HostListener("window:resize", ["$event"])
  onResize(): void {
    this.calculateRows();
    this.detectDevice();
  }

  ngOnInit() {
    this.detectDevice();

    this.routeActive.params.subscribe(({ slug }) => {
      localStorage.setItem("goback", "home/section/" + slug);
      this.id = slug;

      // Resetear la categoría para evitar búsquedas con datos previos mientras carga la nueva sección
      this.categoryAct = null;
      this.searchConfig = {
        ...this.searchConfig,
        categoryId: undefined,
      };

      // Establecer SEO específico para la sección
      this.setSectionSEO(slug);

      // Usar redirect404 = true para redirigir automáticamente en caso de error
      this.sectionService.getSectionDetail(slug, true);
      this.sectionService.getSubCategories(slug, true);
    });
  }

  detectDevice() {
    const [isMobile, isTablet] = this.utilsService.detectDevice();
    this.isMobile = isMobile || isTablet;
  }

  /**
   * Calcula la distribución del layout de posts utilizando el método centralizado del UtilsService.
   */
  calculateRows(): void {
    const postsData = this.sectionData();
    const windowWidth = window.innerWidth;

    if (!postsData?.postsDetail?.length || windowWidth <= 0) {
      this.resetLayoutState();
      return;
    }

    const layoutResult: PostsLayoutResult =
      this.utilsService.calculatePostsLayout({
        posts: postsData.postsDetail,
        windowWidth: windowWidth,
        isMobile: this.isMobile,
        marginBetweenPosts: 10, // Margen específico para section-detail
        pageInfo: postsData.pageDetail,
        // No incluimos clickCount porque section-detail no lo usa
      });

    this.applyCalculationResult(layoutResult);
  }

  /**
   * Resetea el estado del layout cuando no hay datos válidos disponibles
   */
  private resetLayoutState(): void {
    this.postsForTwoColumns = [];
    this.showLoadMoreButton = false;
    this.isShow = false;
  }

  /**
   * Aplica el resultado del cálculo a las propiedades del componente
   */
  private applyCalculationResult(result: PostsLayoutResult): void {
    this.postsForTwoColumns = result.visiblePosts;
    this.showLoadMoreButton = result.showLoadMoreButton;
    this.isShow = result.hasMoreToShow;
  }

  transform(html: string): any {
    return this.sanitizer.bypassSecurityTrustHtml(html);
  }

  getImg(url: string | null) {
    return `${this.urlMedia}${url}`;
  }

  getBgByUrl(url: string | null) {
    const sectionDetail = this.sectionData().sectionDetail || "";
    const currentUrl = window.location.href;
    const currentDomain = window.location.hostname;
    if (currentUrl.includes("qa") || currentDomain.includes("localhost")) {
      if (
        sectionDetail &&
        (sectionDetail.name === "Astrología" ||
          sectionDetail.name === "Astrologia")
      ) {
        return `url("https://dev-media.soyzen.com/thumbnails/1720707894068-BG-Mood-Zen-(10).png")`;
      }
    }

    return `url(${this.urlMedia}${url})`;
  }

  isUnLock(item: any) {
    return !this.authSevice.isUnLock(item);
  }

  selectSubCategory(id: number | null) {
    this.subcategorySelect.set(id);
    this.sectionService.clearPostDetail();

    if (id) {
      this.sectionService.getPostDetail(id);
    } else {
      this.sectionService.getSectionDetail(this.id, true);
    }
  }

  loadpaginate() {
    if (this.subcategorySelect()) {
      this.sectionService.getPostDetail(this.subcategorySelect());
    }
  }

  removeFilter() {
    this.subcategorySelect.set(null);
    this.sectionService.clearPostDetail();
    this.sectionService.getSectionDetail(this.id, true);
  }

  get showLoadMoreButton2() {
    const posts = this.sectionData();
    return (
      posts.postsDetail?.length > 0 && posts.postsDetail.length < posts.total
    );
  }

  /**
   * Establece el SEO específico para cada sección basado en el slug
   */
  private setSectionSEO(slug: string): void {
    const seoData = this.getSEODataBySlug(slug);

    if (seoData) {
      this.titleService.setTitle(seoData.title);
      this.metaService.updateTag({
        name: "description",
        content: seoData.description,
      });
    }
  }

  /**
   * Obtiene los datos de SEO basado en el slug de la sección
   */
  private getSEODataBySlug(
    slug: string
  ): { title: string; description: string } | null {
    const seoMap: { [key: string]: { title: string; description: string } } = {
      astrologia: {
        title: "Taroscopo semanal | SoyZen",
        description:
          "Descubre tu taroscopo semanal en SoyZen y conecta con la energía del momento. Prácticas de mindfulness y guía espiritual para tu bienestar.",
      },
      yoga: {
        title: "Clases de yoga online | SoyZen",
        description:
          "Explora nuestras clases de yoga online para mejorar tu bienestar físico y mental. Practica con instructores expertos y conecta con tu equilibrio interior.",
      },
      meditacion: {
        title: "Meditación guiada online | SoyZen",
        description:
          "Únete a nuestras meditaciones guiadas online en SoyZen. Relájate, reduce el estrés y encuentra paz interior con prácticas sencillas.",
      },
      "paz-mental": {
        title: "Ejercicios para la paz mental | SoyZen",
        description:
          "Encuentra ejercicios para la paz mental en SoyZen. Con nuestros psicólogos, relájate y equilibra tu mente en cualquier momento y lugar.",
      },
    };

    return seoMap[slug] || null;
  }
}
