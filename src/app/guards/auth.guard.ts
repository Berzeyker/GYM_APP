import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthApiService } from '../services/auth-api.service';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthApiService);
  const router = inject(Router);
  const isAuthenticated = await auth.isAuthenticated();
  if (isAuthenticated) return true;
  return router.createUrlTree(['/login']);
};

export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthApiService);
  const router = inject(Router);
  const isAuthenticated = await auth.isAuthenticated();
  if (!isAuthenticated) return true;
  return router.createUrlTree(['/tabs/home']);
};