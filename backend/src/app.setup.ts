import { INestApplication, ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

/** Applies proxy trust, Helmet headers, open CORS, global prefix, and DTO validation. */
export function configureApp(app: INestApplication): void {
  // Trust the first reverse-proxy hop (Render/Vercel/Nginx) so req.ip reflects the real client IP.
  const httpInstance = app.getHttpAdapter().getInstance() as {
    set?: (setting: string, value: unknown) => void;
  };
  httpInstance.set?.('trust proxy', 1);

  app.use(helmet());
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
