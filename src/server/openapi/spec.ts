import { generateOpenApiDocument } from 'trpc-openapi';
import { appRouter } from '../routers/_app';
import { stringifyYaml } from './yaml';
import { getNextAuthPaths } from './auth.spec';

/**
 * Resolves the base URL dynamically from environment variables, falling back to relative '/api'.
 */
function getApiBaseUrl(): string {
  const envUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (envUrl) {
    return `${envUrl.replace(/\/$/, '')}/api`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}/api`;
  }
  return '/api';
}

/**
 * Dynamically builds the OpenAPI specification directly from appRouter using trpc-openapi.
 */
export function generateOpenApiSpec() {
  const baseUrl = getApiBaseUrl();
  const openApiDoc = generateOpenApiDocument(appRouter, {
    title: 'Ottodot Trial Booking Reliability API',
    description:
      'Dynamic OpenAPI 3.0 Documentation for Ottodot Trial Booking Reliability System. Dynamically generated from tRPC router and Zod schemas via trpc-openapi.',
    version: '1.0.0',
    baseUrl,
    docsUrl: `${baseUrl}/docs`,
    tags: ['Auth', 'Classes', 'Bookings', 'Students', 'Documentation'],
    securitySchemes: {
      CookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'authjs.session-token',
        description: 'NextAuth Session Token Cookie',
      },
    },
  });

  // Attach NextAuth and YAML documentation endpoints (relative to baseUrl /api)
  openApiDoc.paths = {
    ...getNextAuthPaths(),
    ...(openApiDoc.paths || {}),
    '/docs/api.yaml': {
      get: {
        tags: ['Documentation'],
        summary: 'Dynamic OpenAPI YAML Specification',
        description: 'Returns the raw OpenAPI 3.0.3 specification in YAML format.',
        responses: {
          '200': {
            description: 'OpenAPI specification in YAML',
            content: {
              'text/yaml': {
                schema: {
                  type: 'string',
                },
              },
            },
          },
        },
      },
    },
  };

  return openApiDoc;
}

/**
 * Returns the dynamically serialized YAML representation of the OpenAPI spec.
 */
export function getOpenApiYaml(): string {
  const spec = generateOpenApiSpec();
  return stringifyYaml(spec);
}
