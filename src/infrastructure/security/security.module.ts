/**
 * Security Module
 *
 * WHY: Bundles cross-cutting security primitives (field encryption, audit
 * trail) into one global module so any domain module can inject them.
 *
 * Registers AuditInterceptor as an APP_INTERCEPTOR so every `@Audit()`-tagged
 * route is captured with zero per-controller wiring.
 */
import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { EncryptionService } from './encryption.service';
import { AuditInterceptor } from './audit.interceptor';

@Global()
@Module({
  providers: [
    EncryptionService,
    { provide: APP_INTERCEPTOR, useClass: AuditInterceptor },
  ],
  exports: [EncryptionService],
})
export class SecurityModule {}
