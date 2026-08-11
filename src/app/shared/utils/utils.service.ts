import { Injectable } from "@angular/core";
import { Post } from "@interfaces/post";
import { TypeConfigGlobal } from "../interfaces/config-global.interface";

/**
 * Definición de los periodos del día
 */
export type DayPeriod = "MORNING" | "AFTERNOON" | "NIGHT";

/**
 * Definición de los tipos de posts
 */
export type PostType = "audio" | "video" | "blog";

// Interfaz para los resultados del cálculo de layout
export interface PostsLayoutResult {
  visiblePosts: Post[];
  showLoadMoreButton: boolean;
  hasMoreToShow: boolean;
  totalRows: number;
}

// Interfaz para la configuración del cálculo
export interface PostsLayoutConfig {
  posts: Post[];
  windowWidth: number;
  isMobile: boolean;
  marginBetweenPosts: number;
  pageInfo?: number | null;
  clickCount?: number;
}

interface PostWidthConfig {
  mobileRatio?: number;
  mobile?: number;
  desktop: number;
}

const POST_WIDTH_CONFIG: Record<PostType | "default", PostWidthConfig> = {
  audio: { mobileRatio: 0.44, desktop: 202 },
  video: { mobileRatio: 0.68, desktop: 310 },
  blog: { mobileRatio: 0.68, desktop: 372 },
  default: { mobile: 190, desktop: 202 },
} as const;

const LAYOUT_CONFIG = {
  CONTAINER_PADDING: 24,
  DESKTOP_CONTAINER_SCALE: 0.9,
} as const;

@Injectable({
  providedIn: "root",
})
export class UtilsService {
  /**
   * Detecta el tipo de dispositivo basándose en el user agent y el ancho de pantalla
   * @returns [isMobile, isTablet, isDesktop]
   */
  detectDevice(): [boolean, boolean, boolean] {
    const userAgent = navigator.userAgent;
    const screenWidth = window.innerWidth;

    // Detección por user agent
    const isMobileAgent = /Android|iPhone|iPod|BlackBerry|Windows Phone/i.test(
      userAgent
    );
    const isTabletAgent = /iPad|Tablet|PlayBook|Silk/i.test(userAgent);

    // Las laptops/monitores de escritorio con escalado de SO (p. ej. Windows
    // al 125%/150% en una pantalla de ~1440px) pueden achicar el viewport
    // CSS efectivo por debajo de 1280px sin ser un tablet real: siguen
    // usando mouse/trackpad (pointer: fine). Los tablets y teléfonos reales
    // (y el emulador de dispositivo de las DevTools) reportan el puntero
    // principal como "coarse". Usamos esta señal para no clasificar como
    // "tablet" a una laptop de escritorio solo por el ancho de su viewport.
    const hasCoarsePointer =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;

    // Detección por ancho de pantalla (breakpoints comunes)
    const isMobileScreen = screenWidth < 768;
    const isTabletScreen =
      screenWidth >= 768 && screenWidth < 1280 && hasCoarsePointer;
    const isDesktopScreen = !isMobileScreen && !isTabletScreen;

    // Lógica combinada
    const isMobile = isMobileAgent || (isMobileScreen && !isTabletAgent);
    const isTablet = isTabletAgent || (isTabletScreen && !isMobileAgent);
    let isDesktop = !isMobile && !isTablet && isDesktopScreen;

    // Asegurar que al menos uno sea true
    if (!isMobile && !isTablet && !isDesktop) {
      isDesktop = true;
    }

    return [isMobile, isTablet, isDesktop];
  }

  /**
   * Calcula el ancho del contenedor para propósitos de layout
   */
  calculateContainerWidth(windowWidth: number, isMobile: boolean): number {
    const scale = isMobile ? 1 : LAYOUT_CONFIG.DESKTOP_CONTAINER_SCALE;
    return windowWidth * scale - LAYOUT_CONFIG.CONTAINER_PADDING;
  }

  /**
   * Obtiene el ancho de un post basado en su tipo y dispositivo
   */
  getPostWidth(
    postType: string,
    windowWidth: number,
    isMobile: boolean
  ): number {
    if (windowWidth <= 0) {
      console.warn("Invalid window width, using fallback");
      return 200;
    }

    const type = postType as PostType;
    const config = POST_WIDTH_CONFIG[type] ?? POST_WIDTH_CONFIG.default;

    if (isMobile) {
      return config.mobileRatio
        ? config.mobileRatio * windowWidth
        : config.mobile ?? config.desktop;
    }

    return config.desktop;
  }

