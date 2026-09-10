import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  MatCell, MatCellDef, MatColumnDef, MatHeaderCell, MatHeaderCellDef,
  MatHeaderRow, MatHeaderRowDef, MatRow, MatRowDef, MatTable,
} from '@angular/material/table';
import { MatPaginator } from '@angular/material/paginator';
import { MatSort } from '@angular/material/sort';
import { MatIcon } from '@angular/material/icon';
import { MatCard } from '@angular/material/card';
import { MatFabButton, MatIconButton } from '@angular/material/button';
import { MatTooltip } from '@angular/material/tooltip';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
/* Centralized core imports — NgIf removed: template migrated to @if/@else control flow */
import { InvoiceService } from '../../../../core/services/invoice.service';
import { Invoice } from '../../../../core/models/invoice.model';
import { CrudStateService } from '../../../../core/services/crud-state.service';
/* Base class provides all shared CRUD logic */
import { BaseCrudComponent } from '../../../../shared/components/base-crud/base-crud.component';

@Component({
  selector: 'app-manage-invoices',
  templateUrl: './manage-invoices.component.html',
  styleUrl: './manage-invoices.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, MatIcon, MatCard, MatTable, MatSort,
    MatColumnDef, MatHeaderCell, MatHeaderCellDef, MatCell, MatCellDef,
    MatIconButton, MatTooltip, MatHeaderRow, MatHeaderRowDef,
    MatRow, MatRowDef, MatPaginator, MatProgressSpinner, MatFabButton,
  ]
})
export class ManageInvoicesComponent extends BaseCrudComponent<Invoice> {
  displayedColumns = [
    'invoiceId', 'amount', 'date', 'paymentStatus', 'actions',
  ];

  readonly entityName = 'invoice';
  /* Signal-based state service — holds reactive cache for invoices */
  readonly service: CrudStateService<Invoice>;

  constructor(invoiceService: InvoiceService) {
    super();
    this.service = invoiceService;
  }

  createBlankItem(): Invoice {
    return { amount: 0, date: '', paymentStatus: 'PENDING' } as Invoice;
  }

  getItemId(item: Invoice): number | undefined {
    return item.invoiceId;
  }

  /* Build reactive form for inline invoice editing */
  buildEditForm(item: Invoice): FormGroup {
    return this.fb.group({
      amount: [item.amount, [Validators.required, Validators.min(0)]],
      date: [item.date, Validators.required],
      paymentStatus: [item.paymentStatus, Validators.required],
    });
  }
}
