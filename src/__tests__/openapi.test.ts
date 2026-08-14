import { describe, it, expect } from 'vitest';
import { generateOpenApiSpec, getOpenApiYaml } from '../server/openapi/spec';
import { stringifyYaml } from '../server/openapi/yaml';

describe('OpenAPI Dynamic Specification & YAML Generator', () => {
  it('should generate valid OpenAPI 3.0.3 document object', () => {
    const spec = generateOpenApiSpec();

    expect(spec.openapi).toBe('3.0.3');
    expect(spec.info.title).toContain('Ottodot');
    expect(spec.paths).toHaveProperty('/api/trpc/auth.signup');
    expect(spec.paths).toHaveProperty('/api/trpc/class.list');
    expect(spec.paths).toHaveProperty('/api/trpc/booking.create');
    expect(spec.paths).toHaveProperty('/api/trpc/booking.confirmPayment');
    expect(spec.components.schemas).toHaveProperty('Booking');
    expect(spec.components.schemas).toHaveProperty('TrialClass');
    expect(spec.components.schemas).toHaveProperty('Role');
  });

  it('should serialize OpenAPI spec into valid YAML format', () => {
    const yaml = getOpenApiYaml();

    expect(typeof yaml).toBe('string');
    expect(yaml).toContain('openapi: 3.0.3');
    expect(yaml).toContain('title: Ottodot Trial Booking Reliability API');
    expect(yaml).toContain('/api/trpc/booking.create:');
    expect(yaml).toContain('/api/docs/api.yaml:');
    expect(yaml).toContain('components:');
    expect(yaml).toContain('schemas:');
  });

  it('should correctly format nested YAML structures and arrays', () => {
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

  it('should correctly format arrays of objects with nested schemas (parameters)', () => {
    const sample = {
      parameters: [
        {
          name: 'classId',
          in: 'query',
          required: true,
          schema: {
            type: 'string',
          },
          description: 'The trial class ID',
        },
      ],
    };

    const yaml = stringifyYaml(sample);
    expect(yaml).toContain('parameters:');
    expect(yaml).toContain('- name: classId');
    expect(yaml).toContain('  in: query');
    expect(yaml).toContain('  required: true');
    expect(yaml).toContain('  schema:');
    expect(yaml).toContain('    type: string');
    expect(yaml).toContain('  description: "The trial class ID"');
  });
});
