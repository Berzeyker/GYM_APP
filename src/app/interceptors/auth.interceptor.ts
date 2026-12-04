import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { AuthApiService } from '../services/auth-api.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthApiService);
  const router = inject(Router);

  return from(auth.getCurrentUser()).pipe(
    switchMap((user) => {
      const token = user?.token;
      const authReq = token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req;
      return next(authReq).pipe(
        catchError((error: unknown) => {
          if (error instanceof HttpErrorResponse && error.status === 401) {
            const isAuthRequest = req.url.includes('/auth/login') || req.url.includes('/auth/register') || req.url.includes('/auth/switch-user');
            if (!isAuthRequest) {
              void auth.logout().finally(() => {
                if (!router.url.startsWith('/login')) {
                  void router.navigateByUrl('/login');
                }
              });
            }
          }
          return throwError(() => error);
        }),
      );
    }),
  );
};