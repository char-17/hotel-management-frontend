import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  MatCard,
  MatCardAvatar,
  MatCardHeader,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { MatTooltip } from '@angular/material/tooltip';
/* MatIcon standalone component suffices — no need for the full module */
import { MatIcon } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';

/* Manager dashboard landing page — links to all management sub-pages */
@Component({
    selector: 'app-manager-page',
    templateUrl: './manager-page.component.html',
    styleUrl: './manager-page.component.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterLink,
        RouterLinkActive,
        RouterOutlet,
        MatCard,
        MatCardHeader,
        MatIcon,
        MatCardTitle,
        MatCardSubtitle,
        MatCardAvatar,
        MatTooltip,
    ]
})
export class ManagerPageComponent {
  private readonly authService = inject(AuthService);

  /* The card overview is the panel's start page; it used to stay above every table opened from it */
  readonly showOverview = signal(true);
  /* Staff accounts are managed by administrators only (the API refuses managers), so a manager no
     longer gets a Staff section that opens on an empty table */
  readonly canManageStaff = computed(() => this.authService.userRole() === 'admin');
}
