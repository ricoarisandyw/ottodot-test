/**
 * Standard NextAuth core authentication routes for Swagger UI interaction.
 * Paths are relative to baseUrl ('/api').
 */
export function getNextAuthPaths(): Record<string, any> {
  return {
    '/auth/csrf': {
      get: {
        tags: ['Auth'],
        summary: 'Get CSRF Token for Authentication',
        description:
          'Step 1 for logging in or signing out: Returns a CSRF token and sets the authjs.csrf-token cookie required by NextAuth for subsequent requests.',
        responses: {
          '200': {
            description: 'CSRF token response',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    csrfToken: {
                      type: 'string',
                      description: 'NextAuth CSRF token to include in login/signout requests',
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/auth/callback/credentials': {
      post: {
        tags: ['Auth'],
        summary: 'User Login (NextAuth Credentials)',
        description:
          'Step 2 for logging in: Authenticates using email, password, and the csrfToken obtained from GET /api/auth/csrf. Sets the authjs.session-token session cookie.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['csrfToken', 'email', 'password'],
                properties: {
                  csrfToken: {
                    type: 'string',
                    description: 'CSRF token retrieved from GET /api/auth/csrf',
                    example: 'paste-csrf-token-here',
                  },
                  email: {
                    type: 'string',
                    format: 'email',
                    example: 'admin@ottodot.com',
                  },
                  password: {
                    type: 'string',
                    format: 'password',
                    example: 'password123',
                  },
                  json: {
                    type: 'string',
                    default: 'true',
                    description: 'Keep "true" to receive JSON response instead of redirect',
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Login successful, session cookie set.',
          },
          '401': {
            description: 'Invalid email or password.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    message: { type: 'string' },
                    code: { type: 'string' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/auth/session': {
      get: {
        tags: ['Auth'],
        summary: 'Get NextAuth Session',
        description: 'Returns the current active user session or null.',
        responses: {
          '200': {
            description: 'Current session state',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  nullable: true,
                  properties: {
                    user: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        name: { type: 'string' },
                        email: { type: 'string' },
                        role: { type: 'string', enum: ['PARENT', 'ADMIN'] },
                      },
                    },
                    expires: { type: 'string', format: 'date-time' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/auth/signout': {
      post: {
        tags: ['Auth'],
        summary: 'Sign Out (NextAuth)',
        description:
          'Clears the session cookie and signs out the current user. Requires the csrfToken obtained from GET /api/auth/csrf.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['csrfToken'],
                properties: {
                  csrfToken: {
                    type: 'string',
                    description: 'CSRF token retrieved from GET /api/auth/csrf',
                    example: 'paste-csrf-token-here',
                  },
                  json: {
                    type: 'string',
                    default: 'true',
                    description: 'Keep "true" to receive JSON response instead of redirect',
                  },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Sign out successful.',
          },
        },
      },
    },
  };
}