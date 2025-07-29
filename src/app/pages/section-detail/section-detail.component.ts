import {
  ChangeDetectionStrategy,
  Component,
  signal,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
  computed,
  HostListener,
  OnInit,
} from "@angular/core";
import { ActivatedRoute, Router, RouterModule } from "@angular/router";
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
import { UtilsService } from "@shared/utils/utils.service";

// Interfaz para los resultados del cálculo
interface CalculationResult {
  visiblePosts: Post[];
  showLoadMoreButton: boolean;
  hasMoreToShow: boolean;
  totalRows: number;
}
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
  private router = inject(Router);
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
  private containerWidthCache?: { windowWidth: number; width: number };
  categoryAct: any;
  url_img: string = "";
  title: string = "";
  category: string = "";

  // Configuración del componente de búsqueda
  public searchConfig: SearchConfig = {
    placeholder: "¿En qué te enfocarás hoy?",
    debounceTime: 500,
    minCharacters: 1,
    maxWidth: "350px",
    showOnMobile: true, // Permitir búsqueda en móvil para secciones
  };

  constructor() {
    this.filter_options.set(filter_options_data);
    this.routeActive.params.subscribe(({ slug }) => {
      localStorage.setItem("goback", "home/section/" + slug);
      this.id = slug;
      
      // Establecer SEO específico para la sección
      this.setSectionSEO(slug);
      
      // Usar redirect404 = true para redirigir automáticamente en caso de error
      this.sectionService.getSectionDetail(slug, true);
      this.sectionService.getSubCategories(slug, true);
    });
  }

  @HostListener("window:resize", ["$event"])
  onResize(): void {
    this.calculateRows();
    this.detectDevice();
  }

  ngOnInit() {
    this.detectDevice();
    this.sectionService
      .getSubCategoriesConslug(this.id)
      .subscribe({
        next: (response: any) => {
          // Verificar si la respuesta está vacía o no tiene datos válidos
          if (!response || response.length === 0 || !response[0]?.category?.id) {
            console.warn('Sección no encontrada, redirigiendo a 404');
            this.router.navigate(['/404']);
            return;
          }
          
          this.categoryAct = response[0].category.id;
          // Actualizar la configuración con el categoryId
          this.searchConfig = {
            ...this.searchConfig,
            categoryId: this.categoryAct,
          };
        },
        error: (error) => {
          console.error('Error al cargar la sección:', error);
          this.router.navigate(['/404']);
        }
      });
  }

  detectDevice() {
    const [isMobile] = this.utilsService.detectDevice();
    this.isMobile = isMobile;
  }

  /**
   * Calcula la distribución del layout de posts y determina cuáles mostrar inicialmente.
   * Optimizado con memoización y manejo adecuado de errores.
   */
  calculateRows(): void {
    const postsData = this.sectionData();

    if (!this.validateCalculationInputs(postsData)) {
      this.resetLayoutState();
      return;
    }

    const { postsDetail, pageDetail } = postsData;
    const windowWidth = window.innerWidth;

    // Verificar si debemos mostrar todos los posts (escenario de override)
    const showAllPostsOverride = this.shouldShowAllPosts(
      postsDetail.length,
      pageDetail ?? undefined
    );

    if (showAllPostsOverride) {
      this.applyCalculationResult({
        visiblePosts: postsDetail,
        showLoadMoreButton: false,
        hasMoreToShow: false,
        totalRows: 0,
      });
      return;
    }

    // Calcular layout de filas limitadas
    const result = this.calculateLimitedRowsResult(postsDetail, windowWidth);
    this.applyCalculationResult(result);
  }

  /**
   * Valida las entradas para el cálculo del layout
   */
  private validateCalculationInputs(postsData: SectionServiceData): boolean {
    return !!(postsData?.postsDetail?.length && window?.innerWidth > 0);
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
   * Determina si debemos mostrar todos los posts basado en reglas de negocio
   */
  private shouldShowAllPosts(postsCount: number, pageDetail?: number): boolean {
    return (postsCount > 20 && (pageDetail ?? 0) > 2) || !pageDetail;
  }

  /**
   * Calcula el ancho del contenedor con memoización para optimizar performance
   */
  private getContainerWidth(windowWidth: number): number {
    if (this.containerWidthCache?.windowWidth === windowWidth) {
      return this.containerWidthCache.width;
    }

    const width = this.utilsService.calculateContainerWidth(
      windowWidth,
      this.isMobile
    );
    this.containerWidthCache = { windowWidth, width };
    return width;
  }

  /**
   * Calcula el layout para el escenario de filas limitadas
   */
  private calculateLimitedRowsResult(
    postsDetail: Post[],
    windowWidth: number
  ): CalculationResult {
    const containerWidth = this.getContainerWidth(windowWidth);
    const rowLimit = this.isMobile ? 4 : 2;
    const marginBetweenPosts = 10;

    const initialVisiblePosts: Post[] = [];
    let totalWidth = 0;
    let rowCount = 1;

    for (const post of postsDetail) {
      const postWidth = this.utilsService.getPostWidth(
        post.postType.name,
        windowWidth,
        this.isMobile
      );

      // Verificar si necesitamos movernos a la siguiente fila
      if (totalWidth + postWidth + marginBetweenPosts > containerWidth) {
        rowCount++;
        totalWidth = 0;
      }

      totalWidth += postWidth + marginBetweenPosts;

      // Agregar post a la lista visible si está dentro del límite de filas
      if (rowCount <= rowLimit) {
        initialVisiblePosts.push(post);
      }
    }

    return {
      visiblePosts: initialVisiblePosts,
      showLoadMoreButton: rowCount > rowLimit,
      hasMoreToShow: initialVisiblePosts.length < postsDetail.length,
      totalRows: rowCount,
    };
  }

  /**
   * Aplica el resultado del cálculo a las propiedades del componente
   */
  private applyCalculationResult(result: CalculationResult): void {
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
    console.log("Selecting subcategory:", id);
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
        name: 'description',
        content: seoData.description
      });
    }
  }

  /**
   * Obtiene los datos de SEO basado en el slug de la sección
   */
  private getSEODataBySlug(slug: string): { title: string; description: string } | null {
    const seoMap: { [key: string]: { title: string; description: string } } = {
      'astrologia': {
        title: 'Taroscopo semanal | SoyZen',
        description: 'Descubre tu taroscopo semanal en SoyZen y conecta con la energía del momento. Prácticas de mindfulness y guía espiritual para tu bienestar.'
      },
      'yoga': {
        title: 'Clases de yoga online | SoyZen',
        description: 'Explora nuestras clases de yoga online para mejorar tu bienestar físico y mental. Practica con instructores expertos y conecta con tu equilibrio interior.'
      },
      'meditacion': {
        title: 'Meditación guiada online | SoyZen',
        description: 'Únete a nuestras meditaciones guiadas online en SoyZen. Relájate, reduce el estrés y encuentra paz interior con prácticas sencillas.'
      },
      'paz-mental': {
        title: 'Ejercicios para la paz mental | SoyZen',
        description: 'Encuentra ejercicios para la paz mental en SoyZen. Con nuestros psicólogos, relájate y equilibra tu mente en cualquier momento y lugar.'
      }
    };

    return seoMap[slug] || null;
  }
}
