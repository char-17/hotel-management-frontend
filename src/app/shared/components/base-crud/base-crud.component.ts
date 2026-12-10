import {
  AfterViewInit, ChangeDetectorRef, Directive, effect, inject, OnInit, ViewChild,
} from '@angular/core';
import { HttpErrorResponse, HttpStatusCode } from '@angular/common/http';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { MatTableDataSource } from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatDialog } from '@angular/material/dialog';
import { Observable } from 'rxjs';
import { CrudStateService } from '../../../core/services/crud-state.service';
import {
  ConfirmDialogComponent, ConfirmDialogData,
} from '../confirm-dialog/confirm-dialog.component';

/* Fields that say nothing to a person searching a table */
const NOT_SEARCHED = new Set(['version', 'password']);
/* Linked records are searched one level deep (a reservation's guest and room), not further */
const SEARCH_DEPTH = 2;

/**
 * Abstract base for all inline CRUD table components.
 * Subclasses provide: service, entityName, displayedColumns,
 * createBlankItem(), getItemId(), and buildEditForm().
 * Uses signal-based state from CrudStateService — an effect bridges
 * service.items() to dataSource.data for automatic table updates.
 *
 * Rows are identified by the record itself, not by their position: with searching and sorting the
 * position on screen no longer matches the position in the data.
 */
@Directive()
export abstract class BaseCrudComponent<T> implements OnInit, AfterViewInit {
  /* Shared table state — identical across all 9 manage-* components */
  dataSource = new MatTableDataSource<T>();
  /* The record whose row is open for editing; templates compare their row against it */
  editingRow: T | null = null;
  isCreating = false;
  /* Reactive form for the row currently being edited */
  editForm: FormGroup | null = null;
  /* Current search text, bound back to the search box so clearing it here clears the box too */
  filterText = '';
  /* A save is on its way; a second Enter or click must not send the same new record twice */
  private saving = false;

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  /* Injected via inject() so subclasses don't need to pass them through super() */
  protected snackBar = inject(MatSnackBar);
  protected dialog = inject(MatDialog);
  protected cdr = inject(ChangeDetectorRef);
  protected fb = inject(FormBuilder);

  /* Subclass must provide these members — CrudStateService extends CrudService with signals */
  abstract readonly service: CrudStateService<T>;
  abstract readonly entityName: string;
  abstract readonly displayedColumns: string[];
  abstract createBlankItem(): T;
  abstract getItemId(item: T): number | undefined;
  /* Build a FormGroup pre-filled with the item's values and validators */
  abstract buildEditForm(item: T): FormGroup;

  constructor() {
    /* Bridge service.items() signal → dataSource.data + trigger OnPush change detection.
       An unsaved new row is not in the cache, so it is kept when the cache changes meanwhile */
    effect(() => {
      const items = this.service.items();
      this.dataSource.data = this.isCreating && this.editingRow ? [this.editingRow, ...items] : items;
      this.cdr.markForCheck();
    });

    /* Search looks through every shown value, including the linked guest, room or employee; the
       default only saw top-level fields. The row being created always stays visible */
    this.dataSource.filterPredicate = (row, filter) =>
      this.isNewRow(row) || this.searchText(row, SEARCH_DEPTH).includes(filter);

    /* Sorting by a linked record uses what the cell shows (see sortValue); the new row stays first */
    const defaultSortData = this.dataSource.sortData;
    this.dataSource.sortingDataAccessor = (row, column) => this.sortValue(row, column);
    this.dataSource.sortData = (rows, sort) => {
      const sorted = defaultSortData(rows, sort);
      const newRow = sorted.find((row) => this.isNewRow(row));
      return newRow ? [newRow, ...sorted.filter((row) => row !== newRow)] : sorted;
    };
  }

  ngOnInit(): void {
    this.loadData();
  }

