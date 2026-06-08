import { Controller, Post, Get, Body, Param, Query, UseGuards, Version, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PaymentService } from '../services/payment.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../../shared/decorators/current-user.decorator';
import { PaymentProvider } from '../../../shared/enums';

@ApiTags('payments')
@Controller('payments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post()
  @Version('1')
  @ApiOperation({ summary: 'Create a payment' })
  async createPayment(
    @CurrentUser('sub') userId: string,
    @Body() body: {
      provider: PaymentProvider;
      amount: number;
      currency: string;
      idempotencyKey: string;
      description?: string;
    },
  ) {
    return this.paymentService.createPayment({ userId, ...body });
  }
}
