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
import { PaymentService } from '../../../../core/services/payment.service';
import { Payment, PAYMENT_METHODS } from '../../../../core/models/payment.model';
import { CrudStateService } from '../../../../core/services/crud-state.service';
/* The invoice picker lists these */
import { InvoiceService } from '../../../../core/services/invoice.service';
/* Base class provides all shared CRUD logic */
import { BaseCrudComponent } from '../../../../shared/components/base-crud/base-crud.component';

/* The smallest amount the server takes: it refuses a payment of 0 */
const MIN_PAYMENT = 0.01;

@Component({
  selector: 'app-manage-payments',
  templateUrl: './manage-payments.component.html',
  styleUrl: './manage-payments.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, MatIcon, MatCard, MatTable, MatSort, MatSortHeader,
    MatColumnDef, MatHeaderCell, MatHeaderCellDef, MatCell, MatCellDef,
    MatIconButton, MatTooltip, MatHeaderRow, MatHeaderRowDef,
    MatRow, MatRowDef, MatPaginator, MatProgressSpinner, MatFabButton,
  ]
})
export class ManagePaymentsComponent extends BaseCrudComponent<Payment> implements OnInit {
  /* The invoice is shown and chosen here; a payment could not say what it paid */
  displayedColumns = [
    'paymentId', 'invoice', 'paymentDate', 'amount', 'paymentMethod', 'actions',
  ];

  readonly entityName = 'payment';
  /* Signal-based state service — holds reactive cache for payments */
  readonly service: CrudStateService<Payment>;
  /* Suggestions while typing the method */
  readonly paymentMethods = PAYMENT_METHODS;

  private readonly invoiceService = inject(InvoiceService);
  readonly invoices = this.invoiceService.items;

  constructor(paymentService: PaymentService) {
    super();
    this.service = paymentService;
  }

  override ngOnInit(): void {
    super.ngOnInit();
    this.invoiceService.refresh();
  }

  createBlankItem(): Payment {
    return { paymentDate: '', amount: 0, paymentMethod: '', invoice: null };
  }

  getItemId(item: Payment): number | undefined {
    return item.paymentId;
  }

  /* Build reactive form for inline payment editing. The server refuses a payment of 0, so the form
     does too and names the field before sending */
  buildEditForm(item: Payment): FormGroup {
    return this.fb.group({
      invoice: [item.invoice?.invoiceId ?? null],
      paymentDate: [item.paymentDate, Validators.required],
      amount: [item.amount, [Validators.required, Validators.min(MIN_PAYMENT)]],
      paymentMethod: [item.paymentMethod, Validators.required],
    });
  }

  /* The picker holds an id; the API takes the invoice as a linked record */
  protected override applyForm(row: Payment, value: Record<string, unknown>): Payment {
    const { invoice, ...fields } = value;
    return {
      ...row,
      ...fields,
      invoice: invoice ? { invoiceId: invoice as number } : null,
    } as Payment;
  }

  protected override sortValue(row: Payment, column: string): string | number {
    return column === 'invoice' ? this.comparable(row.invoice?.invoiceId) : super.sortValue(row, column);
  }

  /* Names the record in the delete question */
  protected override describe(item: Payment): string {
    return `payment #${item.paymentId} of ${item.amount}`;
  }
}
