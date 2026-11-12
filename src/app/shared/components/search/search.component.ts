import { CommonModule } from "@angular/common";
import {
  Component,
  inject,
  signal,
  viewChild,
  ElementRef,
  computed,
  Renderer2,
  input,
  output,
  OnDestroy,
  HostListener,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { MatIconModule } from "@angular/material/icon";
import { Subject, debounceTime, takeUntil, filter } from "rxjs";
import { Router, NavigationEnd } from "@angular/router";
import { environment } from "../../../../environments/environment";
import { SectionService } from "@services/section.service";
import { PostMediaType, Post } from "@interfaces/post";
import { AuthService, Roles } from "@services/auth.service";
import { UtilsService } from "@shared/utils/utils.service";
import { ModalService } from "@shared/services/modal.service";
import { SkipAutoTranslateDirective } from "@shared/directives/skip-auto-translate.directive";
import { NavigationService } from "@shared/services/navigation.service";
import { RoleService } from "../../../services/role.service";

/**
 * Representa un elemento de resultado de búsqueda
 * @interface SearchItem
 */
export interface SearchItem {
  id: string;
  title: string;
  category: string;
  thumbnail: string;
  slug: string;
  posttype: PostMediaType;
  tier: string;
  audioUrl?: string;
  videoUrl?: string;
  resolvedLanguage?: string | null;
}

/**
 * Configuración para personalizar el comportamiento del componente de búsqueda
 * @interface SearchConfig
 */
export interface SearchConfig {
  placeholder?: string;
  showOnRoutes?: string[];
  hideOnRoutes?: string[];
  /** Tiempo en milisegundos */
  debounceTime?: number;
  minCharacters?: number;
  maxWidth?: string;
  categoryId?: number;
  showOnMobile?: boolean;
  showOnDesktop?: boolean;
}

/**
 * Componente de búsqueda reutilizable con soporte para debounce, filtrado por rutas y detección de dispositivos
 *
 * @class SearchComponent
 * @implements {OnDestroy}
 *
 * @description Este componente proporciona funcionalidad de búsqueda con las siguientes características:
 * - Búsqueda con debounce configurable
 * - Filtrado por rutas para mostrar/ocultar el componente
 * - Detección automática de dispositivos (móvil, tablet, escritorio)
 * - Control de acceso basado en roles
 * - Búsqueda global o por categoría específica
 *
 * @example
 * ```html
 * <app-search
 *   [config]="{
 *     placeholder: 'Buscar contenido...',
 *     debounceTime: 300,
 *     minCharacters: 2,
 *     showOnMobile: true
 *   }"
 *   (searchStateChange)="onSearchStateChange($event)">
 * </app-search>
 * ```
 */
@Component({
  selector: "app-search",
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, SkipAutoTranslateDirective],
  templateUrl: "./search.component.html",
  styleUrls: ["./search.component.scss", "./search-mobile.component.scss"],
})
export class SearchComponent implements OnDestroy {
  config = input<SearchConfig>({
    placeholder: "¿En qué te enfocarás hoy?",
    debounceTime: 500,
    minCharacters: 1,
  });

  /** Emite true cuando se abre el panel, false cuando se cierra */
  searchStateChange = output<boolean>();

  inputSearch = viewChild.required<ElementRef>("inputSearch");
  inputRef = viewChild<ElementRef>("inputRef");
  searchResults = viewChild<ElementRef>("searchResults");

  private readonly router = inject(Router);
  private readonly renderer = inject(Renderer2);
  private readonly sectionService = inject(SectionService);
  private readonly utilsService = inject(UtilsService);
  private readonly modalService = inject(ModalService);
  private readonly navigationService = inject(NavigationService);
  private authService = inject(AuthService);
  readonly roleService = inject(RoleService);

  searchText = signal<string>("");
  listSearch = signal<SearchItem[] | null>(null);
  showSearch = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  currentRoute = signal<string>("");
  userRole = signal<string | null>("");
  isMobile = signal<boolean>(false);
  isTablet = signal<boolean>(false);
  isDesktop = signal<boolean>(false);
  isEditing = signal<boolean>(false);

  shouldShowSearch = computed(() => {
    const config = this.config();
    const route = this.currentRoute();

    if (
      config.hideOnRoutes?.some((hiddenRoute) => route.includes(hiddenRoute))
    ) {
      return false;
    }

    if (config.showOnRoutes?.length) {
      return config.showOnRoutes.some((showRoute) => route.includes(showRoute));
    }

    return true;
  });

  shouldShowOnMobile = computed(() => {
    const config = this.config();
    return config.showOnMobile ?? false;
  });

  shouldShowOnDesktop = computed(() => {
    const config = this.config();
    return config.showOnDesktop ?? true;
  });

  sectionData = computed(() => this.sectionService.sectionData());

  private inputSubject = new Subject<string>();
  private destroySubject = new Subject<void>();
  private urlMedia = environment.urlMedia;
  public roles = Roles;

