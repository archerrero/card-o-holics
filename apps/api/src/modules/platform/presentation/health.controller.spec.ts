import { HealthController } from './health.controller.js';

describe('HealthController', () => {
  it('answers the platform health check', () => {
    expect(new HealthController().health()).toEqual({ ok: true });
  });
});
