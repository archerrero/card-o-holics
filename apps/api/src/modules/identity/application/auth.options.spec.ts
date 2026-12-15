import { ConfigService } from '@nestjs/config';
import { browserOrigin, createAuthOptions, webOrigin } from './auth.options.js';

describe('createAuthOptions', () => {
  it('keeps Google off until both credentials are set', () => {
    const options = createAuthOptions(
      new ConfigService({ APP_URL: 'http://localhost:5173' }),
    );

    expect(options.oidc).toBeUndefined();
    expect(options.session?.trustedOrigins).toEqual(['http://localhost:5173']);
    expect(options.session?.cookie).toEqual({ secure: false });
  });

  it('keeps the session cookie Secure on https', () => {
    const options = createAuthOptions(
      new ConfigService({ APP_URL: 'https://cards.example' }),
    );

    expect(options.session?.cookie).toBeUndefined();
  });

  it('points the Google callback at the web origin', async () => {
    const options = createAuthOptions(
      new ConfigService({
        APP_URL: 'http://localhost:5173/',
        GOOGLE_CLIENT_ID: 'client-id',
        GOOGLE_CLIENT_SECRET: 'client-secret',
      }),
    );

    expect(webOrigin(new ConfigService({ APP_URL: 'http://localhost:5173/' }))).toBe(
      'http://localhost:5173',
    );
    expect(options.oidc?.cookie).toEqual({ secure: false });
    expect(options.oidc?.providers).toHaveProperty('google');

    const callbackUrl = options.oidc?.callbackUrl;
    expect(typeof callbackUrl).toBe('function');
    if (typeof callbackUrl !== 'function') {
      return;
    }

    expect(await callbackUrl({ headers: { host: '192.168.1.102:5173' } })).toBe(
      'http://192.168.1.102:5173/auth/oidc/:provider/callback',
    );
    expect(await callbackUrl({ headers: { host: 'evil.example' } })).toBe(
      'http://localhost:5173/auth/oidc/:provider/callback',
    );
    expect(
      await callbackUrl({
        headers: {
          host: '192.168.1.102.sslip.io:5174',
          'x-forwarded-proto': 'https',
        },
      }),
    ).toBe('https://192.168.1.102.sslip.io:5174/auth/oidc/:provider/callback');
    expect(await callbackUrl({ headers: { host: '8.8.8.8.sslip.io' } })).toBe(
      'http://localhost:5173/auth/oidc/:provider/callback',
    );
  });

  it('ignores a LAN host when the app URL is https', () => {
    expect(
      browserOrigin(
        { headers: { host: '192.168.1.102:5173' } },
        'https://cards.example',
      ),
    ).toBe('https://cards.example');
  });
});
