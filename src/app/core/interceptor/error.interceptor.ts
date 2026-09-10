import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/* Global HTTP error handler — catches 401 responses and redirects to login.
   Uses AuthService.logout() to clear signals + localStorage in one call. */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  return next(req).pipe(
    catchError((error) => {
      if (error.status === 401) {
        /* Token expired or invalid — clear auth state via service and force re-login */
        authService.logout();
        router.navigate(['/login']);
      }
      return throwError(() => error);
    })
  );
};
