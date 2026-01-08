import { NestFactory } from '@nestjs/core';
import { GatewayServiceModule } from './gateway-service.module';
import { Logger } from '@nestjs/common';
import { OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { merge } from 'openapi-merge';

async function bootstrap() {
  const PORT = Number(process.env.GATWAY_PORT) || 8000;
  const logger = new Logger('Gateway');

  const app = await NestFactory.create(GatewayServiceModule);
  app.setGlobalPrefix('api');

  /**
   * List of microservices exposing swagger-json
   */
  const services = [
    {
      name: 'Auth Service',
      path: '/api',
      url: `${process.env.BASE_URL}${process.env.AUTH_PORT}/swagger-json`,
    },
    // add more services here
  ];

  /**
   * Fetch and merge swagger docs
   */
  const inputs = [] as any[];

  for (const service of services) {
    try {
      const res = await fetch(service.url);
      const spec = await res.json();
      inputs.push({
        oas: spec,
        pathModification: {
          prepend: service.path,
        },
      });
      logger.log(`Loaded swagger from ${service.name}`);
    } catch (err: any) {
      logger.error(`Failed to load swagger from ${service.name}`, err.message);
    }
  }

  if (!inputs.length) return null;

  const result = merge(inputs);

  if ('message' in result) {
    logger.error('Swagger merge failed', result.message);
    return null;
  }

  // Optional: override API info
  result.output.info = {
    title: 'E-commerce API Gateway - Unified Documentation',
    version: '1.0.0',
    description: 'Central entry point for all microservices',
  };

  if (result.output) {
    SwaggerModule.setup(
      'api/docs',
      app,
      result.output as unknown as OpenAPIObject,
    );
    logger.log(
      `Swagger UI available at ${process.env.BASE_URL + process.env.GATWAY_PORT}/api/docs`,
    );
  } else {
    logger.warn('Swagger UI not initialized');
  }

  await app.listen(PORT);
  logger.log(`Gateway running on port ${PORT}`);
}

bootstrap();
