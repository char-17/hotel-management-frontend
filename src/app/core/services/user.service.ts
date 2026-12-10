import { Injectable, signal } from '@angular/core';
/* Centralized imports from core — models and environment live alongside this service */
import { environment } from '../../../environments/environment';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { User } from '../models/user.model';
import { Page } from '../models/page.model';
/* Every record, not the API's first 20: the table pages, sorts and searches them itself */
import { LIST_ALL_PARAMS } from '../constants/list-limit.constant';
import { CrudStateService } from './crud-state.service';

@Injectable({ providedIn: 'root' })
export class UserService implements CrudStateService<User> {
  private readonly apiUrl = `${environment.apiUrl}/users`;

  /* Private writable signals — internal state */
  private readonly _items = signal<User[]>([]);
  private readonly _isLoading = signal(false);
  private readonly _error = signal<string | null>(null);

  /* Public readonly signals — components bind to these */
  readonly items = this._items.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();

  constructor(private http: HttpClient) {}

  /* Refresh signal cache from backend */
  refresh(): void {
    this._isLoading.set(true);
    this._error.set(null);
    this.http.get<Page<User>>(this.apiUrl, { params: LIST_ALL_PARAMS }).pipe(
      map(page => page.content),
      catchError(err => {
        this._error.set('Failed to load users');
        console.error('Error loading users:', err);
        return of([] as User[]);
      }),
    ).subscribe(data => {
      this._items.set(data);
      this._isLoading.set(false);
    });
  }

  /* Standard CRUD methods — conform to CrudService<User> interface */
  getAll(): Observable<User[]> {
    return this.http.get<Page<User>>(this.apiUrl, { params: LIST_ALL_PARAMS }).pipe(map(page => page.content));
  }

  /* Create a new user — POST to /api/auth/register since UsersController has no POST */
  create(user: User): Observable<User> {
    return this.http.post<User>(`${environment.apiUrl}/auth/register`, user).pipe(
      tap(created => this._items.update(items => [created, ...items])),
    );
  }

  /* Pessimistic update — server confirms then cache updates */
  update(id: number, user: User): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}`, user).pipe(
      tap(updated => this._items.update(items =>
        items.map(item => item.id === id ? updated : item),
      )),
    );
  }

  /* Pessimistic delete — server confirms then cache updates */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this._items.update(items => items.filter(item => item.id !== id))),
    );
  }
}
