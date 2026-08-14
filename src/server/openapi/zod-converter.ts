import { z } from 'zod';

export interface OpenApiSchema {
  type?: string;
  format?: string;
  properties?: Record<string, OpenApiSchema>;
  required?: string[];
  items?: OpenApiSchema;
  enum?: (string | number | boolean)[];
  nullable?: boolean;
  default?: any;
  description?: string;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  anyOf?: OpenApiSchema[];
  oneOf?: OpenApiSchema[];
  allOf?: OpenApiSchema[];
  example?: any;
  [key: string]: any;
}

export interface OpenApiParameter {
  name: string;
  in: 'query' | 'header' | 'path' | 'cookie';
  required?: boolean;
  description?: string;
  schema: OpenApiSchema;
}

/**
 * Converts any Zod schema recursively into an OpenAPI 3.0.3 Schema Object.
 */
export function zodToOpenApiSchema(schema: any): OpenApiSchema {
  if (!schema || !(schema instanceof z.ZodType)) {
    return { type: 'object' };
  }

  const def = (schema as any)._def;
  if (!def) return { type: 'object' };

  const description = schema.description;

  // Handle Optional
  if (schema instanceof z.ZodOptional) {
    const inner = zodToOpenApiSchema(def.innerType);
    return description ? { ...inner, description } : inner;
  }

  // Handle Nullable
  if (schema instanceof z.ZodNullable) {
    const inner = zodToOpenApiSchema(def.innerType);
    return {
      ...inner,
      nullable: true,
      ...(description ? { description } : {}),
    };
  }

  // Handle Default
  if (schema instanceof z.ZodDefault) {
    const inner = zodToOpenApiSchema(def.innerType);
    let defaultValue: any;
    try {
      defaultValue = typeof def.defaultValue === 'function' ? def.defaultValue() : def.defaultValue;
    } catch {
      defaultValue = undefined;
    }
    return {
      ...inner,
      ...(defaultValue !== undefined ? { default: defaultValue } : {}),
      ...(description ? { description } : {}),
    };
  }

  // Handle Effects / Refinements / Transforms
  if (schema instanceof z.ZodEffects) {
    const inner = zodToOpenApiSchema(def.schema);
    return description ? { ...inner, description } : inner;
  }

  // Handle String
  if (schema instanceof z.ZodString) {
    const result: OpenApiSchema = { type: 'string' };
    if (description) result.description = description;

    for (const check of def.checks || []) {
      if (check.kind === 'min') result.minLength = check.value;
      if (check.kind === 'max') result.maxLength = check.value;
      if (check.kind === 'email') result.format = 'email';
      if (check.kind === 'url') result.format = 'uri';
      if (check.kind === 'uuid') result.format = 'uuid';
      if (check.kind === 'datetime') result.format = 'date-time';
      if (check.kind === 'regex') result.pattern = check.regex.source;
    }
    return result;
  }

  // Handle Number
  if (schema instanceof z.ZodNumber) {
    const result: OpenApiSchema = { type: 'number' };
    if (description) result.description = description;

    for (const check of def.checks || []) {
      if (check.kind === 'int') result.type = 'integer';
      if (check.kind === 'min') result.minimum = check.value;
      if (check.kind === 'max') result.maximum = check.value;
    }
    return result;
  }

  // Handle Boolean
  if (schema instanceof z.ZodBoolean) {
    return {
      type: 'boolean',
      ...(description ? { description } : {}),
    };
  }

  // Handle Enum
  if (schema instanceof z.ZodEnum) {
    return {
      type: 'string',
      enum: def.values,
      ...(description ? { description } : {}),
    };
  }

  // Handle Native Enum
  if (schema instanceof z.ZodNativeEnum) {
    const values = Object.values(def.values).filter((v) => typeof v === 'string' || typeof v === 'number');
    return {
      type: typeof values[0] === 'number' ? 'number' : 'string',
      enum: values as (string | number)[],
      ...(description ? { description } : {}),
    };
  }

  // Handle Literal
  if (schema instanceof z.ZodLiteral) {
    return {
      type: typeof def.value,
      enum: [def.value],
      ...(description ? { description } : {}),
    };
  }

  // Handle Array
  if (schema instanceof z.ZodArray) {
    const result: OpenApiSchema = {
      type: 'array',
      items: zodToOpenApiSchema(def.type),
    };
    if (description) result.description = description;
    if (def.minLength) result.minLength = def.minLength.value;
    if (def.maxLength) result.maxLength = def.maxLength.value;
    return result;
  }

  // Handle Object
  if (schema instanceof z.ZodObject) {
    const shape = typeof schema.shape === 'function' ? schema.shape() : schema.shape;
    const properties: Record<string, OpenApiSchema> = {};
    const required: string[] = [];

    for (const [key, fieldSchema] of Object.entries(shape)) {
      const field = fieldSchema as z.ZodTypeAny;
      properties[key] = zodToOpenApiSchema(field);

      const isOptional = field.isOptional();
      const isDefault = field instanceof z.ZodDefault;

      if (!isOptional && !isDefault) {
        required.push(key);
      }
    }

    const result: OpenApiSchema = {
      type: 'object',
      properties,
    };

    if (required.length > 0) {
      result.required = required;
    }
    if (description) {
      result.description = description;
    }
    return result;
  }

  // Handle Union
  if (schema instanceof z.ZodUnion) {
    return {
      anyOf: def.options.map((opt: z.ZodTypeAny) => zodToOpenApiSchema(opt)),
      ...(description ? { description } : {}),
    };
  }

  // Handle Discriminated Union
  if (schema instanceof z.ZodDiscriminatedUnion) {
    return {
      oneOf: Array.from(def.options.values()).map((opt: any) => zodToOpenApiSchema(opt)),
      ...(description ? { description } : {}),
    };
  }

  // Handle Record
  if (schema instanceof z.ZodRecord) {
    return {
      type: 'object',
      additionalProperties: zodToOpenApiSchema(def.valueType),
      ...(description ? { description } : {}),
    };
  }

  return {
    type: 'object',
    ...(description ? { description } : {}),
  };
}

/**
 * Converts a ZodObject schema into an array of OpenAPI query parameters for GET requests.
 */
export function zodObjectToQueryParameters(schema: any): OpenApiParameter[] {
  if (!schema || !(schema instanceof z.ZodType)) {
    return [];
  }

  let unwrapped = schema;
  while (
    unwrapped instanceof z.ZodOptional ||
    unwrapped instanceof z.ZodNullable ||
    unwrapped instanceof z.ZodEffects ||
    unwrapped instanceof z.ZodDefault
  ) {
    if ('innerType' in unwrapped._def) {
      unwrapped = (unwrapped._def as any).innerType;
    } else if ('schema' in unwrapped._def) {
      unwrapped = (unwrapped._def as any).schema;
    } else {
      break;
    }
  }

  if (!(unwrapped instanceof z.ZodObject)) {
    return [];
  }

  const shape = typeof unwrapped.shape === 'function' ? unwrapped.shape() : unwrapped.shape;
  const parameters: OpenApiParameter[] = [];

  for (const [key, fieldSchema] of Object.entries(shape)) {
    const field = fieldSchema as z.ZodTypeAny;
    const isOptional = field.isOptional();
    const fieldOpenApi = zodToOpenApiSchema(field);

    parameters.push({
      name: key,
      in: 'query',
      required: !isOptional,
      description: field.description || `${key} parameter`,
      schema: fieldOpenApi,
    });
  }

  return parameters;
}