  /**
   * Calcula la distribución del layout de posts y determina cuáles mostrar inicialmente.
   * Centraliza la lógica utilizada tanto en home como en section-detail.
   *
   * @param config - Configuración para el cálculo del layout
   * @returns Resultado del cálculo con posts visibles y información de estado
   */
  calculatePostsLayout(config: PostsLayoutConfig): PostsLayoutResult {
    // Validar inputs
    if (!this.validateLayoutInputs(config)) {
      return this.getEmptyLayoutResult();
    }

    const {
      posts,
      windowWidth,
      isMobile,
      marginBetweenPosts,
      pageInfo,
      clickCount,
    } = config;

    // Verificar si debemos mostrar todos los posts (escenario de override)
    const showAllPostsOverride = this.shouldShowAllPosts(
      posts.length,
      pageInfo,
      clickCount
    );

    if (showAllPostsOverride) {
      return {
        visiblePosts: posts,
        showLoadMoreButton: false,
        hasMoreToShow: false,
        totalRows: 0,
      };
    }

    // Calcular layout de filas limitadas
    return this.calculateLimitedRowsLayout(
      posts,
      windowWidth,
      isMobile,
      marginBetweenPosts
    );
  }

  /**
   * Valida las entradas para el cálculo del layout
   */
  private validateLayoutInputs(config: PostsLayoutConfig): boolean {
    return !!(
      config?.posts?.length &&
      config.windowWidth > 0 &&
      typeof config.isMobile === "boolean" &&
      config.marginBetweenPosts >= 0
    );
  }

  /**
   * Retorna un resultado vacío cuando no hay datos válidos
   */
  private getEmptyLayoutResult(): PostsLayoutResult {
    return {
      visiblePosts: [],
      showLoadMoreButton: false,
      hasMoreToShow: false,
      totalRows: 0,
    };
  }

  /**
   * Determina si debemos mostrar todos los posts basado en reglas de negocio
   */
  private shouldShowAllPosts(
    postsCount: number,
    pageInfo?: number | null,
    clickCount?: number
  ): boolean {
    // Lógica específica para home (incluye clickCount)
    if (clickCount !== undefined) {
      return (
        postsCount > 20 ||
        (postsCount < 20 &&
          !pageInfo &&
          clickCount === 1 &&
          ((pageInfo ?? 0) > 2 || !pageInfo))
      );
    }

    // Lógica específica para section-detail
    return (postsCount > 20 && (pageInfo ?? 0) > 2) || !pageInfo;
  }

  /**
   * Calcula el layout para el escenario de filas limitadas
   */
  private calculateLimitedRowsLayout(
    posts: Post[],
    windowWidth: number,
    isMobile: boolean,
    marginBetweenPosts: number
  ): PostsLayoutResult {
    const containerWidth = this.calculateContainerWidth(windowWidth, isMobile);
    const rowLimit = isMobile ? 4 : 2;

    const visiblePosts: Post[] = [];
    let totalWidth = 0;
    let rowCount = 1;

    for (const post of posts) {
      const postWidth = this.getPostWidth(
        post.postType.name,
        windowWidth,
        isMobile
      );

      // Verificar si necesitamos movernos a la siguiente fila
      if (totalWidth + postWidth + marginBetweenPosts > containerWidth) {
        rowCount++;
        totalWidth = 0;
      }

      totalWidth += postWidth + marginBetweenPosts;

      // Agregar post a la lista visible si está dentro del límite de filas
      if (rowCount <= rowLimit) {
        visiblePosts.push(post);
      }
    }

    return {
      visiblePosts,
      showLoadMoreButton: rowCount > rowLimit,
      hasMoreToShow: visiblePosts.length < posts.length,
      totalRows: rowCount,
    };
  }

  /**
   * Obtiene el título por defecto según el tipo de configuración global.
   * Centraliza los títulos para mantener consistencia en toda la aplicación.
   *
   * @param type - Tipo de configuración global
   * @returns Título por defecto para el tipo especificado
   */
  getDefaultTermsTitle(type: TypeConfigGlobal): string {
    switch (type) {
      case TypeConfigGlobal.TermsAndConditions:
        return "Términos y Condiciones";
      case TypeConfigGlobal.TermsAndConditionsTryAndBuy:
        return "T&C período de prueba gratuito";
      case TypeConfigGlobal.CookiePolicy:
        return "Políticas de Cookies";
      case TypeConfigGlobal.PrivacyPolicy:
        return "Políticas de Privacidad";
      default:
        return "Términos y Condiciones";
    }
  }

  /**
   * Utilidad para obtener la hora actual o de una fecha específica
   * Útil para testing: puedes pasarle una fecha para ver si el mensaje cambia.
   */
  getCurrentTime(fecha: Date = new Date()): number {
    return fecha.getHours();
  }

  /**
   * Clasificador de periodos (Reutilizable para lógica de negocio)
   * Maneja el rango de la noche (7pm a 4:59am) que cruza la medianoche.
   */
  getDayPeriod(hora: number): DayPeriod {
    if (hora >= 5 && hora < 12) return "MORNING";
    if (hora >= 12 && hora < 19) return "AFTERNOON";
    return "NIGHT"; // De 19:00 a 04:59
  }
}
