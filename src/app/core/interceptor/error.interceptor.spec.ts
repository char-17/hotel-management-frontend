import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { errorInterceptor } from './error.interceptor';
import { AuthService } from '../services/auth.service';

/** Helper: build a fake JWT with the given payload claims */
function fakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.fake-signature`;
}

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        {
          provide: Router,
          useValue: { navigate: jasmine.createSpy('navigate') },
        },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('should call logout and redirect to /login on 401', () => {
    authService.setAuth(fakeJwt({ role: 'admin' }));
    spyOn(authService, 'logout').and.callThrough();

    http.get('/api/test').subscribe({ error: () => {} });
    httpMock.expectOne('/api/test').flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('should pass through non-401 errors without logout', () => {
    spyOn(authService, 'logout');
    let receivedError: HttpErrorResponse | undefined;

    http.get('/api/test').subscribe({
      error: (err) => { receivedError = err; },
    });
    httpMock.expectOne('/api/test').flush('Server Error', { status: 500, statusText: 'Internal Server Error' });

    expect(authService.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(receivedError?.status).toBe(500);
  });

  it('should clear auth state in localStorage on 401', () => {
    authService.setAuth(fakeJwt({ role: 'manager' }));

    http.get('/api/test').subscribe({ error: () => {} });
    httpMock.expectOne('/api/test').flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(localStorage.getItem('authToken')).toBeNull();
    expect(authService.isAuthenticated()).toBeFalse();
  });

  it('should re-throw the error so callers can handle it', () => {
    let receivedError: HttpErrorResponse | undefined;

    http.get('/api/test').subscribe({
      error: (err) => { receivedError = err; },
    });
    httpMock.expectOne('/api/test').flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(receivedError).toBeDefined();
    expect(receivedError?.status).toBe(401);
  });

  it('should pass through successful responses without modification', () => {
    let result: any;
    http.get('/api/test').subscribe((res) => { result = res; });
    httpMock.expectOne('/api/test').flush({ data: 'ok' });

    expect(result).toEqual({ data: 'ok' });
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