  /**
   * Constructor del componente SearchComponent
   * Inicializa los servicios, configura los listeners y suscripciones
   */
  constructor() {
    this.detectDevice();

    this.inputSubject
      .pipe(
        debounceTime(this.config().debounceTime || 500),
        takeUntil(this.destroySubject),
      )
      .subscribe((searchValue: string) => {
        this.performSearch(searchValue);
      });

    this.renderer.listen("window", "click", (e: Event) => {
      if (
        this.showSearch() &&
        e.target !== this.inputSearch()?.nativeElement &&
        this.searchResults() &&
        e.target !== this.searchResults()?.nativeElement
      ) {
        this.showSearch.set(false);
        this.searchStateChange.emit(false);
      }
    });

    this.currentRoute.set(this.router.url);
    this.userRole.set(localStorage.getItem("role"));

    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntil(this.destroySubject),
      )
      .subscribe((event) => {
        this.currentRoute.set((event as NavigationEnd).url);
      });
  }

  /**
   * Getter que retorna el ancho máximo configurado para el componente
   * @returns {string} El ancho máximo o 'auto' por defecto
   */
  get maxWidth(): string {
    return this.config().maxWidth || "auto";
  }

  /**
   * Maneja el evento de redimensionamiento de ventana
   * Actualiza la detección de dispositivo
   * @param {Event} event - Evento de redimensionamiento (no utilizado)
   */
  @HostListener("window:resize", ["$event"])
  onResize(): void {
    this.detectDevice();
  }

  /**
   * Método del ciclo de vida OnDestroy
   * Limpia las suscripciones para evitar memory leaks
   */
  ngOnDestroy(): void {
    this.destroySubject.next();
    this.destroySubject.complete();
  }

  /**
   * Maneja los cambios en el input de búsqueda
   * Actualiza el texto de búsqueda y dispara la búsqueda si cumple los criterios
   * @param {Event} event - Evento del input
   */
  onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const text = target.value;
    this.searchText.set(text);

    // Manejar la lógica de búsqueda aquí en lugar de en el effect
    if (text.length >= (this.config().minCharacters || 1)) {
      this.inputSubject.next(text);
    } else {
      this.listSearch.set(null);
      this.showSearch.set(false);
      this.searchStateChange.emit(false);
    }
  }

  /**
   * Maneja el evento de foco en el input
   * Muestra los resultados de búsqueda si hay texto y resultados disponibles
   */
  onFocus(): void {
    if (this.searchText() !== "" && this.listSearch()) {
      this.showSearch.set(true);
      this.searchStateChange.emit(true);
    }
  }

  /**
   * Construye la URL completa de una imagen
   * @param {string} img - Ruta relativa de la imagen
   * @returns {string} URL completa de la imagen
   */
  getImage(img: string): string {
    return `${this.urlMedia}${img}`;
  }

  /**
   * Limpia completamente el estado de búsqueda
   * Resetea texto, resultados y oculta el panel de búsqueda
   */
  clearSearch(): void {
    this.searchText.set("");
    this.listSearch.set(null);
    this.showSearch.set(false);
    this.searchStateChange.emit(false);
  }

  /**
   * Actualiza la ruta actual del componente
   * @param {string} route - Nueva ruta a establecer
   */
  updateCurrentRoute(route: string): void {
    this.currentRoute.set(route);
  }

  /**
   * Actualiza el rol del usuario
   * @param {string} role - Nuevo rol del usuario
   */
  updateUserRole(role: string): void {
    this.userRole.set(role);
  }

  /**
   * Maneja el click en un elemento de los resultados de búsqueda
   * @param {SearchItem} item - Elemento seleccionado de la búsqueda
   */
  onItemClick(item: SearchItem): void {
    this.handleContentOpen(item);

    this.showSearch.set(false);
    this.searchStateChange.emit(false);
  }

  /**
   * Maneja la apertura de contenido verificando permisos de acceso
   * @private
   * @param {SearchItem} item - Elemento a abrir
   */
  private handleContentOpen(item: SearchItem): void {
    // Crear objeto mínimo compatible con AuthService.isUnLock
    const mockPost = { tier: { name: item.tier } } as Post;

    if (this.authService.isUnLock(mockPost)) {
      this.navigationService.navigateToContent(item);
    } else {
      this.modalService.openSubscriptionModal();
    }
  }

  /**
   * Detecta el tipo de dispositivo y actualiza los signals correspondientes
   * @private
   */
  private detectDevice(): void {
    const [isMobile, isTablet, isDesktop] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
    this.isTablet.set(isTablet);
    this.isDesktop.set(isDesktop);
  }

  /**
   * Ejecuta la búsqueda en el servicio y procesa los resultados
   * @private
   * @param {string} searchValue - Valor a buscar
   */
  private performSearch(searchValue: string): void {
    if (searchValue === "") {
      this.listSearch.set(null);
      this.showSearch.set(false);
      this.searchStateChange.emit(false);
      return;
    }

    this.isLoading.set(true);

    const categoryId = this.config().categoryId;

    // Determinar si es búsqueda global o por categoría
    const searchObservable = categoryId
      ? this.sectionService.searchPosts(searchValue, categoryId.toString())
      : this.sectionService.searchPosts(searchValue);

    searchObservable.subscribe((res: any[]) => {
      const formattedData: SearchItem[] = res.map((item: any) => {
        const searchTerms = [searchValue];
        item.title = item.title.replace(
          new RegExp(searchTerms.join("|"), "gi"),
          (match: string) =>
            `<b class="text-[14px] leading-[19.07px]">${match}</b>`,
        );
        return item;
      });

      this.listSearch.set(formattedData);
      this.showSearch.set(true);
      this.isLoading.set(false);
      this.searchStateChange.emit(true);
    });
  }

  /**
   * Habilita el modo de edición y enfoca el input
   */
  enableEditing(): void {
    this.isEditing.set(true);
    setTimeout(() => {
      const inputElement = this.inputRef()?.nativeElement;
      if (inputElement) {
        inputElement.focus();
      }
    }, 0);
  }

  /**
   * Deshabilita el modo de edición y actualiza el texto de búsqueda
   * @param {any} event - Evento del input
   */
  disableEditing(event: any): void {
    this.isEditing.set(false);
    const value = event.target.value;
    this.searchText.set(value);
  }
}
