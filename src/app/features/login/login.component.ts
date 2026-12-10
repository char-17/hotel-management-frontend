import { Component } from '@angular/core';
import { HttpStatusCode } from '@angular/common/http';
import { MatCard, MatCardContent, MatCardTitle } from '@angular/material/card';
import { FormsModule } from '@angular/forms';
import { MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router } from '@angular/router';
import { LoginService } from './login.service';
import { LoginResponse } from './interfaces/login-response';
import { LoginRequest } from './interfaces/login-request';
import { AuthService } from '../../core/services/auth.service';
/* MatSnackBar replaces native alert() for non-blocking user feedback */
import { MatSnackBar } from '@angular/material/snack-bar';
/* Import centralized role-dashboard mapping — shared with DashboardComponent */
import { ROLE_DASHBOARD } from '../../core/constants/role-dashboard.constant';

@Component({
    selector: 'app-login',
    templateUrl: './login.component.html',
    styleUrls: ['./login.component.css'],
    imports: [
        MatCard,
        MatCardTitle,
        MatCardContent,
        FormsModule,
        MatFormField,
        MatInput,
        MatLabel,
    ]
})
export class LoginComponent {
  user = { username: '', password: '' };

  constructor(
    private loginService: LoginService,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar,
  ) {}

  /* Reusable snackbar helpers — replace native alert() with Material snackbar */
  private showSuccess(msg: string): void {
    this.snackBar.open(msg, 'Close', { duration: 3000 });
  }
  private showError(msg: string): void {
    this.snackBar.open(msg, 'Close', { duration: 5000, panelClass: ['error-snackbar'] });
  }

  login(): void {
    const request: LoginRequest = {
      username: this.user.username,
      password: this.user.password,
    };

    this.loginService.login(request).subscribe({
      next: (response: LoginResponse) => {
        if (response.loginStatus) {
          /* setAuth derives role from JWT payload — no separate role parameter needed */
          this.authService.setAuth(response.token);
          /* Show success feedback via Material snackbar instead of native alert */
          this.showSuccess('Login successful');
          /* Navigate to the dashboard that matches the user's decoded role */
          const role = this.authService.userRole();
          const dashboard = ROLE_DASHBOARD[role] || '/dashboard';
          this.router.navigate([dashboard]);
        } else {
          /* Show error feedback via Material snackbar instead of native alert */
          this.showError('Incorrect username or password!');
        }
      },
      error: (err) => {
        console.error('Error while trying to log in', err);
        /* After repeated wrong passwords the server pauses sign-in and says for how long */
        const paused = err?.status === HttpStatusCode.TooManyRequests && err.error?.message;
        this.showError(paused || 'An error occurred, please try again later');
      },
    });
  }
}
