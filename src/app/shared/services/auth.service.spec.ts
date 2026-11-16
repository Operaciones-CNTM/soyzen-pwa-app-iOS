import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { GamificationService } from './gamification.service';
import { UserLanguageSyncService } from './user-language-sync.service';
import { PushNotificationService } from '../../services/push-notification.service';

describe('AuthService language', () => {
  let service: AuthService;
  let http: HttpTestingController;
  let syncFromUser: jasmine.Spy;

  beforeEach(() => {
    localStorage.clear();
    syncFromUser = jasmine.createSpy('syncFromUser');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: { navigate: () => Promise.resolve(true) } },
        { provide: MatSnackBar, useValue: { open: () => undefined } },
        { provide: PushNotificationService, useValue: {
          unregisterCurrentDevice: () => undefined,
          getUserToken: () => undefined,
        } },
        { provide: GamificationService, useValue: { clearState: () => undefined } },
        { provide: UserLanguageSyncService, useValue: { syncFromUser } },
      ],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('logout keeps the device language and clears the session', () => {
    localStorage.setItem('token', 'jwt');
    localStorage.setItem('userId', '7');
    localStorage.setItem('soyzen_explicit_language', 'en');
    localStorage.setItem('weglot_selected_language', 'en');

    service.logout();

    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('userId')).toBeNull();
    expect(localStorage.getItem('role')).toBe('guest');
    expect(localStorage.getItem('soyzen_explicit_language')).toBe('en');
    expect(localStorage.getItem('weglot_selected_language')).toBe('en');
  });

  it('logout without a stored language does not invent one', () => {
    service.logout();

    expect(localStorage.getItem('soyzen_explicit_language')).toBeNull();
    expect(localStorage.getItem('weglot_selected_language')).toBeNull();
  });

  it('logout after account deletion keeps the device language', () => {
    localStorage.setItem('soyzen_explicit_language', 'en');

    service.logoutAfterAccountDeletion();

    expect(localStorage.getItem('soyzen_explicit_language')).toBe('en');
    sessionStorage.clear();
  });

  it('syncs the account language after login', () => {
    const user = { id: 7, token: 'jwt', firstname: 'A', email: 'a@b.c', programSlug: 'p',
      tier: { name: 'register' }, preferredLanguage: 'en' };

    service.login({ email: 'a@b.c', password: 'x' }).subscribe();
    http.expectOne(`${environment.apiUrl}/auth/login`).flush(user);

    expect(syncFromUser).toHaveBeenCalledOnceWith(jasmine.objectContaining({ id: 7, preferredLanguage: 'en' }));
  });

  it('syncs the account language when the stored session is refreshed', () => {
    localStorage.setItem('token', 'jwt');

    service.getUserInfo()!.subscribe();
    http.expectOne(`${environment.apiUrl}/auth/user`).flush({
      id: 7, tier: { name: 'register' }, preferredLanguage: null,
    });

    expect(syncFromUser).toHaveBeenCalledOnceWith(jasmine.objectContaining({ id: 7, preferredLanguage: null }));
  });

  it('ignores a session refresh that answers after logout', () => {
    localStorage.setItem('token', 'jwt-r');
    localStorage.setItem('userId', '7');

    service.getUserInfo()!.subscribe();
    service.logout();
    http.expectOne(`${environment.apiUrl}/auth/user`).flush({
      id: 7, token: 'jwt-r2', tier: { name: 'register' }, preferredLanguage: 'es',
    });

    expect(syncFromUser).not.toHaveBeenCalled();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('role')).toBe('guest');
    expect(service.authData().userAuth).toBeNull();
  });
});
