import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { MessageService } from 'primeng/api';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const messageService = inject(MessageService);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      let detail = 'Ocorreu um erro inesperado.';

      if (error.error && typeof error.error === 'object' && 'error' in error.error) {
        const apiErr = error.error as { error: { message: string } };
        detail = apiErr.error?.message ?? detail;
      } else if (error.message) {
        detail = error.message;
      }

      messageService.add({
        severity: 'error',
        summary: 'Erro',
        detail,
        life: 5000,
      });

      return throwError(() => error);
    }),
  );
};
