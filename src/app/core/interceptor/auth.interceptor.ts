import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

/* Functional interceptor: attaches JWT Bearer token to every outgoing request.
   Reads token from AuthService signal instead of direct localStorage access. */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const token = authService.getToken();

  if (token) {
    /* Clone the request with the Authorization header so the backend JwtAuthFilter can validate it */
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  return next(req);
};
