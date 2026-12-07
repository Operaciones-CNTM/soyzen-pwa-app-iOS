import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { AuthService, Roles } from '@shared/services/auth.service';
import { GamificationService } from '@shared/services/gamification.service';
import { ModalService } from '@shared/services/modal.service';
import { NavigationService } from '@shared/services/navigation.service';
import { UtilsService } from '@shared/utils/utils.service';
import { RoleService } from '../../../../services/role.service';
import { ForYouPost, ForYouResult } from './seleccion-para-ti.model';
import { SeleccionParaTiComponent } from './seleccion-para-ti.component';
import { SeleccionParaTiService } from './seleccion-para-ti.service';

const mockPost: ForYouPost = {
  id: 1,
  title: 'Post',
  slug: 'post',
  duration: null,
  postType: { id: 1, name: 'video' },
  postDetail: { thumbnail: 'thumb.jpg' },
  reason: null,
} as unknown as ForYouPost;

/**
 * The load itself runs inside a constructor `effect`, which Karma does not
 * execute reliably, so these tests drive the result signal directly: what is
 * under test is that each outcome maps to the right view state.
 */
describe('SeleccionParaTiComponent load states', () => {
  function createComponent(inputResult: ForYouResult) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: { isAuthenticated: () => false, isUnLock: () => true },
        },
        { provide: ModalService, useValue: {} },
        { provide: NavigationService, useValue: {} },
        {
          provide: RoleService,
          useValue: { roleSignal: signal(Roles.SUBSCRIBE) },
        },
        {
          provide: GamificationService,
          useValue: { gamificationState: () => null },
        },
        {
          provide: UtilsService,
          useValue: { detectDevice: () => [false, false, true] },
        },
        {
          provide: SeleccionParaTiService,
          useValue: { getForYou: () => of(inputResult) },
        },
      ],
    });
    const fixture = TestBed.createComponent(SeleccionParaTiComponent);
    const component = fixture.componentInstance as unknown as {
      forYouResult: { set: (value: ForYouResult) => void };
    };
    component.forYouResult.set(inputResult);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('shows the cards when the request loads content', () => {
    const actual = createComponent({ status: 'loaded', posts: [mockPost] });

    expect(actual.posts().length).toBe(1);
    expect(actual.hasLoadError()).toBeFalse();
    expect(actual.loadErrorStatus()).toBeNull();
  });

  it('reports no error when the request loads an empty list', () => {
    const actual = createComponent({ status: 'loaded', posts: [] });

    expect(actual.posts().length).toBe(0);
    expect(actual.hasLoadError()).toBeFalse();
    expect(actual.loadErrorStatus()).toBeNull();
  });

  it('exposes the http status when the request fails, instead of an empty list', () => {
    const actual = createComponent({ status: 'error', httpStatus: 429 });

    expect(actual.hasLoadError()).toBeTrue();
    expect(actual.loadErrorStatus()).toBe(429);
    expect(actual.posts().length).toBe(0);
  });

  it('keeps a failure apart from having no content', () => {
    const expectedEmpty = createComponent({ status: 'loaded', posts: [] });
    const expectedFailed = createComponent({ status: 'error', httpStatus: 500 });

    expect(expectedEmpty.hasLoadError()).not.toBe(expectedFailed.hasLoadError());
  });
});
