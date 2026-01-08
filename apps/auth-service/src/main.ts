import { NestFactory } from '@nestjs/core';
import { AuthServiceModule } from './auth-service.module';
import { Logger } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ResponseInterceptor } from 'libs/common/interceptors/response.interceptor';
import { HttpExceptionFilter } from 'libs/common/interceptors/http-exception.filter';
import helmet from 'helmet';

async function bootstrap() {
  const PORT = process.env.AUTH_PORT ?? 8001;
  const loger = new Logger();
  const app = await NestFactory.create(AuthServiceModule);

  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new HttpExceptionFilter());

  // Helmet প্রয়োগ: এটি XSS, CSRF এবং অন্যান্য সাধারণ অ্যাটাক থেকে রক্ষা করে
  app.use(helmet());

  // CORS সেটআপ: নির্দিষ্ট ডোমেইন থেকে রিকোয়েস্ট Allow করার জন্য
  app.enableCors({
    origin: ['http://localhost:3000'],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  // 1. DTO Validation Pipe গ্লোবালি সেট করা
  // (যা আপনার DTO-তে @ApiProperty() ডেটা Swagger-এ দেখাবে)
  // app.useGlobalPipes(new ValidationPipe());

  // 2. Swagger কনফিগারেশন
  const config = new DocumentBuilder().build();

  const document = SwaggerModule.createDocument(app, config);

  // 3. Swagger UI ডিসেবল করা
  // মাইক্রোসার্ভিসে সাধারণত UI দরকার হয় না, শুধু JSON ফাইল দরকার
  // SwaggerModule.setup('api/docs', app, document);

  // 4. JSON ডকুমেন্টটিকে একটি নির্দিষ্ট পাথে উন্মুক্ত করা
  // এই পাথটিই আপনার Gateway Service Fetch করবে!
  app.getHttpAdapter().get('/swagger-json', (req, res) => {
    res.json(document);
  });

  await app.listen(PORT);
  loger.log(`Started at port: ${PORT}`, 'Auth Service');
}
bootstrap();
