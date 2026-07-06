/**
 * Prisma Module
 *
 * WHY: Exposes the PrismaService as a global provider so any repository can
 * inject it. Kept separate from the TypeORM DatabaseModule so a project can
 * run on Prisma only, TypeORM only, or both side by side.
 */
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
