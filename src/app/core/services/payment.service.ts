import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';
import { map } from 'rxjs/operators';
/* Centralized imports from core — models and environment live alongside this service */
import { environment } from '../../../environments/environment';
import { Page } from '../models/page.model';
/* Every record, not the API's first 20: the table pages, sorts and searches them itself */
import { LIST_ALL_PARAMS } from '../constants/list-limit.constant';
import { Payment } from '../models/payment.model';
import { CrudStateService } from './crud-state.service';

@Injectable({ providedIn: 'root' })
export class PaymentService implements CrudStateService<Payment> {
  /* Backend endpoint for payments */
  private apiUrl = `${environment.apiUrl}/payments`;

  /* Private writable signals — internal state */
  private readonly _items = signal<Payment[]>([]);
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
    this.http.get<Page<Payment>>(this.apiUrl, { params: LIST_ALL_PARAMS }).pipe(
      map(page => page.content),
      catchError(err => {
        this._error.set('Failed to load payments');
        console.error('Error loading payments:', err);
        return of([] as Payment[]);
      }),
    ).subscribe(data => {
      this._items.set(data);
      this._isLoading.set(false);
    });
  }

  /* Kept for backward compat (tests) */
  getAll(): Observable<Payment[]> {
    return this.http.get<Page<Payment>>(this.apiUrl, { params: LIST_ALL_PARAMS }).pipe(map(page => page.content));
  }

  getById(id: number): Observable<Payment> {
    return this.http.get<Payment>(`${this.apiUrl}/${id}`);
  }

  /* Pessimistic create — server confirms then cache updates */
  create(payment: Payment): Observable<Payment> {
    return this.http.post<Payment>(this.apiUrl, payment).pipe(
      tap(created => this._items.update(items => [created, ...items])),
    );
  }

  /* Pessimistic update — server confirms then cache updates */
  update(id: number, payment: Payment): Observable<Payment> {
    return this.http.put<Payment>(`${this.apiUrl}/${id}`, payment).pipe(
      tap(updated => this._items.update(items =>
        items.map(item => item.paymentId === id ? updated : item),
      )),
    );
  }

  /* Pessimistic delete — server confirms then cache updates */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this._items.update(items => items.filter(item => item.paymentId !== id))),
    );
  }
}
