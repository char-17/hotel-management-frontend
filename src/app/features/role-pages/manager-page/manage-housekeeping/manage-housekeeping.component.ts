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
import { HousekeepingService } from '../../../../core/services/housekeeping.service';
import { Housekeeping, HOUSEKEEPING_STATUSES } from '../../../../core/models/housekeeping.model';
import { CrudStateService } from '../../../../core/services/crud-state.service';
/* The room and employee pickers list these */
import { RoomService } from '../../../../core/services/room.service';
import { EmployeeService } from '../../../../core/services/employee.service';
/* Base class provides all shared CRUD logic */
import { BaseCrudComponent } from '../../../../shared/components/base-crud/base-crud.component';

@Component({
  selector: 'app-manage-housekeeping',
  templateUrl: './manage-housekeeping.component.html',
  styleUrl: './manage-housekeeping.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, MatIcon, MatCard, MatTable, MatSort, MatSortHeader,
    MatColumnDef, MatHeaderCell, MatHeaderCellDef, MatCell, MatCellDef,
    MatIconButton, MatTooltip, MatHeaderRow, MatHeaderRowDef,
    MatRow, MatRowDef, MatPaginator, MatProgressSpinner, MatFabButton,
  ]
})
export class ManageHousekeepingComponent extends BaseCrudComponent<Housekeeping> implements OnInit {
  /* Room and employee are shown and chosen here; the screen could not say which room to clean */
  displayedColumns = [
    'housekeepingId', 'taskDate', 'taskDescription', 'room', 'employee', 'status', 'actions',
  ];

  readonly entityName = 'housekeeping task';
  /* Signal-based state service — holds reactive cache for housekeeping tasks */
  readonly service: CrudStateService<Housekeeping>;
  /* A list instead of typing: a misspelt status was refused */
  readonly statuses = HOUSEKEEPING_STATUSES;

  private readonly roomService = inject(RoomService);
  private readonly employeeService = inject(EmployeeService);
  readonly rooms = this.roomService.items;
  readonly employees = this.employeeService.items;

  constructor(housekeepingService: HousekeepingService) {
    super();
    this.service = housekeepingService;
  }

  override ngOnInit(): void {
    super.ngOnInit();
    this.roomService.refresh();
    this.employeeService.refresh();
  }

  createBlankItem(): Housekeeping {
    return { taskDate: '', taskDescription: '', status: 'PENDING', room: null, employee: null };
  }

  getItemId(item: Housekeeping): number | undefined {
    return item.housekeepingId;
  }

  /* Build reactive form for inline housekeeping task editing */
  buildEditForm(item: Housekeeping): FormGroup {
    return this.fb.group({
      taskDate: [item.taskDate, Validators.required],
      taskDescription: [item.taskDescription, Validators.required],
      room: [item.room?.id ?? null],
      employee: [item.employee?.employeeId ?? null],
      status: [item.status, Validators.required],
    });
  }

  /* The pickers hold ids; the API takes the room and the employee as linked records */
  protected override applyForm(row: Housekeeping, value: Record<string, unknown>): Housekeeping {
    const { room, employee, ...fields } = value;
    return {
      ...row,
      ...fields,
      room: room ? { id: room as number } : null,
      employee: employee ? { employeeId: employee as number } : null,
    } as Housekeeping;
  }

  /* Room and employee columns sort by what they show */
  protected override sortValue(row: Housekeeping, column: string): string | number {
    if (column === 'room') {
      return this.comparable(row.room?.roomNumber);
    }
    if (column === 'employee') {
      return this.comparable(row.employee ? `${row.employee.lastName} ${row.employee.firstName}` : '');
    }
    return super.sortValue(row, column);
  }

  /* Names the record in the delete question */
  protected override describe(item: Housekeeping): string {
    return `task "${item.taskDescription}"${item.room ? ' in room ' + item.room.roomNumber : ''}`;
  }
}
