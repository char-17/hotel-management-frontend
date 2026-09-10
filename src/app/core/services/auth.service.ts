import { computed, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { User } from '../models/user.model';
import { environment } from '../../../environments/environment';

/* Role hierarchy: admin > manager > staff > client (guests don't have accounts) */
const ROLE_HIERARCHY: Record<string, number> = {
  admin: 100,
  manager: 50,
  staff: 30,
  client: 10,
};

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly apiUrl: string;
  /* Storage key for persisting JWT token across page refreshes */
  private static readonly TOKEN_KEY = 'authToken';

  /* Reactive signals — single source of truth for auth state */
  private readonly _token = signal(localStorage.getItem('authToken') ?? '');
  /* Role is derived from the stored token on startup — no separate localStorage key needed */
  private readonly _userRole = signal('');

  /* Computed signals consumed by templates and guards */
  readonly isAuthenticated = computed(() => !!this._token());
  readonly userRole = computed(() => this._userRole());

  constructor(private http: HttpClient) {
    /* Auth endpoints live under /api/auth on the backend */
    this.apiUrl = `${environment.apiUrl}/auth`;
    /* Re-derive role from the stored token on page load (no separate localStorage key) */
    const storedToken = this._token();
    if (storedToken) {
      this._userRole.set(this.decodeTokenRole(storedToken));
    }
  }

  register(user: User): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/register`, user);
  }

  /** Decode role from JWT payload — uses browser atob(), no library needed.
   *  JWT format: header.payload.signature — payload is base64url-encoded JSON with a "role" claim. */
  decodeTokenRole(token: string): string {
    try {
      const payload = token.split('.')[1];
      if (!payload) return 'client';
      /* Convert base64url to standard base64 before decoding */
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const json = JSON.parse(atob(base64));
      return json.role || 'client';
    } catch {
      /* Malformed token — fall back to lowest-privilege role */
      return 'client';
    }
  }

  /** Store token and derive role from JWT — updates localStorage AND reactive signals */
  setAuth(token: string): void {
    localStorage.setItem(AuthService.TOKEN_KEY, token);
    this._token.set(token);
    /* Derive role from JWT payload instead of trusting the login response's separate role field */
    const role = this.decodeTokenRole(token);
    this._userRole.set(role);
  }

  /* Check if the user's role is allowed based on role hierarchy */
  hasAccess(allowedRoles: string[]): boolean {
    const role = this._userRole();
    const userLevel = ROLE_HIERARCHY[role] ?? 0;
    /* Grant access if the user's role is in the list OR outranks all listed roles */
    return allowedRoles.some(
      (r) => role === r || userLevel >= (ROLE_HIERARCHY[r] ?? 0)
    );
  }

  /* Clear auth data on logout — resets both localStorage and signals */
  logout(): void {
    localStorage.removeItem(AuthService.TOKEN_KEY);
    this._token.set('');
    this._userRole.set('');
  }

  /** Read token directly — used by auth interceptor */
  getToken(): string {
    return this._token();
  }
}
