import { CommonModule } from '@angular/common';
import { Component, HostListener, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { TypeViews } from '@shared/interfaces/test.interface';
import { PostService } from '../../../shared/services/posts.service';
import { environment } from '../../../../environments/environment';
import { toSignal } from '@angular/core/rxjs-interop';
import { Category, Post } from '@shared/interfaces/post';
import { Subcategory } from '@shared/interfaces/section_detail';
import { Router, RouterModule } from '@angular/router';
import { UtilsService } from '../../../shared/utils/utils.service';
import { MatChipsModule } from '@angular/material/chips';
import { SkipAutoTranslateDirective } from '@shared/directives/skip-auto-translate.directive';
import { SectionService } from '@shared/services/section.service';

@Component({
  selector: 'app-biblioteca',
  imports: [MatIconModule, CommonModule, MatChipsModule, RouterModule, SkipAutoTranslateDirective],
  templateUrl: './biblioteca.component.html',
  styleUrl: './biblioteca.component.scss',
  standalone: true,
})
export default class BibliotecaComponent {
  public _typeViews = TypeViews;
  public typeView = signal<string>(TypeViews.grid);
  public resources3 = signal<any>([]);
  public isFilterMobileShow = signal<boolean>(false);
  public isLoading = signal<boolean>(false);
  private _postService = inject(PostService);
  private sectionService = inject(SectionService);
  private router = inject(Router);
  private _utilsService = inject(UtilsService);
  deviceInfo: any = null;
  isMobile: boolean = false;
  isTablet: boolean = false;
  isDesktop: boolean = false;
  public resourcesCategories = this._postService.categories;

  public resources = this._postService.posts;

  // public resourcesCategories = this._postService.categories;

  public selectedCategorySlugs: Set<string> = new Set<string>();
  public selectedSubCategorySlugs: Set<string> = new Set<string>();

  private urlMedia = environment.urlMedia;
  public loading = true;

  constructor() {
    this.loading = true;

    this._postService.loadPostsByType('Resource', 10, 'asc', () => {
      this.loading = false;
    });
    // this._postService.loadPostsByCategories('Resource', 'entrenamiento', null, 10, 'asc');
    this._postService.loadCategoryPost(
      () => {
        // this.loading = false;
      },
      this.isMobile ? 'mobile' : 'desktop',
    );
  }

  ngOnInit(): void {
    this.detectDevice();
  }
  @HostListener('window:resize')
  listenResize(): void {
    this.detectDevice();
  }

  detectDevice(): void {
    [this.isMobile, this.isTablet, this.isDesktop] = this._utilsService.detectDevice();
  }

  openCategory(category: any) {
    if (category) {
      category.open = !category.open;
    }
  }
  removeAllFilter() {
    this.selectedCategorySlugs.clear();
    this.selectedSubCategorySlugs.clear();
    this._postService.loadPostsByCategories('Resource', null, null, 10, 'asc', 1);
  }

  toggleIsFilterMobileShow() {
    this.isFilterMobileShow.set(!this.isFilterMobileShow());
  }

  kebabToCapitalizedWords(str: any) {
    const cadena: string = typeof str == 'string' ? str : str?.slug;

    return cadena
      ? cadena
          .split('-') // Divide por el guion
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1)) // Capitaliza cada palabra
          .join(' ')
      : cadena; // Une con espacios
  }

  getCatsAndSubcats() {
    return [...this.selectedCategorySlugs, ...this.selectedSubCategorySlugs];
  }

  // Toggle categoría expandida
  toggleCategory(category: any, type: string, catOrSub: string = 'cat') {
    this.isLoading.set(true);

    let slug: string | null = null;

    if (type == 'checkbox' && typeof category != 'string') {
      slug = category?.slug;
      // Actualizar también la propiedad selected de la categoría
      category.selected = !category.selected;
    } else if (type == 'pills' && typeof category == 'string') {
      slug = category;
      // Buscar la categoría en el array y actualizar su estado
      this.resourcesCategories().forEach(cat => {
        if (cat.slug === slug) {
          cat.selected = false;
        }
        cat.subcategories?.forEach((sub: any) => {
          if (sub.slug === slug) {
            sub.selected = false;
          }
        });
      });
    }

    if (slug) {
      if (catOrSub == 'cat') {
        if (this.selectedCategorySlugs.has(slug)) {
          this.selectedCategorySlugs.delete(slug);
        } else {
          this.selectedCategorySlugs.add(slug);
        }
      } else {
        if (this.selectedSubCategorySlugs.has(slug)) {
          this.selectedSubCategorySlugs.delete(slug);
        } else {
          this.selectedSubCategorySlugs.add(slug);
        }
      }
    }

    const slugCategory = Array.from(this.selectedCategorySlugs);
    const slugSubCategory = Array.from(this.selectedSubCategorySlugs);

    this._postService.loadPostsByCategories('Resource', slugCategory.length > 0 ? slugCategory : null, slugSubCategory.length > 0 ? slugSubCategory : null, 10, 'asc', 1);

    setTimeout(() => {
      this.isLoading.set(false);
    }, 500);
  }

  setTypeView(type: string) {
    this.typeView.set(type);
  }

  getImg(url: string) {
    return `${this.urlMedia}${url}`;
  }

  onImageError(event: any, post: any) {
    // Obtener el número de intentos para esta imagen específica
    const currentAttempts = parseInt(event.target.getAttribute('data-attempts') || '0');
    const maxAttempts = 4;

    // Imagen de fallback segura (placeholder gris)
    const safeFallback = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDIwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSIyMDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjRjNGNEY2Ii8+CjxwYXRoIGQ9Ik0xMDAgNzBDOTQuNDc3MSA3MCA5MCA3NC40NzcxIDkwIDgwVjEyMEM5MCA5Ny45MDg2IDkwIDExMC40NzcgMTAwIDExMEMxMDUuNTIzIDExMCAxMTAgMTA1LjUyMyAxMTAgMTAwVjgwQzExMCA3NC40NzcxIDEwNS41MjMgNzAgMTAwIDcwWiIgZmlsbD0iIzlDQTNBRiIvPgo8cGF0aCBkPSJNMTIwIDExMEgxNDBDMTQ1LjUyMyAxMTAgMTUwIDEwNS41MjMgMTUwIDEwMEM5MCA5MS42MzEzIDk1IDk1IDk1IDEwMFYxMDBDOTUgMTA1LjUyMyA5MC41MjMgMTEwIDEwMCAxMTBIMTIwWiIgZmlsbD0iIzlDQTNBRiIvPgo8cGF0aCBkPSJNNzAgMTIwSDUwQzQ0LjQ3NzEgMTIwIDQwIDEyNC40NzcgNDAgMTMwVjE0MEM0MCA5NS41MjMgNDQuNDc3MSAxNTAgNTAgMTUwSDcwQzc1LjUyMyAxNTAgODAgMTQ1LjUyMyA4MCAxNDBWMTMwQzgwIDEyNC40NzcgNzUuNTIzIDEyMCA3MCAxMjBaIiBmaWxsPSIjOUNBM0FGIi8+Cjx0ZXh0IHg9IjEwMCIgeT0iMTI1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjNkI3Mjc5IiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTIiPkltYWdlbjwvdGV4dD4KPC9zdmc+';

    // Si ya se agotaron los intentos, usar imagen de fallback final
    if (currentAttempts >= maxAttempts) {
      event.target.src = safeFallback;
      // Remover el listener de error para evitar bucles infinitos
      event.target.onerror = null;
      return;
    }

    // Lista de posibles imágenes a intentar cargar (filtrando las vacías/undefined)
    const fallbackImages = [
      post?.thumbnail ? `${this.urlMedia}${post.thumbnail}` : null,
      post?.coverMobile ? `${this.urlMedia}${post.coverMobile}` : null,
      post?.coverWeb ? `${this.urlMedia}${post.coverWeb}` : null,
      '/assets/images/logozen.png', // Imagen que existe en el proyecto
      safeFallback // Placeholder seguro que siempre funcionará
    ].filter(Boolean); // Remover valores null/undefined

    // Incrementar el contador de intentos para esta imagen específica
    event.target.setAttribute('data-attempts', (currentAttempts + 1).toString());

    // Si hay una imagen alternativa disponible, intentar cargarla
    if (currentAttempts < fallbackImages.length) {
      event.target.src = fallbackImages[currentAttempts];
    } else {
      // Si no hay más opciones, usar la imagen de fallback final
      event.target.src = safeFallback;
      // Remover el listener de error para evitar bucles infinitos
      event.target.onerror = null;
    }
  }

  goToDetail(post: Post) {
    let path = 'recursos';

    if (post?.slug) {
      path += `/${post.slug}`;
    }

    this.router.navigateByUrl(path);
  }

  selectCategory(category: any) {
    // Método simplificado - usar toggleCategory para consistencia
    this.toggleCategory(category, 'checkbox', 'cat');
  }

  // Método simplificado para subcategorías - usar solo toggleCategory
  selectSubcategory(category: any, subcategory: any) {
    // Esta función ya no se necesita, usar solo toggleCategory
    this.toggleCategory(subcategory, 'checkbox', 'subcat');
  }

  // PAGINATION

  disablePrev() {
    return this.getCurrentPage() <= 1;
  }

  disableNext() {
    return this.getCurrentPage() >= this.getTotalPage();
  }

  goToPrev(page: number) {
    if (page < 1) return;
    
    const categorySlugs = this.selectedCategorySlugs.size > 0 ? Array.from(this.selectedCategorySlugs) : null;
    const subcategorySlugs = this.selectedSubCategorySlugs.size > 0 ? Array.from(this.selectedSubCategorySlugs) : null;

    this._postService.loadPostsByCategories(
      'Resource',
      categorySlugs,
      subcategorySlugs,
      10,
      'asc',
      page,
    );
  }

  goToNext(page: number) {
    const totalPages = this.getTotalPage();
    if (page > totalPages) return;
    
    const categorySlugs = this.selectedCategorySlugs.size > 0 ? Array.from(this.selectedCategorySlugs) : null;
    const subcategorySlugs = this.selectedSubCategorySlugs.size > 0 ? Array.from(this.selectedSubCategorySlugs) : null;

    this._postService.loadPostsByCategories(
      'Resource',
      categorySlugs,
      subcategorySlugs,
      10,
      'asc',
      page,
    );
  }

  getCurrentPage() {
    return this.resources()?.meta?.currentPage || 1;
  }

  getTotalPage() {
    return this.resources()?.meta?.totalPages || 1;
  }

  getPages() {
    const total = this.getTotalPage();
    const currentPage = this.getCurrentPage();
    const finalArrayPages = [];

    // Si hay 5 páginas o menos, mostrar todas
    if (total <= 5) {
      for (let i = 1; i <= total; i++) {
        finalArrayPages.push(`${i}`);
      }
      return finalArrayPages;
    }

    // Si estamos en las primeras 3 páginas
    if (currentPage <= 3) {
      finalArrayPages.push('1', '2', '3', '...', `${total}`);
    }
    // Si estamos en las últimas 3 páginas
    else if (currentPage >= total - 2) {
      finalArrayPages.push('1', '...', `${total - 2}`, `${total - 1}`, `${total}`);
    }
    // Si estamos en el medio
    else {
      finalArrayPages.push('1', '...', `${currentPage - 1}`, `${currentPage}`, `${currentPage + 1}`, '...', `${total}`);
    }

    return finalArrayPages;
  }

  gotToPage(page: string) {
    // Si es "...", no hacer nada
    if (page === '...') return;
    
    let pageNumber: number = 0;
    try {
      pageNumber = parseInt(page);
    } catch (error) {
      return;
    }

    // Validar que la página esté en el rango válido
    if (pageNumber < 1 || pageNumber > this.getTotalPage()) {
      return;
    }

    // Si ya estamos en esa página, no hacer nada
    if (pageNumber === this.getCurrentPage()) {
      return;
    }

    const categorySlugs = this.selectedCategorySlugs.size > 0 ? Array.from(this.selectedCategorySlugs) : null;
    const subcategorySlugs = this.selectedSubCategorySlugs.size > 0 ? Array.from(this.selectedSubCategorySlugs) : null;

    this._postService.loadPostsByCategories(
      'Resource',
      categorySlugs,
      subcategorySlugs,
      10,
      'asc',
      pageNumber,
    );
  }

  ////////////////////////////////////
}