  ngAfterViewInit(): void {
    /* Wire Material paginator and sort to the data source */
    this.dataSource.paginator = this.paginator;
    this.dataSource.sort = this.sort;
    /* An open editor belongs to one row of one page — close it when the page or the order changes,
       otherwise the row being edited could move out of sight */
    this.paginator?.page.subscribe(() => this.cancelEdit());
    this.sort?.sortChange.subscribe(() => this.cancelEdit());
  }

  /* Helper to get a typed FormControl from the edit form — used in templates */
  getControl(name: string): FormControl {
    return this.editForm!.get(name) as FormControl;
  }

  /* Snackbar helpers — shared across all manage-* components */
  protected showSuccess(msg: string): void {
    this.snackBar.open(msg, 'Close', { duration: 3000 });
  }

  protected showError(msg: string): void {
    this.snackBar.open(msg, 'Close', { duration: 5000, panelClass: ['error-snackbar'] });
  }

  /* Trigger service to refresh signal cache from backend */
  loadData(): void {
    /* A reload replaces the rows under an open editor; after "+" the editor would then sit on an
       existing record and save it as a new one */
    this.cancelEdit();
    this.service.refresh();
  }

  /* Search box: filters the loaded records in the browser */
  applyFilter(text: string): void {
    this.cancelEdit();
    this.filterText = text;
    this.dataSource.filter = text.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }

  /* Insert a blank row at the top for inline creation */
  addItem(): void {
    /* One unfinished action at a time: drop an open editor before starting another */
    this.cancelEdit();
    /* The blank row is kept first by the search and sort above, so it is always on the first page */
    this.dataSource.paginator?.firstPage();
    const newItem = this.createBlankItem();
    this.editingRow = newItem;
    this.isCreating = true;
    this.editForm = this.buildEditForm(newItem);
    /* A new array: the old one is the service's cache, which must not hold an unsaved row */
    this.dataSource.data = [newItem, ...this.dataSource.data];
  }

  /* Enter edit mode for a row */
  editItem(item: T): void {
    this.cancelEdit();
    this.editingRow = item;
    /* Create reactive form pre-filled with current row values */
    this.editForm = this.buildEditForm(item);
  }

  /* Save the edited row — POST for new, PUT for existing */
  saveItem(): void {
    const row = this.editingRow;
    const form = this.editForm;
    if (!row || !form || this.saving) {
      return;
    }
    /* Validate the reactive form before saving, and say which fields need attention */
    if (form.invalid) {
      form.markAllAsTouched();
      this.showError(`Please fix validation errors: ${this.invalidFieldNames(form).join(', ')}.`);
      return;
    }

    const item = this.applyForm(row, form.getRawValue());
    const id = this.getItemId(row);
    if (!this.isCreating && id === undefined) {
      this.showError(`Cannot save: ${this.entityName} ID is undefined.`);
      this.cancelEdit();
      return;
    }
    const request: Observable<T> = this.isCreating ? this.service.create(item) : this.service.update(id!, item);
    const failure = this.isCreating ? `Failed to create ${this.entityName}.` : 'Failed to save changes.';
    const wasCreating = this.isCreating;

    this.saving = true;
    request.subscribe({
      next: () => {
        this.saving = false;
        this.finishEdit();
        /* A new record is reloaded so the table shows the server's version, ids included */
        if (wasCreating) {
          this.loadData();
        }
        this.cdr.markForCheck();
      },
      /* The editor stays open with everything typed, so the user can correct the field the server
         named instead of typing the whole row again */
      error: (error: HttpErrorResponse) => {
        this.saving = false;
        console.error(`Error saving ${this.entityName}:`, error);
        this.showError(this.refusalReason(error, failure));
        this.cdr.markForCheck();
      },
    });
  }

  /* Enter in a field of the open row saves it, as in a form. Only from a text field: Enter on the Save
     button is already a click, and on a list it opens the list */
  saveOnEnter(event: Event, row: T): void {
    if (row === this.editingRow && (event.target as HTMLElement).tagName === 'INPUT') {
      event.preventDefault();
      this.saveItem();
    }
  }

