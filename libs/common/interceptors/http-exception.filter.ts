// src/common/filters/http-exception.filter.ts

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';

// কাস্টম ত্রুটির কাঠামো
export interface ErrorResponse {
  success: boolean;
  error: {
    statusCode: number;
    message: string | string[];
    errorType: string;
    path: string;
  };
  timestamp: string;
}

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    // ব্যতিক্রমের স্ট্যাটাস কোড বের করা
    const status = exception.getStatus();

    // নেস্টজেএস-এর ডিফল্ট ত্রুটির রেসপন্স বডি
    const exceptionResponse = exception.getResponse();

    // রেসপন্স বডি যদি কোনো স্ট্রিং না হয়ে অবজেক্ট হয় (যেমনঃ ভ্যালিডেশন এরর)
    const message =
      typeof exceptionResponse === 'object'
        ? (exceptionResponse as any).message // যদি ValidationPipe থেকে আসে
        : exceptionResponse || exception.message; // অন্যথায় সরাসরি message

    // কাস্টম এরর রেসপন্স অবজেক্ট তৈরি করা
    const errorResponse: ErrorResponse = {
      success: false,
      error: {
        statusCode: status,
        message: message,
        errorType: exception.constructor.name, // HttpException, UnauthorizedException ইত্যাদি
        path: request.url,
      },
      timestamp: new Date().toISOString(),
    };

    // ক্লায়েন্টের কাছে নতুন কাঠামোতে রেসপন্স পাঠানো
    response.status(status).json(errorResponse);
  }
}
