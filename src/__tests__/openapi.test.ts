import { describe, it, expect } from 'vitest';
import { generateOpenApiSpec, getOpenApiYaml } from '../server/openapi/spec';
import { stringifyYaml } from '../server/openapi/yaml';

describe('OpenAPI Specification with trpc-openapi', () => {
  it('should generate valid OpenAPI 3.0 document directly from appRouter via trpc-openapi', () => {
    const spec = generateOpenApiSpec();

    expect(spec.openapi).toBe('3.0.3');
    expect(spec.info.title).toContain('Ottodot');

    // Dynamically generated tRPC paths from procedure metadata
    expect(spec.paths).toHaveProperty('/trpc/auth.signup');
    expect(spec.paths['/trpc/auth.signup']).toHaveProperty('post');

    expect(spec.paths).toHaveProperty('/trpc/class.list');
    expect(spec.paths['/trpc/class.list']).toHaveProperty('get');

    expect(spec.paths).toHaveProperty('/trpc/class.getById');
    expect(spec.paths['/trpc/class.getById']).toHaveProperty('get');

    expect(spec.paths).toHaveProperty('/trpc/student.list');
    expect(spec.paths['/trpc/student.list']).toHaveProperty('get');

    expect(spec.paths).toHaveProperty('/trpc/student.create');
    expect(spec.paths['/trpc/student.create']).toHaveProperty('post');

    expect(spec.paths).toHaveProperty('/trpc/booking.create');
    expect(spec.paths['/trpc/booking.create']).toHaveProperty('post');

    expect(spec.paths).toHaveProperty('/trpc/booking.confirmPayment');
    expect(spec.paths['/trpc/booking.confirmPayment']).toHaveProperty('post');

    expect(spec.paths).toHaveProperty('/trpc/booking.getStatus');
    expect(spec.paths['/trpc/booking.getStatus']).toHaveProperty('get');

    // NextAuth paths (relative to baseUrl /api)
    expect(spec.paths).toHaveProperty('/auth/csrf');
    expect(spec.paths).toHaveProperty('/auth/callback/credentials');
    expect(spec.paths).toHaveProperty('/auth/signout');
    expect(spec.paths).toHaveProperty('/auth/session');
  });

  it('should serialize OpenAPI spec into valid YAML format', () => {
    const yaml = getOpenApiYaml();

    expect(typeof yaml).toBe('string');
    expect(yaml).toContain('openapi: 3.0.3');
    expect(yaml).toContain('title: Ottodot Trial Booking Reliability API');
    expect(yaml).toContain('"/trpc/student.list":');
    expect(yaml).toContain('"/trpc/student.create":');
    expect(yaml).toContain('"/trpc/booking.create":');
    expect(yaml).toContain('"/trpc/class.list":');
    expect(yaml).toContain('"/docs/api.yaml":');
  });

  it('should correctly format nested structures and arrays in YAML serializer', () => {
    const sample = {
      title: 'Test',
      enabled: true,
      count: 4,
      items: ['alpha', 'beta'],
      nested: {
        key: 'value',
      },
    };

    const yaml = stringifyYaml(sample);
    expect(yaml).toContain('title: Test');
    expect(yaml).toContain('enabled: true');
    expect(yaml).toContain('count: 4');
    expect(yaml).toContain('- alpha');
    expect(yaml).toContain('- beta');
    expect(yaml).toContain('nested:');
    expect(yaml).toContain('  key: value');
  });
});
