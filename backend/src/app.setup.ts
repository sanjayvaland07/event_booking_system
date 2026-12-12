import { INestApplication, ValidationPipe } from '@nestjs/common';

/** Applies global prefix, request validation, and CORS configuration to the Nest app. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix('api');
  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
