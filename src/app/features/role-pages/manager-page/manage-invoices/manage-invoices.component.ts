import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MatCell, MatCellDef, MatColumnDef, MatHeaderCell, MatHeaderCellDef,
  MatHeaderRow, MatHeaderRowDef, MatRow, MatRowDef, MatTable,
} from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
/* MatSortHeader: every column header sorts the table */
import { MatSort, MatSortHeader } from '@angular/material/sort';
import { MatIcon } from '@angular/material/icon';
import { MatCard } from '@angular/material/card';
import { MatFabButton, MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
/* Centralized core imports — NgIf removed: template migrated to @if/@else control flow */
import { InvoiceService } from '../../../../core/services/invoice.service';
import { Invoice } from '../../../../core/models/invoice.model';
import { CrudStateService } from '../../../../core/services/crud-state.service';
/* The reservation picker lists these */
import { ReservationService } from '../../../../core/services/reservation.service';
/* Base class provides all shared CRUD logic */
import { BaseCrudComponent } from '../../../../shared/components/base-crud/base-crud.component';

@Component({
  selector: 'app-manage-invoices',
  templateUrl: './manage-invoices.component.html',
  styleUrl: './manage-invoices.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, MatIcon, MatCard, MatTable, MatSort, MatSortHeader,
    MatColumnDef, MatHeaderCell, MatHeaderCellDef, MatCell, MatCellDef,
    MatIconButton, MatTooltip, MatHeaderRow, MatHeaderRowDef,
    MatRow, MatRowDef, MatPaginator, MatProgressSpinner, MatFabButton,
  ]
})
export class ManageInvoicesComponent extends BaseCrudComponent<Invoice> implements OnInit {
  /* The reservation is shown and chosen here; an invoice could not say what it was for */
  displayedColumns = [
    'invoiceId', 'reservation', 'amount', 'date', 'paymentStatus', 'actions',
  ];

  readonly entityName = 'invoice';
  /* Signal-based state service — holds reactive cache for invoices */
  readonly service: CrudStateService<Invoice>;

  private readonly reservationService = inject(ReservationService);
  readonly reservations = this.reservationService.items;

  constructor(invoiceService: InvoiceService) {
    super();
    this.service = invoiceService;
  }

  override ngOnInit(): void {
    super.ngOnInit();
    this.reservationService.refresh();
  }

  createBlankItem(): Invoice {
    return { amount: 0, date: '', paymentStatus: 'PENDING', reservation: null };
  }

  getItemId(item: Invoice): number | undefined {
    return item.invoiceId;
  }

  /* Build reactive form for inline invoice editing. The payment status is not edited: the server sets
     it from the payments (PAID once they cover the amount) */
  buildEditForm(item: Invoice): FormGroup {
    return this.fb.group({
      reservation: [item.reservation?.reservationId ?? null],
      amount: [item.amount, [Validators.required, Validators.min(0)]],
      date: [item.date, Validators.required],
    });
  }

  /* The picker holds an id; the API takes the reservation as a linked record */
  protected override applyForm(row: Invoice, value: Record<string, unknown>): Invoice {
    const { reservation, ...fields } = value;
    return {
      ...row,
      ...fields,
      reservation: reservation ? { reservationId: reservation as number } : null,
    } as Invoice;
  }

  protected override sortValue(row: Invoice, column: string): string | number {
    return column === 'reservation' ? this.comparable(row.reservation?.reservationId) : super.sortValue(row, column);
  }
}
