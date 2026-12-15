import { Controller, Get, Logger, Param, Query, Redirect } from '@nestjs/common';
import { HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OidcService, Public } from '@nestjs/authentication';
import { isGoogleConfigured } from '../application/auth.options.js';

const GOOGLE_RETURN = '/account/google';

@Public()
@Controller('auth/oidc')
export class OidcController {
  private readonly logger = new Logger(OidcController.name);

  constructor(
    private readonly oidcService: OidcService,
    private readonly config: ConfigService,
  ) {}

  @Get(':provider/login')
  @Redirect()
  async login(
    @Param('provider') provider: string,
    @Query('redirectTo') redirectTo?: string,
    @Query('link') link?: string,
  ) {
    if (!isGoogleConfigured(this.config)) {
      return googleError('Google sign-in is not set up on this server');
    }

    return this.oidcService.start(provider, {
      redirectTo,
      link: link === 'true',
    });
  }

  @Get(':provider/callback')
  @Redirect()
  async callback(
    @Param('provider') provider: string,
    @Query() query: Record<string, unknown>,
  ) {
    if (!isGoogleConfigured(this.config)) {
      return googleError('Google sign-in is not set up on this server');
    }

    try {
      return await this.oidcService.finish(provider, query);
    } catch (error: unknown) {
      const message = httpMessage(error);

      if (message) {
        this.logger.warn(message);
      } else if (error instanceof Error) {
        this.logger.error(error.message);
      }

      return googleError(message ?? 'Google sign-in failed');
    }
  }
}

function googleError(message: string): { url: string; statusCode: number } {
  const text = message.replace(/[\r\n]+/g, ' ').slice(0, 180);

  return {
    url: `${GOOGLE_RETURN}?error=${encodeURIComponent(text)}`,
    statusCode: 302,
  };
}

function httpMessage(error: unknown): string | undefined {
  if (!(error instanceof HttpException)) {
    return undefined;
  }

  const response = error.getResponse();

  if (typeof response === 'string') {
    return response;
  }

  if (typeof response === 'object' && response && 'message' in response) {
    const message = response.message;

    if (typeof message === 'string') {
      return message;
    }

    if (Array.isArray(message) && typeof message[0] === 'string') {
      return message[0];
    }
  }

  return undefined;
}
