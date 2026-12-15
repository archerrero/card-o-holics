import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isSpaRequest, webDistFrom } from './web-app.js';

describe('isSpaRequest', () => {
  it('serves the app shell for client routes', () => {
    expect(isSpaRequest('GET', '/')).toBe(true);
    expect(isSpaRequest('HEAD', '/lobby')).toBe(true);
    expect(isSpaRequest('GET', '/game/ABCD')).toBe(true);
    expect(isSpaRequest('get', '/account/google')).toBe(true);
  });

  it('leaves the API and real files to their own handlers', () => {
    expect(isSpaRequest('POST', '/')).toBe(false);
    expect(isSpaRequest('GET', '/graphql')).toBe(false);
    expect(isSpaRequest('POST', '/graphql')).toBe(false);
    expect(isSpaRequest('GET', '/auth/oidc/google/callback')).toBe(false);
    expect(isSpaRequest('GET', '/health')).toBe(false);
    expect(isSpaRequest('GET', '/bluff')).toBe(false);
    expect(isSpaRequest('GET', '/books/state')).toBe(false);
    expect(isSpaRequest('GET', '/assets/index-abc.js')).toBe(false);
    expect(isSpaRequest('GET', '/favicon.svg')).toBe(false);
  });
});

describe('webDistFrom', () => {
  it('points at the web workspace build from this file', () => {
    expect(webDistFrom(import.meta.url, {})).toBe(
      resolve(dirname(fileURLToPath(import.meta.url)), '../../../../web/dist'),
    );
  });

  it('uses WEB_DIST when the host places the build elsewhere', () => {
    const moduleUrl = pathToFileURL(
      '/repo/apps/api/dist/infrastructure/http/web-app.js',
    ).href;

    expect(webDistFrom(moduleUrl, { WEB_DIST: '  /srv/web  ' })).toBe(
      '/srv/web',
    );
  });
});
