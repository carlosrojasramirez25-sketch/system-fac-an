import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from './auth.service';
import { PermissionService } from './permission.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated()) return true;
  return router.createUrlTree(['/auth/login']);
};

export const companyGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) return router.createUrlTree(['/auth/login']);
  if (auth.needsOnboarding()) return router.createUrlTree(['/auth/register'], { queryParams: { onboarding: '1' } });
  if (!auth.user()?.tenantId) {
    auth.logout();
    return false;
  }
  return true;
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) return true;
  if (auth.needsOnboarding()) return router.createUrlTree(['/auth/register'], { queryParams: { onboarding: '1' } });
  return router.createUrlTree(['/dashboard']);
};

export const onboardingGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!auth.isAuthenticated()) return true;
  if (auth.needsOnboarding()) return true;
  return router.createUrlTree(['/dashboard']);
};

export const permissionGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const perms = inject(PermissionService);
  if (!auth.isAuthenticated()) return router.createUrlTree(['/auth/login']);
  if (auth.needsOnboarding()) return router.createUrlTree(['/auth/register'], { queryParams: { onboarding: '1' } });
  const required = (route.data?.['permissions'] as string[] | undefined) ?? [];
  if (required.length > 0) {
    return perms.hasAny(required) ? true : router.createUrlTree(['/dashboard'], { queryParams: { denied: '1' } });
  }
  return perms.canAccessRoute$(state.url).pipe(
    map((ok) => ok ? true : router.createUrlTree(['/dashboard'], { queryParams: { denied: '1' } })),
  );
};
