import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module.js';
import { JwtAuthGuard } from './auth/jwt-auth.guard.js';
import { RolesGuard } from './auth/roles.guard.js';
import { ClockModule } from './clock/clock.module.js';
import { RandomModule } from './random/random.module.js';
import { GamesModule } from './games/games.module.js';
import { QuizModule } from './quiz/quiz.module.js';
import { RatingsModule } from './ratings/ratings.module.js';
import { ReviewsModule } from './reviews/reviews.module.js';
import { validateEnv } from './config/env.validation.js';
import { HealthController } from './health/health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 100;

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot([{ ttl: RATE_LIMIT_WINDOW_MS, limit: RATE_LIMIT_MAX_REQUESTS }]),
    PrismaModule,
    ClockModule,
    RandomModule,
    AuthModule,
    GamesModule,
    QuizModule,
    RatingsModule,
    ReviewsModule,
  ],
  controllers: [HealthController],
  // Los guards globales corren en este orden: límite de requests, sesión y rol.
  providers: [
    ThrottlerGuard,
    { provide: APP_GUARD, useExisting: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    { provide: APP_GUARD, useExisting: RolesGuard },
  ],
})
export class AppModule {}
