import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router, NavigationEnd } from '@angular/router';
import { of, Subject } from 'rxjs';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { SearchComponent, SearchItem, SearchConfig } from './search.component';
import { SectionService } from '@services/section.service';
import { UtilsService } from '@shared/utils/utils.service';
import { ModalService } from '@shared/services/modal.service';
import { NavigationService } from '@shared/services/navigation.service';
import { Roles } from '@services/auth.service';
import { PostMediaType } from '@interfaces/post';

describe('SearchComponent', () => {
  let component: SearchComponent;
  let fixture: ComponentFixture<SearchComponent>;
  let mockSectionService: jasmine.SpyObj<SectionService>;
  let mockUtilsService: jasmine.SpyObj<UtilsService>;
  let mockModalService: jasmine.SpyObj<ModalService>;
  let mockNavigationService: jasmine.SpyObj<NavigationService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let routerEventsSubject: Subject<any>;

  const mockSearchItems: SearchItem[] = [
    {
      id: '1',
      title: 'Test Item 1',
      category: 'Test Category',
      thumbnail: 'test-thumb.jpg',
      slug: 'test-item-1',
      posttype: PostMediaType.video,
      tier: Roles.GUEST,
      audioUrl: 'test-audio.mp3',
      videoUrl: 'test-video.mp4'
    },
    {
      id: '2',
      title: 'Premium Item',
      category: 'Premium Category',
      thumbnail: 'premium-thumb.jpg',
      slug: 'premium-item',
      posttype: PostMediaType.audio,
      tier: Roles.SUBSCRIBE
    }
  ];

  beforeEach(async () => {
    routerEventsSubject = new Subject();
    
    const sectionServiceSpy = jasmine.createSpyObj('SectionService', ['searchPosts'], {
      sectionData: jasmine.createSpy().and.returnValue({})
    });
    const utilsServiceSpy = jasmine.createSpyObj('UtilsService', ['detectDevice']);
    // Setup default mock return value BEFORE creating component
    utilsServiceSpy.detectDevice.and.returnValue([false, false, true]); // desktop by default
    
    const modalServiceSpy = jasmine.createSpyObj('ModalService', ['openSubscriptionModal']);
    const navigationServiceSpy = jasmine.createSpyObj('NavigationService', ['navigateToContent']);
    const routerSpy = jasmine.createSpyObj('Router', [], {
      url: '/test-route',
      events: routerEventsSubject.asObservable()
    });

    // Mock localStorage BEFORE creating component
    spyOn(localStorage, 'getItem').and.callFake((key: string) => {
      if (key === 'role') return 'guest';
      return null;
    });

    await TestBed.configureTestingModule({
      imports: [SearchComponent, NoopAnimationsModule],
      providers: [
        { provide: SectionService, useValue: sectionServiceSpy },
        { provide: UtilsService, useValue: utilsServiceSpy },
        { provide: ModalService, useValue: modalServiceSpy },
        { provide: NavigationService, useValue: navigationServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SearchComponent);
    component = fixture.componentInstance;
    
    mockSectionService = TestBed.inject(SectionService) as jasmine.SpyObj<SectionService>;
    mockUtilsService = TestBed.inject(UtilsService) as jasmine.SpyObj<UtilsService>;
    mockModalService = TestBed.inject(ModalService) as jasmine.SpyObj<ModalService>;
    mockNavigationService = TestBed.inject(NavigationService) as jasmine.SpyObj<NavigationService>;
    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;

    // Setup default mocks
    mockSectionService.searchPosts.and.returnValue(of(mockSearchItems));
  });

  beforeEach(() => {
    fixture.detectChanges();
  });

  describe('Component Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with default config', () => {
      const defaultConfig = component.config();
      expect(defaultConfig.placeholder).toBe('¿En qué te enfocarás hoy?');
      expect(defaultConfig.debounceTime).toBe(500);
      expect(defaultConfig.minCharacters).toBe(1);
    });

    it('should detect device on initialization', () => {
      expect(mockUtilsService.detectDevice).toHaveBeenCalled();
      expect(component.isDesktop()).toBe(true);
      expect(component.isMobile()).toBe(false);
      expect(component.isTablet()).toBe(false);
    });

    it('should set initial route and user role', () => {
      expect(component.currentRoute()).toBe('/test-route');
      expect(component.userRole()).toBe(Roles.GUEST);
    });
  });

  describe('Search Functionality', () => {
    it('should trigger search when input changes with sufficient characters', fakeAsync(() => {
      const inputEvent = new Event('input');
      Object.defineProperty(inputEvent, 'target', {
        value: { value: 'test search' },
        enumerable: true
      });

      component.onInputChange(inputEvent);
      expect(component.searchText()).toBe('test search');
      
      tick(500); // Wait for debounce
      
      expect(mockSectionService.searchPosts).toHaveBeenCalledWith('test search');
    }));

    it('should not trigger search with insufficient characters', () => {
      const inputEvent = new Event('input');
      Object.defineProperty(inputEvent, 'target', {
        value: { value: '' },
        enumerable: true
      });

      component.onInputChange(inputEvent);
      
      expect(component.showSearch()).toBe(false);
      expect(component.listSearch()).toBe(null);
    });

    it('should search with category when categoryId is provided', fakeAsync(() => {
      const config: SearchConfig = {
        categoryId: 5,
        placeholder: 'Search in category'
      };
      
      fixture.componentRef.setInput('config', config);
      fixture.detectChanges();

      const inputEvent = new Event('input');
      Object.defineProperty(inputEvent, 'target', {
        value: { value: 'category search' },
        enumerable: true
      });

      component.onInputChange(inputEvent);
      tick(500);
      
      expect(mockSectionService.searchPosts).toHaveBeenCalledWith('category search', '5');
    }));

    it('should show search results after successful search', fakeAsync(() => {
      spyOn(component.searchStateChange, 'emit');
      
      const inputEvent = new Event('input');
      Object.defineProperty(inputEvent, 'target', {
        value: { value: 'test' },
        enumerable: true
      });

      component.onInputChange(inputEvent);
      tick(500);
      
      expect(component.listSearch()).toEqual(mockSearchItems);
      expect(component.showSearch()).toBe(true);
      expect(component.isLoading()).toBe(false);
      expect(component.searchStateChange.emit).toHaveBeenCalledWith(true);
    }));
  });

  describe('Search Results Interaction', () => {
    beforeEach(() => {
      component.listSearch.set(mockSearchItems);
      component.showSearch.set(true);
    });

    it('should handle item click for unlocked content', () => {
      spyOn(component.searchStateChange, 'emit');
      
      component.onItemClick(mockSearchItems[0]); // GUEST tier item
      
      expect(mockNavigationService.navigateToContent).toHaveBeenCalledWith(mockSearchItems[0]);
      expect(component.showSearch()).toBe(false);
      expect(component.searchStateChange.emit).toHaveBeenCalledWith(false);
    });

    it('should open subscription modal for locked content', () => {
      spyOn(component.searchStateChange, 'emit');
      component.userRole.set(Roles.GUEST);
      
      component.onItemClick(mockSearchItems[1]); // SUBSCRIBE tier item
      
      expect(mockModalService.openSubscriptionModal).toHaveBeenCalled();
      expect(component.showSearch()).toBe(false);
    });
  });

  describe('Focus and Clear Functionality', () => {
    it('should show search on focus if there are results', () => {
      spyOn(component.searchStateChange, 'emit');
      component.searchText.set('test');
      component.listSearch.set(mockSearchItems);
      
      component.onFocus();
      
      expect(component.showSearch()).toBe(true);
      expect(component.searchStateChange.emit).toHaveBeenCalledWith(true);
    });

    it('should not show search on focus if no text or results', () => {
      spyOn(component.searchStateChange, 'emit');
      
      component.onFocus();
      
      expect(component.showSearch()).toBe(false);
      expect(component.searchStateChange.emit).not.toHaveBeenCalled();
    });

    it('should clear search completely', () => {
      spyOn(component.searchStateChange, 'emit');
      component.searchText.set('test');
      component.listSearch.set(mockSearchItems);
      component.showSearch.set(true);
      
      component.clearSearch();
      
      expect(component.searchText()).toBe('');
      expect(component.listSearch()).toBe(null);
      expect(component.showSearch()).toBe(false);
      expect(component.searchStateChange.emit).toHaveBeenCalledWith(false);
    });
  });

  describe('Device Detection', () => {
    it('should update device detection on window resize', () => {
      mockUtilsService.detectDevice.and.returnValue([true, false, false]); // mobile
      
      component.onResize();
      
      expect(component.isMobile()).toBe(true);
      expect(component.isTablet()).toBe(false);
      expect(component.isDesktop()).toBe(false);
    });
  });

  describe('Route Visibility Logic', () => {
    it('should show search when no route restrictions', () => {
      expect(component.shouldShowSearch()).toBe(true);
    });

    it('should hide search on restricted routes', () => {
      const config: SearchConfig = {
        hideOnRoutes: ['/test-route']
      };
      
      fixture.componentRef.setInput('config', config);
      fixture.detectChanges();
      
      expect(component.shouldShowSearch()).toBe(false);
    });

    it('should show search only on specified routes', () => {
      const config: SearchConfig = {
        showOnRoutes: ['/other-route']
      };
      
      fixture.componentRef.setInput('config', config);
      fixture.detectChanges();
      
      expect(component.shouldShowSearch()).toBe(false);
      
      // Change route to match showOnRoutes
      component.currentRoute.set('/other-route');
      fixture.detectChanges();
      
      expect(component.shouldShowSearch()).toBe(true);
    });
  });

  describe('Navigation Events', () => {
    it('should update current route on navigation end', () => {
      const navigationEndEvent = new NavigationEnd(1, '/new-route', '/new-route');
      
      routerEventsSubject.next(navigationEndEvent);
      
      expect(component.currentRoute()).toBe('/new-route');
    });
  });

  describe('Editing Mode', () => {
    it('should enable editing mode and focus input', fakeAsync(() => {
      const mockInputElement = {
        focus: jasmine.createSpy('focus')
      };
      
      // Mock the inputRef signal to return an object with nativeElement
      const mockInputRef = {
        nativeElement: mockInputElement
      };
      
      spyOn(component, 'inputRef').and.returnValue(mockInputRef);
      
      component.enableEditing();
      
      expect(component.isEditing()).toBe(true);
      
      tick(0);
      
      expect(mockInputElement.focus).toHaveBeenCalled();
    }));

    it('should disable editing mode and update search text', () => {
      const mockEvent = {
        target: { value: 'edited text' }
      };
      
      component.isEditing.set(true);
      component.disableEditing(mockEvent);
      
      expect(component.isEditing()).toBe(false);
      expect(component.searchText()).toBe('edited text');
    });
  });

  describe('Utility Methods', () => {
    it('should get complete image URL', () => {
      const imagePath = 'test-image.jpg';
      const result = component.getImage(imagePath);
      
      expect(result).toContain(imagePath);
    });

    it('should update current route', () => {
      component.updateCurrentRoute('/updated-route');
      expect(component.currentRoute()).toBe('/updated-route');
    });

    it('should update user role', () => {
      component.updateUserRole(Roles.SUBSCRIBE);
      expect(component.userRole()).toBe(Roles.SUBSCRIBE);
    });

    it('should return correct maxWidth', () => {
      expect(component.maxWidth).toBe('auto');
      
      const config: SearchConfig = {
        maxWidth: '500px'
      };
      
      fixture.componentRef.setInput('config', config);
      fixture.detectChanges();
      
      expect(component.maxWidth).toBe('500px');
    });
  });

  describe('Component Cleanup', () => {
    it('should complete subjects on destroy', () => {
      spyOn(component['destroySubject'], 'next');
      spyOn(component['destroySubject'], 'complete');
      
      component.ngOnDestroy();
      
      expect(component['destroySubject'].next).toHaveBeenCalled();
      expect(component['destroySubject'].complete).toHaveBeenCalled();
    });
  });

  describe('Access Control', () => {
    it('should allow guest access to guest content', () => {
      component.userRole.set(Roles.GUEST);
      const guestItem: SearchItem = { ...mockSearchItems[0], tier: Roles.GUEST };
      
      const result = component['isUnLock'](guestItem);
      
      expect(result).toBe(true);
    });

    it('should deny guest access to premium content', () => {
      component.userRole.set(Roles.GUEST);
      const premiumItem: SearchItem = { ...mockSearchItems[1], tier: Roles.SUBSCRIBE };
      
      const result = component['isUnLock'](premiumItem);
      
      expect(result).toBe(false);
    });

    it('should allow registered user access to registered content', () => {
      component.userRole.set(Roles.REGISTER);
      const registeredItem: SearchItem = { ...mockSearchItems[0], tier: Roles.REGISTER };
      
      const result = component['isUnLock'](registeredItem);
      
      expect(result).toBe(true);
    });

    it('should allow subscriber access to all content', () => {
      component.userRole.set(Roles.SUBSCRIBE);
      
      const guestResult = component['isUnLock']({ ...mockSearchItems[0], tier: Roles.GUEST });
      const registerResult = component['isUnLock']({ ...mockSearchItems[0], tier: Roles.REGISTER });
      const subscribeResult = component['isUnLock']({ ...mockSearchItems[1], tier: Roles.SUBSCRIBE });
      
      expect(guestResult).toBe(true);
      expect(registerResult).toBe(true);
      expect(subscribeResult).toBe(true);
    });
  });
});
