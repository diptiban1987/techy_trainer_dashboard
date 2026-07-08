import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: any;
}

@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, ApiResponse<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<ApiResponse<T>> {
    const response = context.switchToHttp().getResponse();

    return next.handle().pipe(
      map((data) => {
        if (data && data.data && data.meta) {
          return {
            success: true,
            data: data.data,
            meta: data.meta,
          };
        }

        if (data && data.data && data.pagination) {
          return {
            success: true,
            data: data.data,
            meta: data.pagination,
          };
        }

        return {
          success: true,
          data,
        };
      }),
    );
  }
}
