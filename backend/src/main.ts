
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';

import helmet from 'helmet';
import cookieParser from 'cookie-parser';

import { AppModule } from './app.module.js';

function getAllowedOrigins(
  configService: ConfigService,
  isProduction: boolean,
): Set<string> {
  const configuredOrigins = configService.get<string>(
    'FRONTEND_ORIGINS',
  );

  if (!configuredOrigins?.trim()) {
    if (isProduction) {
      throw new Error(
        'FRONTEND_ORIGINS must be configured in production',
      );
    }

    return new Set(['http://localhost:3001']);
  }

  const origins = configuredOrigins
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (origins.length === 0) {
    throw new Error('No valid frontend origins configured');
  }

  const allowedOrigins = new Set<string>();

  for (const origin of origins) {
    let url: URL;

    try {
      url = new URL(origin);
    } catch {
      throw new Error(`Invalid frontend origin: ${origin}`);
    }

    const isLocalhost =
      url.hostname === 'localhost' ||
      url.hostname === '127.0.0.1';

    if (
      url.username ||
      url.password ||
      url.pathname !== '/' ||
      url.search ||
      url.hash ||
      (url.protocol !== 'https:' &&
        !( !isProduction && isLocalhost && url.protocol === 'http:'))
    ) {
      throw new Error(`Unsafe frontend origin: ${origin}`);
    }

    allowedOrigins.add(url.origin);
  }

  return allowedOrigins;
}

function getPort(configService: ConfigService): number {
  const rawPort = configService.get<string>('PORT') ?? '3000';
  const port = Number(rawPort);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }

  return port;
}

function configureTrustProxy(
  app: NestExpressApplication,
  configService: ConfigService,
): void {
  const rawHops = configService.get<string>('TRUST_PROXY_HOPS');

  if (!rawHops) {
    app.set('trust proxy', false);
    return;
  }

  const hops = Number(rawHops);

  if (!Number.isInteger(hops) || hops < 1 || hops > 10) {
    throw new Error(
      'TRUST_PROXY_HOPS must be an integer between 1 and 10',
    );
  }

  app.set('trust proxy', hops);
}

async function bootstrap(): Promise<void> {
  const logger = new Logger('Bootstrap');

  const app = await NestFactory.create<NestExpressApplication>(
    AppModule,
    {
      logger:
        process.env.NODE_ENV === 'production'
          ? ['error', 'warn', 'log']
          : ['error', 'warn', 'log', 'debug', 'verbose'],
    },
  );

  const configService = app.get(ConfigService);
  const isProduction =
    configService.get<string>('NODE_ENV') === 'production';

  const frontendOrigins = getAllowedOrigins(
    configService,
    isProduction,
  );

  const port = getPort(configService);

  configureTrustProxy(app, configService);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: {
        policy: 'cross-origin',
      },
    }),
  );

  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
      disableErrorMessages: false,
    }),
  );

  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || frontendOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error('Origin not allowed by CORS'), false);
    },
    credentials: true,
    methods: [
      'GET',
      'HEAD',
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
      'OPTIONS',
    ],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-organization-id',
    ],
    maxAge: 86400,
  });

  app.enableShutdownHooks();

  const host =
    configService.get<string>('HOST') ??
    (isProduction ? '0.0.0.0' : 'localhost');

  await app.listen(port, host);

  logger.log(`API listening on ${host}:${port}`);
  logger.log(`Environment: ${isProduction ? 'production' : 'development'}`);
  logger.log(
    `Allowed frontend origins: ${[...frontendOrigins].join(', ')}`,
  );
}

const bootstrapLogger = new Logger('Bootstrap');

bootstrap().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : 'Unknown startup error';

  const stack =
    error instanceof Error ? error.stack : undefined;

  bootstrapLogger.error(
    `Application startup failed: ${message}`,
    stack,
  );

  process.exit(1);
});
