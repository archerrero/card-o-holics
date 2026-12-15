import { ConfigService } from '@nestjs/config';
import {
  google,
  type AuthenticationModuleOptions,
} from '@nestjs/authentication';

type HeaderRequest = {
  headers: Record<string, string | string[] | undefined>;
};

export function isGoogleConfigured(config: ConfigService): boolean {
  const clientId = config.get<string>('GOOGLE_CLIENT_ID')?.trim() ?? '';
  const clientSecret = config.get<string>('GOOGLE_CLIENT_SECRET')?.trim() ?? '';

  return clientId.length > 0 && clientSecret.length > 0;
}

export function webOrigin(config: ConfigService): string {
  const raw = config.get<string>('APP_URL')?.trim() || 'http://localhost:5173';

  return new URL(raw).origin;
}

export function createAuthOptions(
  config: ConfigService,
): AuthenticationModuleOptions {
  const origin = webOrigin(config);
  const options: AuthenticationModuleOptions = {
    session: {
      absoluteTtl: '30d',
      idleTtl: '14d',
      trustedOrigins: [origin],
      // Browsers keep a Secure cookie on http://localhost, and drop it on a LAN address.
      ...(origin.startsWith('http://') ? { cookie: { secure: false } } : {}),
      metadata: (request) => ({
        userAgent: userAgent(request.headers['user-agent']),
      }),
    },
  };

  if (!isGoogleConfigured(config)) {
    return options;
  }

  const clientId = config.getOrThrow<string>('GOOGLE_CLIENT_ID').trim();
  const clientSecret = config.getOrThrow<string>('GOOGLE_CLIENT_SECRET').trim();

  return {
    ...options,
    oidc: {
      callbackUrl: (request) =>
        `${browserOrigin(request, origin)}/auth/oidc/:provider/callback`,
      redirectAfterLogin: '/account',
      ...(origin.startsWith('http://') ? { cookie: { secure: false } } : {}),
      providers: {
        google: google({ clientId, clientSecret }),
      },
    },
  };
}

export function browserOrigin(request: HeaderRequest, configured: string): string {
  if (!configured.startsWith('http://')) {
    return configured;
  }

  const host = header(request.headers.host);
  if (!host) {
    return configured;
  }

  const forwarded = header(request.headers['x-forwarded-proto']);
  const proto = forwarded === 'https' || forwarded === 'http' ? forwarded : 'http';

  try {
    const url = new URL(`${proto}://${host}`);
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      return configured;
    }
    if (!isDevHostname(url.hostname)) {
      return configured;
    }

    return url.origin;
  } catch {
    return configured;
  }
}

function isDevHostname(hostname: string): boolean {
  if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]') {
    return true;
  }

  const wildcard = wildcardLanHost(hostname);
  const octets = (wildcard ?? hostname).split('.');
  if (octets.length !== 4 || octets.some((octet) => !/^\d{1,3}$/.test(octet))) {
    return false;
  }

  const numbers = octets.map((octet) => Number(octet));
  if (numbers.some((octet) => octet > 255)) {
    return false;
  }

  const [first, second] = numbers;
  if (first === undefined || second === undefined) {
    return false;
  }

  return (
    first === 10 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
}

function wildcardLanHost(hostname: string): string | undefined {
  for (const suffix of ['.sslip.io', '.nip.io']) {
    if (hostname.endsWith(suffix)) {
      return hostname.slice(0, -suffix.length);
    }
  }

  return undefined;
}

function header(value: string | string[] | undefined): string | undefined {
  const first = Array.isArray(value) ? value[0] : value;
  const trimmed = first?.trim();

  return trimmed ? trimmed : undefined;
}

function userAgent(value: string | string[] | undefined): string {
  const agent = Array.isArray(value) ? value[0] : value;

  return (agent ?? 'unknown').slice(0, 300);
}
