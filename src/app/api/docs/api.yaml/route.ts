import { NextResponse } from 'next/server';
import { getOpenApiYaml } from '@/server/openapi/spec';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const yaml = getOpenApiYaml();
    return new NextResponse(yaml, {
      status: 200,
      headers: {
        'Content-Type': 'text/yaml; charset=utf-8',
        'Content-Disposition': 'inline; filename="api.yaml"',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
      },
    });
  } catch (error) {
    console.error('Failed to generate OpenAPI YAML:', error);
    return new NextResponse(
      JSON.stringify({ error: 'Failed to generate OpenAPI YAML' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
