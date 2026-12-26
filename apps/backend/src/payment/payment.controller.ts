import { Controller, Get, Post, Patch, Body, Param, UseGuards, Req, HttpCode, HttpStatus, Logger, ParseIntPipe } from '@nestjs/common';
import { PaymentService } from './payment.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('payment')
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(private readonly paymentService: PaymentService) {}

  @Get('coin-packages')
  async getCoinPackages() {
    return this.paymentService.getCoinPackages();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Patch('admin/coin-packages/:id')
  async updateCoinPackage(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { price?: number; coins_amount?: number; name?: string },
  ) {
    return this.paymentService.updateCoinPackage(id, body);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin', 'superadmin')
  @Get('admin/transactions')
  async getAdminTransactions() {
    return this.paymentService.getAdminTransactions();
  }

  @UseGuards(JwtAuthGuard)
  @Post('checkout-coins')
  async checkoutCoins(@Req() req: any, @Body('packageId') packageId: number) {
    const userId = req.user.sub || req.user.id;
    return this.paymentService.createCoinTransaction(userId, packageId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('verify-coin-payment')
  async verifyCoinPayment(@Req() req: any, @Body('orderId') orderId: string) {
    const userId = req.user.sub || req.user.id;
    return this.paymentService.verifyCoinPayment(userId, orderId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('checkout')
  async checkout(@Req() req: any, @Body('planId') planId: number) {
    const userId = req.user.sub || req.user.id;
    return this.paymentService.createTransaction(userId, planId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('creator-checkout')
  async creatorCheckout(@Req() req: any) {
    const userId = req.user.sub || req.user.id;
    return this.paymentService.createCreatorRegistrationTransaction(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('creator-extra-slot')
  async creatorExtraSlot(
    @Req() req: any,
    @Body() body: { packages?: number; slots?: number },
  ) {
    const userId = req.user.sub || req.user.id;
    return this.paymentService.createExtraSlotTransaction(
      userId,
      body?.packages ?? body?.slots ?? 1,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post('verify-creator-payment')
  async verifyCreatorPayment(@Req() req: any, @Body('orderId') orderId: string) {
    const userId = req.user.sub || req.user.id;
    return this.paymentService.verifyCreatorPayment(userId, orderId);
  }

  @Post('webhook')
  @HttpCode(HttpStatus.OK)
  async handleWebhook(@Body() payload: any) {
    this.logger.log('Received Midtrans webhook');
    this.paymentService.handleWebhook(payload);
    return { status: 'OK' };
  }
}

