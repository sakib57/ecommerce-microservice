// apps/gateway-service/src/gateway/gateway.controller.ts

import {
  Controller,
  All,
  Req,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { Request, Response } from 'express';
import { lastValueFrom } from 'rxjs';
import { ConfigService } from '@nestjs/config';

@Controller()
// এখানে গ্লোবাল থ্রটলিং, JWT চেক এবং এরর হ্যান্ডলিং গার্ড/ইন্টারসেপ্টর প্রয়োগ করা যেতে পারে
export class GatewayController {
  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService,
  ) {}

  // ALL ডেকোরেটরটি GET, POST, PUT, DELETE সব রিকোয়েস্ট হ্যান্ডেল করবে
  @All('/*')
  // @UseGuards(JwtAuthGuard) // এখানে JWT ভ্যালিডেশন করা যেতে পারে
  async proxyRequest(@Req() req: Request, @Res() res: Response) {
    // 1. রিকোয়েস্টের পাথ বের করা
    const path = req.path; // যেমন: /api/products/1

    // 2. সার্ভিসের ঠিকানা নির্ধারণ (Routing Logic)
    const BASE_URL = this.configService.get<string>('BASE_URL');
    let targetServiceUrl = '';
    if (path.startsWith('/api/auth')) {
      targetServiceUrl = `${BASE_URL + this.configService.get<string>('AUTH_PORT')}`; // Auth Service URL
    } else if (path.startsWith('/api/products')) {
      targetServiceUrl = 'http://localhost:3001'; // Product Service URL
    } else if (path.startsWith('/api/orders')) {
      targetServiceUrl = 'http://localhost:3002'; // Order Service URL
    } else {
      return res.status(404).json({ message: 'Route not found' });
    }

    // 3. রিকোয়েস্ট ফরোয়ার্ড করা
    const fullUrl = targetServiceUrl + path.replace('/api', ''); // রিকোয়েস্টের /api অংশটি বাদ দেওয়া
    console.log('Full Url: ', fullUrl);
    try {
      // Sanitize Headers
      const {
        host,
        connection,
        'content-length': cl,
        ...safeHeaders
      } = req.headers;
      const response = await lastValueFrom(
        this.httpService.request({
          method: req.method,
          url: fullUrl,
          headers: safeHeaders,
          data: req.body,
        }),
      );
      // 4. রেসপন্স ক্লায়েন্টের কাছে পাঠানো
      res.status(response.status).send(response.data);
    } catch (error) {
      // console.log('Error', error);
      // 5. এরর হ্যান্ডলিং (যদি টার্গেট সার্ভিস ডাউন থাকে)
      res
        .status(error.response?.status || 500)
        .send(
          error.response?.data || { message: 'Gateway error or Service Down' },
        );
    }
  }
}
