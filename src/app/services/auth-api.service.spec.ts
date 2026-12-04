import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthApiService } from './auth-api.service';
import { StorageService } from './storage';
import { environment } from '../../environments/environment';

describe('AuthApiService', () => {
  let service: AuthApiService;
  let http: HttpTestingController;
  let storage: StorageService;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [AuthApiService, StorageService, provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(AuthApiService);
    http = TestBed.inject(HttpTestingController);
    storage = TestBed.inject(StorageService);
    await storage.clear();
  });

  afterEach(() => http.verify());

  it('registers, persists session on login, and exposes known users locally', async () => {
    const registerPromise = service.register({ username: 'ana', password: '123456' });
    http.expectOne(`${environment.apiUrl}/auth/register`).flush({
      token: 't1',
      user: { id: 'u1', username: 'ana', email: '', createdAt: '2026-01-01T00:00:00Z' },
    });
    const created = await registerPromise;
    expect(created.username).toBe('ana');

    const loginPromise = service.login('ana', '123456');
    http.expectOne(`${environment.apiUrl}/auth/login`).flush({
      token: 't2',
      user: { id: 'u1', username: 'ana', email: '', createdAt: '2026-01-01T00:00:00Z' },
    });
    const session = await loginPromise;

    expect(session.username).toBe('ana');
    expect((await service.getCurrentUser())?.token).toBe('t2');
    expect(await service.isAuthenticated()).toBe(true);
    expect(await service.getKnownUsers()).toEqual([
      { username: 'ana', email: '', createdAt: '2026-01-01T00:00:00Z' },
    ]);
  });

  it('switches user and logs out clearing local session', async () => {
    await storage.set('usuario_actual', { id: 'u1', username: 'juan', token: 'old' });
    await storage.set('isLoggedIn', true);

    const switchedPromise = service.switchUser('maria', 'pw2');
    http.expectOne(`${environment.apiUrl}/auth/switch-user`).flush({
      token: 'new-token',
      user: { id: 'u2', username: 'maria', email: '', createdAt: '2026-01-02T00:00:00Z' },
    });
    const switched = await switchedPromise;
    expect(switched.username).toBe('maria');

    const logoutPromise = service.logout();
    await new Promise((resolve) => setTimeout(resolve, 0));
    http.expectOne(`${environment.apiUrl}/auth/logout`).flush({ ok: true });
    await logoutPromise;

    expect(await service.isAuthenticated()).toBe(false);
    expect(await service.getCurrentUser()).toBeNull();
  });
});
