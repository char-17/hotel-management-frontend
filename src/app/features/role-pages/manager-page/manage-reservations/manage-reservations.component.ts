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
import { ReservationService } from '../../../../core/services/reservation.service';
import { Reservation } from '../../../../core/models/reservation.model';
import { CrudStateService } from '../../../../core/services/crud-state.service';
/* Base class provides all shared CRUD logic */
import { BaseCrudComponent } from '../../../../shared/components/base-crud/base-crud.component';

@Component({
  selector: 'app-manage-reservations',
  templateUrl: './manage-reservations.component.html',
  styleUrl: './manage-reservations.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, MatIcon, MatCard, MatTable, MatSort,
    MatColumnDef, MatHeaderCell, MatHeaderCellDef, MatCell, MatCellDef,
    MatIconButton, MatTooltip, MatHeaderRow, MatHeaderRowDef,
    MatRow, MatRowDef, MatPaginator, MatProgressSpinner, MatFabButton,
  ]
})
export class ManageReservationsComponent extends BaseCrudComponent<Reservation> {
  displayedColumns = [
    'reservationId', 'checkInDate', 'checkOutDate', 'numberOfGuests', 'status', 'actions',
  ];

  readonly entityName = 'reservation';
  /* Signal-based state service — holds reactive cache for reservations */
  readonly service: CrudStateService<Reservation>;

  constructor(reservationService: ReservationService) {
    super();
    this.service = reservationService;
  }

  createBlankItem(): Reservation {
    return { checkInDate: '', checkOutDate: '', numberOfGuests: 1, status: 'PENDING' } as Reservation;
  }

  getItemId(item: Reservation): number | undefined {
    return item.reservationId;
  }

  /* Build reactive form for inline reservation editing */
  buildEditForm(item: Reservation): FormGroup {
    return this.fb.group({
      checkInDate: [item.checkInDate, Validators.required],
      checkOutDate: [item.checkOutDate, Validators.required],
      numberOfGuests: [item.numberOfGuests, [Validators.required, Validators.min(1)]],
      status: [item.status, Validators.required],
    });
  }
}
