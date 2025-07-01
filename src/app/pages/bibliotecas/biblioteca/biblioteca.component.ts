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
import { SectionService } from '@shared/services/section.service';

@Component({
  selector: 'app-biblioteca',
  imports: [MatIconModule, CommonModule, MatChipsModule, RouterModule],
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

  attempts: number = 0;
  maxAttempts: number = 4;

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
    // Verifica si ya se ha intentado cargar todas las imágenes
    if (this.attempts >= this.maxAttempts) {
      // Si se han agotado los intentos, usar la imagen de fallback por defecto
      event.target.src = '/assets/images/bg-premium.png';
      return;
    }

    // Lista de posibles imágenes a intentar cargar
    const fallbackImages = [
      `${this.urlMedia}${post?.thumbnail}`,
      `${this.urlMedia}${post?.coverMobile}`,
      `${this.urlMedia}${post?.coverWeb}`,
      '/assets/images/bg-premium.png',
    ];

    // Verifica si existe una imagen alternativa en la lista
    const nextImage = fallbackImages[this.attempts];

    if (nextImage) {
      // Cambia la fuente de la imagen al siguiente intento
      event.target.src = nextImage;

      this.attempts++;
    } else {
      // Si no hay más imágenes, usa la imagen por defecto
      event.target.src = '/assets/images/bg-premium.png';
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
    return `${this.getCurrentPage()}` == this.getLinealPages()?.[0];
  }

  disableNext() {
    return `${this.getCurrentPage()}` == this.getPages()?.[this.getLinealPages()?.length - 1];
  }

  goToPrev(page: number) {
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
    return this.resources()?.meta?.currentPage == null ? 1 : this.resources()?.meta?.currentPage || 1;
  }

  getTotalPage() {
    return this.resources()?.meta?.totalPages == null ? 5 : this.resources()?.meta?.totalPages;
  }

  getPages() {
    const total = this.getTotalPage() || 5;
    const currentPage = this.getCurrentPage();
    const finalArrayPages = [];

    if (currentPage <= total - 4) {
      finalArrayPages.push(`${currentPage}`);
      finalArrayPages.push(`${currentPage + 1}`);
      finalArrayPages.push(`...`);

      if (total - currentPage >= 4) {
        finalArrayPages.push(`${total - 1}`);
        finalArrayPages.push(`${total}`);
      }
    } else {
      const rest = total - 4 >= 1 ? total - 4 : 1;
      for (let i = rest; i <= total; i++) {
        finalArrayPages.push(`${i}`);
      }
    }

    return finalArrayPages;
  }

  getLinealPages() {
    return Array.from({ length: this.getTotalPage() || 5 }, (_, i) => `${i + 1}`);
  }

  gotToPage(page: string) {
    let pageNumber: number = 0;
    try {
      pageNumber = parseInt(page);
    } catch (error) {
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
