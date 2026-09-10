import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

/** Helper: build a fake JWT with the given payload claims */
function fakeJwt(payload: Record<string, unknown>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = btoa(JSON.stringify(payload));
  return `${header}.${body}.fake-signature`;
}

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    /* Clear localStorage before each test so tests are isolated */
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
    });
    service = TestBed.inject(AuthService);
  });

  afterEach(() => localStorage.clear());

  // --- setAuth ---

  it('should store token in localStorage and update signal', () => {
    const token = fakeJwt({ role: 'admin', sub: 'user1' });
    service.setAuth(token);
    expect(localStorage.getItem('authToken')).toBe(token);
    expect(service.getToken()).toBe(token);
  });

  it('should derive role from JWT payload via setAuth', () => {
    service.setAuth(fakeJwt({ role: 'manager' }));
    expect(service.userRole()).toBe('manager');
  });

  it('should default to client when JWT has no role claim', () => {
    service.setAuth(fakeJwt({ sub: 'user1' }));
    expect(service.userRole()).toBe('client');
  });

  // --- isAuthenticated ---

  it('should return true when token is set', () => {
    service.setAuth(fakeJwt({ role: 'admin' }));
    expect(service.isAuthenticated()).toBeTrue();
  });

  it('should return false when no token is set', () => {
    expect(service.isAuthenticated()).toBeFalse();
  });

  // --- userRole computed ---

  it('should expose userRole as a computed signal', () => {
    expect(service.userRole()).toBe('');
    service.setAuth(fakeJwt({ role: 'staff' }));
    expect(service.userRole()).toBe('staff');
  });

  // --- decodeTokenRole ---

  it('should decode role from a valid JWT', () => {
    const token = fakeJwt({ role: 'admin', sub: 'u1' });
    expect(service.decodeTokenRole(token)).toBe('admin');
  });

  it('should return client for a JWT without role claim', () => {
    const token = fakeJwt({ sub: 'u1' });
    expect(service.decodeTokenRole(token)).toBe('client');
  });

  it('should return client for a malformed token', () => {
    expect(service.decodeTokenRole('not-a-jwt')).toBe('client');
  });

  it('should return client for an empty string', () => {
    expect(service.decodeTokenRole('')).toBe('client');
  });

  it('should handle base64url characters in payload', () => {
    /* Manually build a token with base64url chars (- and _) */
    const payload = { role: 'manager' };
    const header = btoa(JSON.stringify({ alg: 'HS256' }));
    /* Force base64url encoding by replacing + with - and / with _ */
    const body = btoa(JSON.stringify(payload)).replace(/\+/g, '-').replace(/\//g, '_');
    const token = `${header}.${body}.sig`;
    expect(service.decodeTokenRole(token)).toBe('manager');
  });

  // --- hasAccess ---

  it('should grant access when user role matches allowed role', () => {
    service.setAuth(fakeJwt({ role: 'manager' }));
    expect(service.hasAccess(['manager'])).toBeTrue();
  });

  it('should grant access when user role outranks allowed role (admin > manager)', () => {
    service.setAuth(fakeJwt({ role: 'admin' }));
    expect(service.hasAccess(['manager'])).toBeTrue();
  });

  it('should deny access when user role is lower than allowed role', () => {
    service.setAuth(fakeJwt({ role: 'client' }));
    expect(service.hasAccess(['admin'])).toBeFalse();
  });

  it('should deny access when no token is set', () => {
    expect(service.hasAccess(['admin'])).toBeFalse();
  });

  it('should grant access when any of the allowed roles matches', () => {
    service.setAuth(fakeJwt({ role: 'staff' }));
    expect(service.hasAccess(['admin', 'manager', 'staff'])).toBeTrue();
  });

  // --- logout ---

  it('should clear token and role on logout', () => {
    service.setAuth(fakeJwt({ role: 'admin' }));
    service.logout();
    expect(service.isAuthenticated()).toBeFalse();
    expect(service.userRole()).toBe('');
    expect(localStorage.getItem('authToken')).toBeNull();
  });

  // --- Constructor rehydration ---

  it('should rehydrate role from localStorage token on construction', () => {
    /* Pre-set a token in localStorage before constructing a new service instance */
    const token = fakeJwt({ role: 'manager' });
    localStorage.setItem('authToken', token);
    /* Create a fresh service instance to test constructor rehydration */
    const freshService = TestBed.inject(AuthService);
    /* Note: Angular's providedIn:root means same instance — so we test via a new TestBed */
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] });
    const rehydrated = TestBed.inject(AuthService);
    expect(rehydrated.isAuthenticated()).toBeTrue();
    expect(rehydrated.userRole()).toBe('manager');
  });

  // --- getToken ---

  it('should return the current token via getToken()', () => {
    const token = fakeJwt({ role: 'admin' });
    service.setAuth(token);
    expect(service.getToken()).toBe(token);
  });
});
