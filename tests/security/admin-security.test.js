// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const proxyquire = require('proxyquire').noCallThru();

const loadService = (spy) =>
  proxyquire('../../server/services/adminSecurityService', {
    './alertService': {
      registerAdminAnomalyAlert: async (payload, cooldownKey) => {
        spy.push({ payload, cooldownKey });
        return true;
      }
    }
  });

describe('Admin security monitoramento', () => {
  it('detecta login em horario incomum (padrão 6-22)', async () => {
    const spy = [];
    const service = loadService(spy);
    const unusual = service.isUnusualAdminLoginHour(new Date('2026-05-08T03:00:00'));
    const normal = service.isUnusualAdminLoginHour(new Date('2026-05-08T12:00:00'));
    expect(unusual).toBe(true);
    expect(normal).toBe(false);
  });

  it('dispara alerta para login em horario incomum', async () => {
    const spy = [];
    const service = loadService(spy);
    const result = await service.registerAdminLoginEvent({
      adminId: 1,
      email: 'admin@site.com',
      ipAddress: '1.1.1.1',
      userAgent: 'ua',
      loginAt: '2026-05-08T03:00:00Z'
    });
    expect(result.triggered).toBe(true);
    expect(spy.length).toBe(1);
    expect(spy[0].payload.type).toBe('ADMIN_LOGIN_UNUSUAL_HOUR');
  });

  it('dispara alerta ao exceder limiar de mutacoes admin', async () => {
    const spy = [];
    const service = loadService(spy);
    let result = { triggered: false };
    for (let i = 0; i < 20; i += 1) {
      result = await service.registerAdminMutationEvent({ adminId: 9, method: 'PUT', path: '/admins/1' });
    }
    expect(result.triggered).toBe(true);
    expect(spy.length).toBe(1);
    expect(spy[0].payload.type).toBe('ADMIN_MASS_MUTATION');
  });

  it('envia alerta em mudanca de permissao admin', async () => {
    const spy = [];
    const service = loadService(spy);
    const result = await service.registerAdminPermissionChangeEvent({
      adminId: 1,
      actorRole: 'superadmin',
      targetAdminId: 2,
      oldRole: 'editor',
      newRole: 'superadmin',
      oldIsActive: 1,
      newIsActive: 1,
      ipAddress: '2.2.2.2'
    });
    expect(result.triggered).toBe(true);
    expect(spy.length).toBe(1);
    expect(spy[0].payload.type).toBe('ADMIN_PERMISSION_CHANGE');
  });
});
