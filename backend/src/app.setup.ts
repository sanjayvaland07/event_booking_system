import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

function getAllowedOrigins(): string[] {
  const raw = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

/** Applies proxy trust, Helmet headers, CORS allowlist, global prefix, and DTO validation. */
export function configureApp(app: INestApplication): void {
  // Trust the first reverse-proxy hop (Render/Vercel/Nginx) so req.ip reflects the real client IP.
  const httpInstance = app.getHttpAdapter().getInstance() as {
    set?: (setting: string, value: unknown) => void;
  };
  httpInstance.set?.('trust proxy', 1);

  app.use(helmet());
  app.setGlobalPrefix('api');
  app.enableCors({
    origin: getAllowedOrigins(),
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
}
