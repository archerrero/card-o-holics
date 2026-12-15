import {
  Body,
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  CurrentUser,
  Public,
  SignInService,
} from '@nestjs/authentication';
import type { AccountUser } from '../application/accounts.repository.js';
import { CredentialsService } from '../application/credentials.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentials: CredentialsService,
    private readonly signInService: SignInService,
  ) {}

  @Public()
  @Post('sign-up')
  async signUp(@Body() body: unknown): Promise<{ ok: true }> {
    const account = await this.credentials.register(body);
    await this.signInService.signIn(account.id, { method: 'password' });

    return { ok: true };
  }

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  async signIn(@Body() body: unknown): Promise<{ ok: true }> {
    const account = await this.credentials.verify(body);

    if (!account) {
      throw new UnauthorizedException('Invalid email or password');
    }

    await this.signInService.signIn(account.id, { method: 'password' });

    return { ok: true };
  }

  @Public()
  @Post('sign-out')
  @HttpCode(204)
  async signOut(): Promise<void> {
    await this.signInService.signOut();
  }

  @Post('password')
  @HttpCode(204)
  async changePassword(
    @CurrentUser() user: AccountUser,
    @Body() body: unknown,
  ): Promise<void> {
    await this.credentials.changePassword(user.id, body);
    await this.signInService.rotateSession();
  }
}
