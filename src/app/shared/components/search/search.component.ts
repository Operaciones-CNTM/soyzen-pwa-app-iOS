import { CommonModule } from '@angular/common';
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
  HostListener
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { Subject, debounceTime, takeUntil, filter } from 'rxjs';
import { Router, NavigationEnd } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { SectionService } from '@services/section.service';
import { PostMediaType } from '@interfaces/post';
import { Roles } from '@services/auth.service';
import { UtilsService } from '@shared/utils/utils.service';
import { ModalService } from '@shared/services/modal.service';
import { NavigationService } from '@shared/services/navigation.service';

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
}

export interface SearchConfig {
  placeholder?: string;
  showOnRoutes?: string[];
  hideOnRoutes?: string[];
  debounceTime?: number;
  minCharacters?: number;
  maxWidth?: string;
  categoryId?: number;  // Para búsqueda por categoría específica
  showOnMobile?: boolean;  // Para controlar si se muestra en móvil
}

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatIconModule
  ],
  templateUrl: './search.component.html',
  styleUrls: ['./search.component.scss', './search-mobile.component.scss']
})
export class SearchComponent implements OnDestroy {
  // Signal inputs
  config = input<SearchConfig>({
    placeholder: '¿En qué te enfocarás hoy?',
    debounceTime: 500,
    minCharacters: 1
  });
  
  // Signal outputs
  searchStateChange = output<boolean>();

   // ViewChilds
  inputSearch = viewChild.required<ElementRef>('inputSearch');
  inputRef = viewChild<ElementRef>('inputRef');
  searchResults = viewChild<ElementRef>('searchResults');

  // Servicios
  private readonly router = inject(Router);
  private readonly renderer = inject(Renderer2);
  private readonly sectionService = inject(SectionService);
  private readonly utilsService = inject(UtilsService);
  private readonly modalService = inject(ModalService);
  private readonly navigationService = inject(NavigationService);

  // Signals
  searchText = signal<string>('');
  listSearch = signal<SearchItem[] | null>(null);
  showSearch = signal<boolean>(false);
  isLoading = signal<boolean>(false);
  currentRoute = signal<string>('');
  userRole = signal<string | null>('');
  isMobile = signal<boolean>(false);
  isTablet = signal<boolean>(false);
  isDesktop = signal<boolean>(false);
  isEditing = signal<boolean>(false);

  shouldShowSearch = computed(() => {
    const config = this.config();
    const route = this.currentRoute();
    
    if (config.hideOnRoutes?.some(hiddenRoute => route.includes(hiddenRoute))) {
      return false;
    }
    
    if (config.showOnRoutes?.length) {
      return config.showOnRoutes.some(showRoute => route.includes(showRoute));
    }
    
    return true;
  });

  shouldShowOnMobile = computed(() => {
    const config = this.config();
    return config.showOnMobile ?? false;
  });

  sectionData = computed(() => this.sectionService.sectionData());

  private inputSubject = new Subject<string>();
  private destroySubject = new Subject<void>();
  private urlMedia = environment.urlMedia;
  public roles = Roles;

  get maxWidth(): string {
    return this.config().maxWidth || 'auto';
  }

  constructor() {
    this.detectDevice();

    this.inputSubject.pipe(
      debounceTime(this.config().debounceTime || 500),
      takeUntil(this.destroySubject)
    ).subscribe((searchValue: string) => {
      this.performSearch(searchValue);
    });

    this.renderer.listen('window', 'click', (e: Event) => {
      if (this.showSearch() && 
          e.target !== this.inputSearch()?.nativeElement &&
          this.searchResults() &&
          e.target !== this.searchResults()?.nativeElement) {
        this.showSearch.set(false);
        this.searchStateChange.emit(false);
      }
    });

    this.currentRoute.set(this.router.url);
    this.userRole.set(localStorage.getItem('role'));

    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd),
      takeUntil(this.destroySubject)
    ).subscribe((event) => {
      this.currentRoute.set((event as NavigationEnd).url);
    });

    // Lógica movida a onInputChange para evitar problemas con effects
  }

  @HostListener('window:resize', ['$event'])
  onResize(): void {
    this.detectDevice();
  }

  ngOnDestroy(): void {
    this.destroySubject.next();
    this.destroySubject.complete();
  }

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

  onFocus(): void {
    if (this.searchText() !== '' && this.listSearch()) {
      this.showSearch.set(true);
      this.searchStateChange.emit(true);
    }
  }

  getImage(img: string): string {
    return `${this.urlMedia}${img}`;
  }

  clearSearch(): void {
    this.searchText.set('');
    this.listSearch.set(null);
    this.showSearch.set(false);
    this.searchStateChange.emit(false);
  }

  updateCurrentRoute(route: string): void {
    this.currentRoute.set(route);
  }

  updateUserRole(role: string): void {
    this.userRole.set(role);
  }

  onItemClick(item: SearchItem): void {
    // SearchComponent maneja completamente la apertura del contenido usando servicios
    this.handleContentOpen(item);
    
    this.showSearch.set(false);
    this.searchStateChange.emit(false);
  }

  private handleContentOpen(item: SearchItem): void {
    if (this.isUnLock(item)) {
      this.navigationService.navigateToContent(item);
    } else {
      this.modalService.openSubscriptionModal();
    }
  }

  private isUnLock(item: SearchItem): boolean {
    return item.tier === Roles.GUEST ||
           (item.tier === Roles.REGISTER && this.userRole() !== Roles.GUEST) ||
           (item.tier === Roles.SUBSCRIBE && this.userRole() === Roles.SUBSCRIBE);
  }

  private detectDevice(): void {
    const [isMobile, isTablet, isDesktop] = this.utilsService.detectDevice();
    this.isMobile.set(isMobile);
    this.isTablet.set(isTablet);
    this.isDesktop.set(isDesktop);
  }

  private performSearch(searchValue: string): void {
    if (searchValue === '') {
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
          new RegExp(searchTerms.join('|'), 'gi'), 
          (match: string) => `<b class="text-[14px] leading-[19.07px]">${match}</b>`
        );
        return item;
      });

      this.listSearch.set(formattedData);
      this.showSearch.set(true);
      this.isLoading.set(false);
      this.searchStateChange.emit(true);
    });
  }

  enableEditing(): void {
    this.isEditing.set(true);
    setTimeout(() => {
      const inputElement = this.inputRef()?.nativeElement;
      if (inputElement) {
        inputElement.focus();
      }
    }, 0);
  }

  disableEditing(event: any): void {
    this.isEditing.set(false);
    const value = event.target.value;
    this.searchText.set(value);
  }
}
