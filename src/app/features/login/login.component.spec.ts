import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { LoginComponent } from './login.component';
import { LoginService } from './login.service';
import { AuthService } from '../../core/services/auth.service';
import { LoginResponse } from './interfaces/login-response';

/** Helper: build a fake JWT with the given payload claims */
function fakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.fake-signature`;
}

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  let loginService: jasmine.SpyObj<LoginService>;
  let authService: AuthService;
  let router: jasmine.SpyObj<Router>;
  let snackBar: jasmine.SpyObj<MatSnackBar>;

  beforeEach(async () => {
    localStorage.clear();
    const loginSpy = jasmine.createSpyObj('LoginService', ['login']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    const snackBarSpy = jasmine.createSpyObj('MatSnackBar', ['open']);

    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideAnimationsAsync(),
        { provide: LoginService, useValue: loginSpy },
        { provide: Router, useValue: routerSpy },
        { provide: MatSnackBar, useValue: snackBarSpy },
        /* RouterLink in NavToolbar requires ActivatedRoute */
        { provide: ActivatedRoute, useValue: {} },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
    loginService = TestBed.inject(LoginService) as jasmine.SpyObj<LoginService>;
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    snackBar = TestBed.inject(MatSnackBar) as jasmine.SpyObj<MatSnackBar>;
  });

  afterEach(() => localStorage.clear());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should call setAuth and navigate to admin dashboard on successful admin login', () => {
    const token = fakeJwt({ role: 'admin' });
    const response: LoginResponse = { username: 'admin', loginStatus: true, role: 'admin', token };
    loginService.login.and.returnValue(of(response));
    spyOn(authService, 'setAuth').and.callThrough();

    component.user = { username: 'admin', password: 'admin123' };
    component.login();

    expect(authService.setAuth).toHaveBeenCalledWith(token);
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard/admin']);
  });

  it('should navigate to manager dashboard for manager role', () => {
    const token = fakeJwt({ role: 'manager' });
    const response: LoginResponse = { username: 'manager', loginStatus: true, role: 'manager', token };
    loginService.login.and.returnValue(of(response));

    component.user = { username: 'manager', password: 'pass' };
    component.login();

    expect(router.navigate).toHaveBeenCalledWith(['/dashboard/manager']);
  });

  it('should show error snackbar on incorrect credentials', () => {
    const response: LoginResponse = { username: 'user', loginStatus: false, role: '', token: '' };
    loginService.login.and.returnValue(of(response));

    component.user = { username: 'user', password: 'wrong' };
    component.login();

    expect(snackBar.open).toHaveBeenCalledWith(
      'Incorrect username or password!', 'Close',
      jasmine.objectContaining({ duration: 5000 })
    );
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('should show error snackbar on HTTP error', () => {
    loginService.login.and.returnValue(throwError(() => new Error('Network error')));

    component.user = { username: 'user', password: 'pass' };
    component.login();

    expect(snackBar.open).toHaveBeenCalledWith(
      'An error occurred, please try again later', 'Close',
      jasmine.objectContaining({ duration: 5000 })
    );
  });

  it('should show success snackbar on successful login', () => {
    const token = fakeJwt({ role: 'admin' });
    const response: LoginResponse = { username: 'admin', loginStatus: true, role: 'admin', token };
    loginService.login.and.returnValue(of(response));

    component.login();

    expect(snackBar.open).toHaveBeenCalledWith(
      'Login successful', 'Close',
      jasmine.objectContaining({ duration: 3000 })
    );
  });

  it('should bind user model correctly', () => {
    component.user = { username: 'testuser', password: 'testpass' };
    expect(component.user.username).toBe('testuser');
    expect(component.user.password).toBe('testpass');
  });

  it('should navigate to /dashboard for unknown roles', () => {
    const token = fakeJwt({ role: 'unknown' });
    const response: LoginResponse = { username: 'u', loginStatus: true, role: 'unknown', token };
    loginService.login.and.returnValue(of(response));

    component.login();

    /* unknown role not in ROLE_DASHBOARD → falls back to /dashboard */
    expect(router.navigate).toHaveBeenCalledWith(['/dashboard']);
  });

  it('should toggle mobile menu', () => {
    expect(component.isMenuOpen).toBeFalse();
    component.toggleMenu();
    expect(component.isMenuOpen).toBeTrue();
    component.toggleMenu();
    expect(component.isMenuOpen).toBeFalse();
  });
});
