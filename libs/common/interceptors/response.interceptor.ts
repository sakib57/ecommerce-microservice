import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// স্ট্যান্ডার্ড রেসপন্স কাঠামো
export interface Response<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, Response<T>> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<Response<T>> {
    return next.handle().pipe(
      map((data) => ({
        // সফল রিকোয়েস্টের জন্য ডিফল্ট স্ট্যাটাস 200 ধরা হয়েছে
        success: true,
        data: data,
        timestamp: new Date().toISOString(),
      })),
    );
  }
}
