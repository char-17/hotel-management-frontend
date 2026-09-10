import { Signal } from '@angular/core';
import { CrudService } from './crud.service';

/**
 * Extended CRUD contract with signal-based state — services hold a reactive cache
 * that BaseCrudComponent reads instead of subscribing per-navigation.
 * Pessimistic updates: server confirms → cache updates via tap().
 */
export interface CrudStateService<T> extends CrudService<T> {
  /* Reactive signal cache — components bind directly to these */
  readonly items: Signal<T[]>;
  readonly isLoading: Signal<boolean>;
  readonly error: Signal<string | null>;

  /* Trigger a fresh HTTP GET and update the signal cache */
  refresh(): void;
}
