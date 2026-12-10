import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';
import { map } from 'rxjs/operators';
/* Centralized imports from core — models and environment live alongside this service */
import { environment } from '../../../environments/environment';
import { Page } from '../models/page.model';
/* Every record, not the API's first 20: the table pages, sorts and searches them itself */
import { LIST_ALL_PARAMS } from '../constants/list-limit.constant';
import { DeskAction, Reservation } from '../models/reservation.model';
import { CrudStateService } from './crud-state.service';

@Injectable({ providedIn: 'root' })
export class ReservationService implements CrudStateService<Reservation> {
  /* Uses centralized environment URL */
  private apiUrl = `${environment.apiUrl}/reservations`;

  /* Private writable signals — internal state */
  private readonly _items = signal<Reservation[]>([]);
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
    this.http.get<Page<Reservation>>(this.apiUrl, { params: LIST_ALL_PARAMS }).pipe(
      map(page => page.content),
      catchError(err => {
        this._error.set('Failed to load reservations');
        console.error('Error loading reservations:', err);
        return of([] as Reservation[]);
      }),
    ).subscribe(data => {
      this._items.set(data);
      this._isLoading.set(false);
    });
  }

  /* Kept for backward compat (tests) */
  getAll(): Observable<Reservation[]> {
    return this.http.get<Page<Reservation>>(this.apiUrl, { params: LIST_ALL_PARAMS }).pipe(map(page => page.content));
  }

  getById(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(`${this.apiUrl}/${id}`);
  }

  /* Pessimistic create — server confirms then cache updates */
  create(reservation: Reservation): Observable<Reservation> {
    return this.http.post<Reservation>(this.apiUrl, reservation).pipe(
      tap(created => this._items.update(items => [created, ...items])),
    );
  }

  /* Pessimistic update — server confirms then cache updates */
  update(id: number, reservation: Reservation): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.apiUrl}/${id}`, reservation).pipe(
      tap(updated => this._items.update(items =>
        items.map(item => item.reservationId === id ? updated : item),
      )),
    );
  }

  /* Pessimistic delete — server confirms then cache updates */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`).pipe(
      tap(() => this._items.update(items => items.filter(item => item.reservationId !== id))),
    );
  }

  /* Confirm, check in, check out or cancel through the front-desk rules, which also move the room
     (occupied, needs cleaning) and issue the invoice at check-out. The screen had no way to do this
     and the status had to be typed by hand */
  runDeskAction(id: number, action: DeskAction): Observable<Reservation> {
    return this.http.post<Reservation>(`${environment.apiUrl}/front-desk/${action}/${id}`, null).pipe(
      tap(updated => this._items.update(items =>
        items.map(item => item.reservationId === id ? updated : item),
      )),
    );
  }
}