  /* Leave edit mode without saving; a new row that was never saved disappears */
  cancelEdit(): void {
    if (this.isCreating && this.editingRow) {
      const unsaved = this.editingRow;
      this.finishEdit();
      this.dataSource.data = this.dataSource.data.filter((row) => row !== unsaved);
      return;
    }
    this.finishEdit();
  }

  /* Delete after confirmation via Material dialog */
  deleteItem(item: T): void {
    const id = this.getItemId(item);
    if (id === undefined) {
      this.showError(`Cannot delete: ${this.entityName} ID is undefined.`);
      return;
    }
    this.cancelEdit();
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Confirm Delete',
        message: `Delete ${this.describe(item)}?`,
      } as ConfirmDialogData,
    });
    dialogRef.afterClosed().subscribe(confirmed => {
      if (confirmed) {
        /* Success and failure are separate paths: with one shared path a refused deletion still removed
           the row from the table. On success the service drops the record from its cache, and the
           effect above redraws the table */
        this.service.delete(id).subscribe({
          next: () => this.cdr.markForCheck(),
          error: (error) => {
            console.error(`Error deleting ${this.entityName}:`, error);
            this.showError(this.refusalReason(error, `Failed to delete ${this.entityName}.`));
            /* Notify OnPush — error feedback shown */
            this.cdr.markForCheck();
          },
        });
      }
    });
  }

  /* How the delete question names a record. Screens override it with what a person recognises (room 101,
     a guest's name); "Delete room #5?" alone did not say which room that was */
  protected describe(item: T): string {
    return `${this.entityName} #${this.getItemId(item)}`;
  }

  /* Turns the form's values into the record sent to the server. Screens with linked records override
     it, because the form holds only the linked record's id */
  protected applyForm(row: T, value: Record<string, unknown>): T {
    return { ...row, ...value } as T;
  }

  /* What a column is sorted by; screens override it for columns that show a linked record */
  protected sortValue(row: T, column: string): string | number {
    return this.comparable((row as Record<string, unknown>)[column]);
  }

  /* Numbers kept in text (room "99" and "101", a salary) sort as numbers, everything else
     alphabetically without regard to case */
  protected comparable(value: unknown): string | number {
    if (typeof value === 'number') {
      return value;
    }
    const text = String(value ?? '');
    const asNumber = Number(text);
    return text.trim() !== '' && !Number.isNaN(asNumber) ? asNumber : text.toLowerCase();
  }

  /* A 4xx is the server refusing on purpose and its message says why ("Room 101 has reservations",
     "already taken", "not found"); a crash or a lost connection gets the screen's own wording */
  protected refusalReason(error: HttpErrorResponse, fallback: string): string {
    const refused = error.status >= HttpStatusCode.BadRequest && error.status < HttpStatusCode.InternalServerError;
    return (refused && error.error?.message) || fallback;
  }

  private finishEdit(): void {
    this.editingRow = null;
    this.isCreating = false;
    this.editForm = null;
  }

  private isNewRow(row: T): boolean {
    return this.isCreating && row === this.editingRow;
  }

  /* "roomNumber" → "room number", so the message names fields the way the table headers do */
  private invalidFieldNames(form: FormGroup): string[] {
    return Object.entries(form.controls)
      .filter(([, control]) => control.invalid)
      .map(([name]) => name.replace(/([A-Z])/g, ' $1').toLowerCase());
  }

  /* All shown values of a record and of its linked records, lower-cased, for the search box */
  private searchText(value: unknown, depth: number): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (typeof value !== 'object') {
      return String(value).toLowerCase();
    }
    if (depth === 0) {
      return '';
    }
    return Object.entries(value as Record<string, unknown>)
      .filter(([key]) => !NOT_SEARCHED.has(key))
      .map(([, nested]) => this.searchText(nested, depth - 1))
      .join(' ');
  }
}
