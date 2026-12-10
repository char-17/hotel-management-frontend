import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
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
/* The status menu: front-desk steps instead of typing a status by hand */
import { MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
/* Centralized core imports — NgIf removed: template migrated to @if/@else control flow */
import { ReservationService } from '../../../../core/services/reservation.service';
import { DeskAction, Reservation } from '../../../../core/models/reservation.model';
import { CrudStateService } from '../../../../core/services/crud-state.service';
/* The guest and room pickers list these */
import { GuestService } from '../../../../core/services/guest.service';
import { RoomService } from '../../../../core/services/room.service';
/* Base class provides all shared CRUD logic */
import { BaseCrudComponent } from '../../../../shared/components/base-crud/base-crud.component';

interface DeskStep {
  action: DeskAction;
  label: string;
}

const CONFIRM: DeskStep = { action: 'confirm', label: 'Confirm' };
const CHECK_IN: DeskStep = { action: 'check-in', label: 'Check in' };
const CHECK_OUT: DeskStep = { action: 'check-out', label: 'Check out' };
const CANCEL: DeskStep = { action: 'cancel', label: 'Cancel reservation' };

@Component({
  selector: 'app-manage-reservations',
  templateUrl: './manage-reservations.component.html',
  styleUrl: './manage-reservations.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, MatIcon, MatCard, MatTable, MatSort, MatSortHeader,
    MatColumnDef, MatHeaderCell, MatHeaderCellDef, MatCell, MatCellDef,
    MatIconButton, MatTooltip, MatHeaderRow, MatHeaderRowDef,
    MatRow, MatRowDef, MatPaginator, MatProgressSpinner, MatFabButton,
    MatMenu, MatMenuContent, MatMenuItem, MatMenuTrigger,
  ]
})
export class ManageReservationsComponent extends BaseCrudComponent<Reservation> implements OnInit {
  /* Guest and room are shown: the list used to give no way to tell who stays where */
  displayedColumns = [
    'reservationId', 'guest', 'room', 'checkInDate', 'checkOutDate', 'numberOfGuests', 'status', 'actions',
  ];

  readonly entityName = 'reservation';
  /* Signal-based state service — holds reactive cache for reservations */
  readonly service: CrudStateService<Reservation>;
  private readonly reservationService: ReservationService;

  /* Choices for the pickers; a reservation could not be created without choosing a room */
  private readonly guestService = inject(GuestService);
  private readonly roomService = inject(RoomService);
  readonly guests = this.guestService.items;
  readonly rooms = this.roomService.items;

  /* The steps the server allows from each status; the others have none */
  readonly deskSteps: Record<string, DeskStep[]> = {
    PENDING: [CONFIRM, CHECK_IN, CANCEL],
    CONFIRMED: [CHECK_IN, CANCEL],
    CHECKED_IN: [CHECK_OUT],
  };

  constructor(reservationService: ReservationService) {
    super();
    this.service = reservationService;
    this.reservationService = reservationService;
  }

  override ngOnInit(): void {
    super.ngOnInit();
    this.guestService.refresh();
    this.roomService.refresh();
  }

  createBlankItem(): Reservation {
    return { checkInDate: '', checkOutDate: '', numberOfGuests: 1, status: 'PENDING', guest: null, room: null };
  }

  getItemId(item: Reservation): number | undefined {
    return item.reservationId;
  }

  /* Build reactive form for inline reservation editing. The status is not typed any more: the menu
     in the status column changes it through the front desk */
  buildEditForm(item: Reservation): FormGroup {
    return this.fb.group({
      guest: [item.guest?.guestID ?? null],
      room: [item.room?.id ?? null, Validators.required],
      checkInDate: [item.checkInDate, Validators.required],
      checkOutDate: [item.checkOutDate, Validators.required],
      numberOfGuests: [item.numberOfGuests, [Validators.required, Validators.min(1)]],
    });
  }

  /* The pickers hold ids; the API takes the guest and the room as linked records */
  protected override applyForm(row: Reservation, value: Record<string, unknown>): Reservation {
    const { guest, room, ...fields } = value;
    return {
      ...row,
      ...fields,
      guest: guest ? { guestID: guest as number } : null,
      room: room ? { id: room as number } : null,
    } as Reservation;
  }

  /* Guest and room columns sort by what they show */
  protected override sortValue(row: Reservation, column: string): string | number {
    if (column === 'guest') {
      return this.comparable(row.guest ? `${row.guest.lastName} ${row.guest.firstName}` : '');
    }
    if (column === 'room') {
      return this.comparable(row.room?.roomNumber);
    }
    return super.sortValue(row, column);
  }

  runDeskStep(reservation: Reservation, step: DeskStep): void {
    this.reservationService.runDeskAction(reservation.reservationId!, step.action).subscribe({
      next: (updated) => {
        this.showSuccess(`Reservation #${updated.reservationId} is now ${updated.status}`);
        this.cdr.markForCheck();
      },
      /* The front desk refuses with a reason, e.g. "Room 101 is not available (current status: DIRTY)" */
      error: (error: HttpErrorResponse) => {
        this.showError(this.refusalReason(error, 'The status could not be changed.'));
        this.cdr.markForCheck();
      },
    });
  }

  /* Names the record in the delete question */
  protected override describe(item: Reservation): string {
    return `reservation #${item.reservationId} (room ${item.room?.roomNumber ?? '—'}, ${item.guest?.lastName ?? 'no guest'})`;
  }
}
