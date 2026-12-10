import { ChangeDetectionStrategy, Component } from '@angular/core';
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
import { StaffService } from '../../../../core/services/staff.service';
import { Staff } from '../../../../core/models/staff.model';
import { CrudStateService } from '../../../../core/services/crud-state.service';
/* Base class provides all shared CRUD logic */
import { BaseCrudComponent } from '../../../../shared/components/base-crud/base-crud.component';

@Component({
  selector: 'app-manage-staff',
  templateUrl: './manage-staff.component.html',
  styleUrl: './manage-staff.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    ReactiveFormsModule, MatIcon, MatCard, MatTable, MatSort, MatSortHeader,
    MatColumnDef, MatHeaderCell, MatHeaderCellDef, MatCell, MatCellDef,
    MatIconButton, MatTooltip, MatHeaderRow, MatHeaderRowDef,
    MatRow, MatRowDef, MatPaginator, MatProgressSpinner, MatFabButton,
  ]
})
export class ManageStaffComponent extends BaseCrudComponent<Staff> {
  displayedColumns = [
    'id', 'firstName', 'lastName', 'username', 'email', 'actions',
  ];

  readonly entityName = 'staff member';
  /* Signal-based state service — holds reactive cache for staff */
  readonly service: CrudStateService<Staff>;

  constructor(staffService: StaffService) {
    super();
    this.service = staffService;
  }

  createBlankItem(): Staff {
    return { firstName: '', lastName: '', username: '', email: '' } as Staff;
  }

  getItemId(item: Staff): number | undefined {
    return item.id;
  }

  /* Build reactive form for inline staff editing */
  buildEditForm(item: Staff): FormGroup {
    /* Typed as a plain FormGroup so that the password control can be added below */
    const form: FormGroup = this.fb.group({
      firstName: [item.firstName, Validators.required],
      lastName: [item.lastName, Validators.required],
      username: [item.username, Validators.required],
      email: [item.email, [Validators.required, Validators.email]],
    });
    /* A new account needs a password (the server's rule); an existing one is edited without it */
    if (item.id === undefined) {
      form.addControl('password', this.fb.control('', [Validators.required, Validators.minLength(6)]));
    }
    return form;
  }

  /* Names the record in the delete question */
  protected override describe(item: Staff): string {
    return `staff member ${item.username}`;
  }
}
