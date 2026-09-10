import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
/* Import centralized role-dashboard mapping — shared with LoginComponent */
import { ROLE_DASHBOARD } from '../../../core/constants/role-dashboard.constant';

@Component({
    selector: 'app-dashboard',
    imports: [],
    templateUrl: './dashboard.component.html',
    styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {

  constructor(
    private authService: AuthService,
    private router: Router,
  ) {}

  /* Redirect to the correct role-based dashboard on load */
  ngOnInit(): void {
    /* Read isAuthenticated signal instead of direct localStorage check */
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    /* Read userRole signal instead of getter */
    const role = this.authService.userRole();
    const dashboard = ROLE_DASHBOARD[role];

    if (dashboard) {
      this.router.navigate([dashboard]);
    }
    /* Staff/client roles stay on /dashboard — the template acts as a generic landing page */
  }
}
