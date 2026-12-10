import { ChangeDetectionStrategy, Component, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DecimalPipe, CurrencyPipe } from '@angular/common';
import {
  MatCard,
  MatCardAvatar,
  MatCardHeader,
  MatCardSubtitle,
  MatCardTitle,
} from '@angular/material/card';
import { MatIcon } from '@angular/material/icon';
import { MatProgressSpinner } from '@angular/material/progress-spinner';
import { DashboardService } from '../../../core/services/dashboard.service';
import { DashboardStats } from '../../../core/models/dashboard-stats.model';

@Component({
    selector: 'app-admin-page',
    templateUrl: './admin-page.component.html',
    styleUrl: './admin-page.component.css',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        RouterLink,
        RouterLinkActive,
        MatCard,
        MatCardHeader,
        MatCardTitle,
        MatCardSubtitle,
        MatCardAvatar,
        MatIcon,
        MatProgressSpinner,
        RouterOutlet,
        DecimalPipe,
        CurrencyPipe,
    ]
})
export class AdminPageComponent implements OnInit {
  readonly stats = signal<DashboardStats | null>(null);
  readonly isLoadingStats = signal(true);
  /* The figures are the panel's start page; they used to stay above every table opened from it and
     kept the numbers of the moment the panel was first opened */
  readonly showOverview = signal(true);

  constructor(private dashboardService: DashboardService) {}

  ngOnInit(): void {
    this.loadStats();
  }

  /* Back on the start page after a table was open: show today's figures, not the old ones */
  returnToOverview(): void {
    this.showOverview.set(true);
    this.loadStats();
  }

  loadStats(): void {
    this.isLoadingStats.set(true);
    this.dashboardService.getStats().subscribe({
      next: (stats) => {
        this.stats.set(stats);
        this.isLoadingStats.set(false);
      },
      error: () => {
        this.isLoadingStats.set(false);
      },
    });
  }
}
