import { ChangeDetectionStrategy, Component } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
/* MatSortHeader: every column header sorts the table */
import { MatSort, MatSortHeader } from '@angular/material/sort';
import {
  MatCell, MatCellDef, MatColumnDef, MatHeaderCell, MatHeaderCellDef,
  MatHeaderRow, MatHeaderRowDef, MatRow, MatRowDef, MatTable,
} from '@angular/material/table';
/* Centralized core imports */
import { UserService } from '../../../../../core/services/user.service';
import { DEFAULT_NEW_USER_ROLE, GENDERS, User, USER_ROLES } from '../../../../../core/models/user.model';
import { CrudStateService } from '../../../../../core/services/crud-state.service';
import { MatCard } from '@angular/material/card';
import { FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
/* DatePipe for display; the date input already gives the yyyy-MM-dd the API expects */
import { DatePipe } from '@angular/common';
import { MatIcon } from '@angular/material/icon';
import { MatFabButton, MatIconButton } from '@angular/material/button';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { MatTooltip } from '@angular/material/tooltip';
/* Base class provides all shared CRUD logic */
import { BaseCrudComponent } from '../../../../../shared/components/base-crud/base-crud.component';

@Component({
    selector: 'app-manage-users',
    templateUrl: './manage-users.component.html',
    styleUrls: ['./manage-users.component.css'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        MatCard, MatTable, MatSort, MatSortHeader,
        MatColumnDef, MatHeaderCell, MatHeaderCellDef, MatCellDef,
        ReactiveFormsModule, MatIcon, MatCell, MatIconButton,
        MatPaginator, MatProgressSpinner, MatHeaderRow, MatRow,
        MatRowDef, MatHeaderRowDef, DatePipe, MatTooltip, MatFabButton,
    ]
})
export class ManageUsersComponent extends BaseCrudComponent<User> {
  /* Password column removed — passwords must never be displayed in the UI */
  displayedColumns = [
    'id', 'username', 'firstName', 'lastName', 'email',
    'gender', 'dateOfBirth', 'role', 'actions',
  ];

  readonly entityName = 'user';
  /* Signal-based state service — holds reactive cache for users */
  readonly service: CrudStateService<User>;
  /* Lists instead of typing: the role was a bare number and 7 was accepted */
  readonly roles = USER_ROLES;
  readonly genders = GENDERS;
  /* Partial: old rows may hold a number with no name, shown as "Unknown" */
  readonly roleNames: Partial<Record<number, string>> = Object.fromEntries(USER_ROLES.map((role) => [role.value, role.name]));

  constructor(userService: UserService) {
    super();
    this.service = userService;
  }

  /* A new account starts as staff; it started with a role that does not exist (5) */
  createBlankItem(): User {
    return {
      username: '', password: '', firstName: '', lastName: '',
      email: '', gender: null, dateOfBirth: null, role: DEFAULT_NEW_USER_ROLE,
    };
  }

  getItemId(item: User): number | undefined {
    return item.id;
  }

  /* Build reactive form for inline user editing. Gender and birth date are optional: the built-in
     accounts have neither and could not be saved. A new account needs a password, which the row
     had no field for, so no account could be created here */
  buildEditForm(item: User): FormGroup {
    const form: FormGroup = this.fb.group({
      username: [item.username, [Validators.required, Validators.minLength(3)]],
      firstName: [item.firstName, Validators.required],
      lastName: [item.lastName, Validators.required],
      email: [item.email, [Validators.required, Validators.email]],
      gender: [item.gender ?? null],
      dateOfBirth: [item.dateOfBirth ?? null],
      role: [item.role, Validators.required],
    });
    if (item.id === undefined) {
      form.addControl('password', this.fb.control('', [Validators.required, Validators.minLength(6)]));
    }
    return form;
  }

  /* Empty optional fields go out as "not given" rather than as empty text */
  protected override applyForm(row: User, value: Record<string, unknown>): User {
    return {
      ...row,
      ...value,
      gender: value['gender'] || null,
      dateOfBirth: value['dateOfBirth'] || null,
    } as User;
  }

  protected override sortValue(row: User, column: string): string | number {
    return column === 'role' ? this.comparable(this.roleNames[row.role] ?? row.role) : super.sortValue(row, column);
  }

  /* Names the record in the delete question */
  protected override describe(item: User): string {
    return `user ${item.username}`;
  }
}
