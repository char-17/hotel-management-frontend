import { TestBed } from '@angular/core/testing';
import { Router, ActivatedRouteSnapshot, UrlTree } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

/** Helper: build a fake JWT with the given payload claims */
function fakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.fake-signature`;
}

describe('authGuard', () => {
  let authService: AuthService;
  let router: jasmine.SpyObj<Router>;
  let dialog: jasmine.SpyObj<MatDialog>;

  /* Create a minimal ActivatedRouteSnapshot with given roles */
  function makeRoute(roles: string[]): ActivatedRouteSnapshot {
    return { data: { roles } } as unknown as ActivatedRouteSnapshot;
  }

  /* Stands for the redirect the guard returns; its contents do not matter here */
  const LOGIN_PAGE = {} as UrlTree;

  beforeEach(() => {
    localStorage.clear();
    const routerSpy = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree']);
    routerSpy.createUrlTree.and.returnValue(LOGIN_PAGE);
    const dialogSpy = jasmine.createSpyObj('MatDialog', ['open']);
    /* Mock dialog.open to return a ref with afterClosed observable */
    dialogSpy.open.and.returnValue({
      afterClosed: () => of(true),
    } as unknown as MatDialogRef<unknown>);

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerSpy },
        { provide: MatDialog, useValue: dialogSpy },
      ],
    });
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    dialog = TestBed.inject(MatDialog) as jasmine.SpyObj<MatDialog>;
  });

  afterEach(() => localStorage.clear());

  it('should allow access when role matches exactly', async () => {
    authService.setAuth(fakeJwt({ role: 'admin' }));
    const result = await TestBed.runInInjectionContext(() =>
      authGuard(makeRoute(['admin']), {} as any)
    );
    expect(result).toBeTrue();
  });

  it('should allow access when user role outranks required role', async () => {
    authService.setAuth(fakeJwt({ role: 'admin' }));
    const result = await TestBed.runInInjectionContext(() =>
      authGuard(makeRoute(['manager']), {} as any)
    );
    expect(result).toBeTrue();
  });

  it('should deny access when user role is lower than required', async () => {
    authService.setAuth(fakeJwt({ role: 'client' }));
    const result = await TestBed.runInInjectionContext(() =>
      authGuard(makeRoute(['admin']), {} as any)
    );
    expect(result).toBeFalse();
  });

  it('should send a visitor who is not signed in to the login page, without a dialog', async () => {
    const result = await TestBed.runInInjectionContext(() =>
      authGuard(makeRoute(['admin']), {} as any)
    );
    expect(router.createUrlTree).toHaveBeenCalledWith(['/login']);
    expect(result).toBe(LOGIN_PAGE);
    expect(dialog.open).not.toHaveBeenCalled();
  });

  it('should open a dialog on denial', async () => {
    authService.setAuth(fakeJwt({ role: 'client' }));
    await TestBed.runInInjectionContext(() =>
      authGuard(makeRoute(['admin']), {} as any)
    );
    expect(dialog.open).toHaveBeenCalled();
  });

  it('should redirect to /home on denial', async () => {
    authService.setAuth(fakeJwt({ role: 'client' }));
    await TestBed.runInInjectionContext(() =>
      authGuard(makeRoute(['admin']), {} as any)
    );
    expect(router.navigate).toHaveBeenCalledWith(['/home']);
  });

  it('should allow manager to access manager-only routes', async () => {
    authService.setAuth(fakeJwt({ role: 'manager' }));
    const result = await TestBed.runInInjectionContext(() =>
      authGuard(makeRoute(['admin', 'manager']), {} as any)
    );
    expect(result).toBeTrue();
  });

  it('should deny staff access to admin routes', async () => {
    authService.setAuth(fakeJwt({ role: 'staff' }));
    const result = await TestBed.runInInjectionContext(() =>
      authGuard(makeRoute(['admin']), {} as any)
    );
    expect(result).toBeFalse();
  });

  it('should deny when route has no roles defined (empty array)', async () => {
    authService.setAuth(fakeJwt({ role: 'staff' }));
    const result = await TestBed.runInInjectionContext(() =>
      authGuard({ data: {} } as unknown as ActivatedRouteSnapshot, {} as any)
    );
    /* No roles specified → allowedRoles is [] → some() returns false → denied */
    expect(result).toBeFalse();
  });
});
