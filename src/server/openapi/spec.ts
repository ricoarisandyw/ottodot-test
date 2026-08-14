import { stringifyYaml } from './yaml';

export interface OpenApiDoc {
  openapi: string;
  info: {
    title: string;
    description: string;
    version: string;
    contact?: {
      name?: string;
      email?: string;
    };
  };
  servers: Array<{
    url: string;
    description?: string;
  }>;
  tags: Array<{
    name: string;
    description?: string;
  }>;
  paths: Record<string, any>;
  components: {
    schemas: Record<string, any>;
    securitySchemes?: Record<string, any>;
  };
}

/**
 * Dynamically builds the OpenAPI 3.0.3 specification document for the Ottodot Trial Booking System.
 */
export function generateOpenApiSpec(): OpenApiDoc {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Ottodot Trial Booking Reliability API',
      description:
        'Dynamic OpenAPI 3.0 Documentation for Ottodot Trial Booking Reliability System. Handles authentication, trial class discovery, atomic seat reservations, mock payment verification, and admin class rosters.',
      version: '1.0.0',
      contact: {
        name: 'Ottodot Engineering Team',
        email: 'engineering@ottodot.com',
      },
    },
    servers: [
      {
        url: '/',
        description: 'Current Environment Host',
      },
    ],
    tags: [
      {
        name: 'Auth',
        description: 'Authentication, Session Management, and User Registration',
      },
      {
        name: 'Classes',
        description: 'Trial Class Catalog, Scheduling, and Admin Roster',
      },
      {
        name: 'Bookings',
        description: 'Seat Reservation, Mock Payment Processing, and Status Checking',
      },
      {
        name: 'Documentation',
        description: 'OpenAPI Specification and Documentation Feeds',
      },
    ],
    paths: {
      '/api/auth/csrf': {
        get: {
          tags: ['Auth'],
          summary: 'Get CSRF Token for Authentication',
          description:
            'Step 1 for logging in via API/Swagger: Returns a CSRF token and sets the authjs.csrf-token cookie required by NextAuth for subsequent login requests.',
          responses: {
            '200': {
              description: 'CSRF token response',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/CsrfResponse',
                  },
                },
              },
            },
          },
        },
      },
      '/api/auth/callback/credentials': {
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
                  $ref: '#/components/schemas/LoginInput',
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
                    $ref: '#/components/schemas/ErrorResponse',
                  },
                },
              },
            },
          },
        },
      },
      '/api/auth/signout': {
        post: {
          tags: ['Auth'],
          summary: 'Sign Out (NextAuth)',
          description: 'Clears the session cookie and signs out the current user.',
          responses: {
            '200': {
              description: 'Sign out successful.',
            },
          },
        },
      },
      '/api/auth/session': {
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
                    $ref: '#/components/schemas/SessionResponse',
                  },
                },
              },
            },
          },
        },
      },
      '/api/trpc/auth.signup': {
        post: {
          tags: ['Auth'],
          summary: 'Register New Account (tRPC)',
          description: 'Registers a new user account with role PARENT or ADMIN.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/SignupInput',
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'User registered successfully',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/SignupResponse',
                  },
                },
              },
            },
            '409': {
              description: 'Conflict - User already exists with email',
            },
          },
        },
      },
      '/api/trpc/auth.me': {
        get: {
          tags: ['Auth'],
          summary: 'Get Current User Profile & Children (tRPC)',
          description: 'Returns authenticated user details including associated student profiles.',
          security: [{ CookieAuth: [] }],
          responses: {
            '200': {
              description: 'User profile with children list',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/UserProfile',
                  },
                },
              },
            },
            '401': {
              description: 'Unauthorized - Login required',
            },
          },
        },
      },
      '/api/trpc/class.list': {
        get: {
          tags: ['Classes'],
          summary: 'List Available Trial Classes (tRPC)',
          description: 'Returns all upcoming trial classes with real-time confirmed count and max capacity (4).',
          responses: {
            '200': {
              description: 'Array of trial classes',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      $ref: '#/components/schemas/TrialClass',
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/trpc/class.roster': {
        get: {
          tags: ['Classes'],
          summary: 'Admin: Get Class Roster (tRPC)',
          description: 'Returns confirmed students and parent contact information for a trial class. Requires ADMIN role.',
          security: [{ CookieAuth: [] }],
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
          responses: {
            '200': {
              description: 'Class roster details',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/ClassRoster',
                  },
                },
              },
            },
            '403': {
              description: 'Forbidden - Requires ADMIN role',
            },
          },
        },
      },
      '/api/trpc/booking.create': {
        post: {
          tags: ['Bookings'],
          summary: 'Create Trial Booking (tRPC)',
          description: 'Initiates a trial booking with PENDING_PAYMENT status. Enforces child uniqueness and capacity limit.',
          security: [{ CookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/CreateBookingInput',
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Booking created with PENDING_PAYMENT status',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/Booking',
                  },
                },
              },
            },
            '400': {
              description: 'Validation failed or class is fully booked',
            },
            '409': {
              description: 'Duplicate booking: Child is already booked for this class',
            },
          },
        },
      },
      '/api/trpc/booking.confirmPayment': {
        post: {
          tags: ['Bookings'],
          summary: 'Confirm Payment with Atomic Concurrency Check (tRPC)',
          description: 'Executes mock payment and atomically confirms the seat reservation within a Prisma transaction, preventing race condition overbooking beyond 4 students.',
          security: [{ CookieAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/ConfirmPaymentInput',
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Payment status and updated booking record',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/PaymentResult',
                  },
                },
              },
            },
            '409': {
              description: 'Class reached capacity (4 students) before payment completion',
            },
          },
        },
      },
      '/api/trpc/booking.getStatus': {
        get: {
          tags: ['Bookings'],
          summary: 'Get Booking Status (tRPC)',
          description: 'Retrieves current status (PENDING_PAYMENT, CONFIRMED, PAYMENT_FAILED, CANCELLED) and receipt information.',
          security: [{ CookieAuth: [] }],
          parameters: [
            {
              name: 'bookingId',
              in: 'query',
              required: true,
              schema: {
                type: 'string',
              },
            },
          ],
          responses: {
            '200': {
              description: 'Booking details',
              content: {
                'application/json': {
                  schema: {
                    $ref: '#/components/schemas/Booking',
                  },
                },
              },
            },
          },
        },
      },
      '/api/docs/api.yaml': {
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
    },
    components: {
      securitySchemes: {
        CookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'authjs.session-token',
          description: 'NextAuth Session Token Cookie',
        },
      },
      schemas: {
        Role: {
          type: 'string',
          enum: ['PARENT', 'ADMIN'],
          description: 'User permission role',
        },
        BookingStatus: {
          type: 'string',
          enum: ['PENDING_PAYMENT', 'CONFIRMED', 'PAYMENT_FAILED', 'CANCELLED'],
          description: 'Status of the trial reservation',
        },
        PaymentStatus: {
          type: 'string',
          enum: ['SUCCESS', 'FAILED'],
          description: 'Status of the mock payment transaction',
        },
        CsrfResponse: {
          type: 'object',
          properties: {
            csrfToken: {
              type: 'string',
              description: 'NextAuth CSRF token to include in login request',
            },
          },
        },
        LoginInput: {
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
        SignupInput: {
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: {
              type: 'string',
              minLength: 2,
              example: 'Jane Doe',
            },
            email: {
              type: 'string',
              format: 'email',
              example: 'jane@example.com',
            },
            password: {
              type: 'string',
              minLength: 6,
              example: 'password123',
            },
            role: {
              $ref: '#/components/schemas/Role',
              default: 'PARENT',
            },
          },
        },
        SignupResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                email: { type: 'string' },
                role: { $ref: '#/components/schemas/Role' },
                createdAt: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
        SessionResponse: {
          type: 'object',
          nullable: true,
          properties: {
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                email: { type: 'string' },
                role: { $ref: '#/components/schemas/Role' },
              },
            },
            expires: { type: 'string', format: 'date-time' },
          },
        },
        UserProfile: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            email: { type: 'string' },
            role: { $ref: '#/components/schemas/Role' },
            students: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/Student',
              },
            },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        Student: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            name: { type: 'string' },
            age: { type: 'integer', minimum: 4, maximum: 16 },
            parentId: { type: 'string' },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        TrialClass: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            title: { type: 'string', example: 'Roblox Coding & Physics' },
            subject: { type: 'string', example: 'Game Design' },
            startTime: { type: 'string', format: 'date-time' },
            endTime: { type: 'string', format: 'date-time' },
            maxCapacity: { type: 'integer', default: 4 },
            confirmedCount: { type: 'integer', example: 2 },
            remainingSeats: { type: 'integer', example: 2 },
            isFull: { type: 'boolean', example: false },
          },
        },
        ClassRoster: {
          type: 'object',
          properties: {
            class: {
              $ref: '#/components/schemas/TrialClass',
            },
            roster: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  bookingId: { type: 'string' },
                  studentName: { type: 'string' },
                  studentAge: { type: 'integer' },
                  parentName: { type: 'string' },
                  parentEmail: { type: 'string' },
                  confirmedAt: { type: 'string', format: 'date-time' },
                },
              },
            },
          },
        },
        CreateBookingInput: {
          type: 'object',
          required: ['studentId', 'trialClassId'],
          properties: {
            studentId: {
              type: 'string',
              description: 'ID of the child taking the trial',
            },
            trialClassId: {
              type: 'string',
              description: 'ID of the trial class',
            },
          },
        },
        ConfirmPaymentInput: {
          type: 'object',
          required: ['bookingId'],
          properties: {
            bookingId: {
              type: 'string',
              description: 'Pending booking ID',
            },
            simulateFailure: {
              type: 'boolean',
              default: false,
              description: 'Set to true to test payment failure handling without confirmed seat reservation.',
            },
          },
        },
        Booking: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            studentId: { type: 'string' },
            trialClassId: { type: 'string' },
            userId: { type: 'string' },
            status: {
              $ref: '#/components/schemas/BookingStatus',
            },
            paymentAttempt: {
              $ref: '#/components/schemas/PaymentAttempt',
            },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
          },
        },
        PaymentAttempt: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            bookingId: { type: 'string' },
            amount: { type: 'number', default: 25.0 },
            status: {
              $ref: '#/components/schemas/PaymentStatus',
            },
            failureReason: { type: 'string', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
          },
        },
        PaymentResult: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            status: { $ref: '#/components/schemas/BookingStatus' },
            booking: { $ref: '#/components/schemas/Booking' },
            message: { type: 'string' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            message: { type: 'string' },
            code: { type: 'string' },
          },
        },
      },
    },
  };
}

/**
 * Returns the dynamically serialized YAML representation of the OpenAPI spec.
 */
export function getOpenApiYaml(): string {
  const spec = generateOpenApiSpec();
  return stringifyYaml(spec);
}
