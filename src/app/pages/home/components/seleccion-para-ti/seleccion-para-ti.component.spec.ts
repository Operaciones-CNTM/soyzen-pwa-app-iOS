import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { AuthService, Roles } from '@shared/services/auth.service';
import { GamificationService } from '@shared/services/gamification.service';
import { ModalService } from '@shared/services/modal.service';
import { NavigationService } from '@shared/services/navigation.service';
import { UtilsService } from '@shared/utils/utils.service';
import { RoleService } from '../../../../services/role.service';
import { ForYouResult } from './seleccion-para-ti.model';
import { SeleccionParaTiComponent } from './seleccion-para-ti.component';
import { SeleccionParaTiService } from './seleccion-para-ti.service';

describe('SeleccionParaTiComponent load states', () => {
  function createComponent(result: ForYouResult) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { isAuthenticated: () => false, isUnLock: () => true } },
        { provide: ModalService, useValue: {} },
        { provide: NavigationService, useValue: {} },
        { provide: RoleService, useValue: { roleSignal: signal(Roles.SUBSCRIBE) } },
        { provide: GamificationService, useValue: { gamificationState: () => null } },
        {
          provide: UtilsService,
          useValue: { detectDevice: () => [false, false, true] },
        },
        { provide: SeleccionParaTiService, useValue: { getForYou: () => of(result) } },
      ],
    });

    const fixture = TestBed.createComponent(SeleccionParaTiComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('shows the section when the request loads cards', () => {
    const fixture = createComponent({
      status: 'loaded',
      posts: [
        {
          id: 1,
          title: 'Post',
          slug: 'post',
          postType: { id: 1, name: 'video' },
          postDetail: { thumbnail: 'thumb.jpg' },
          reason: null,
        },
      ],
    });
    const component = fixture.componentInstance;

    expect(component.hasLoadError()).toBeFalse();
    expect(component.posts().length).toBe(1);
    expect(component.shouldShow()).toBeTrue();
  });

  it('hides the section when the request loads no content', () => {
    const component = createComponent({ status: 'loaded', posts: [] }).componentInstance;

    expect(component.hasLoadError()).toBeFalse();
    expect(component.loadErrorStatus()).toBeNull();
    expect(component.shouldShow()).toBeFalse();
  });

  it('hides the section and exposes the http status when the request fails', () => {
    const component = createComponent({ status: 'error', httpStatus: 429 }).componentInstance;

    expect(component.hasLoadError()).toBeTrue();
    expect(component.loadErrorStatus()).toBe(429);
    expect(component.posts()).toEqual([]);
    expect(component.shouldShow()).toBeFalse();
  });

  it('renders no section element when the request fails', () => {
    const fixture = createComponent({ status: 'error', httpStatus: 500 });

    expect(fixture.nativeElement.querySelector('.seleccion-para-ti')).toBeNull();
  });
});
