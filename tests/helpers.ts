import { INestApplication, Module, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import Ajv, { ValidateFunction } from 'ajv';
import addFormats from 'ajv-formats';
import { ClassConstructor, instanceToPlain, plainToClass } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import { parse } from 'querystring';
import { expect } from 'vitest';

export function make<C extends ClassConstructor<unknown>>(
  cls: C,
  object: InstanceType<C>,
): InstanceType<C> {
  return Object.assign(new cls() as never, object);
}

export async function generatesSchema(model: Type, expected: unknown) {
  expect(await generateSchemas(model)).toStrictEqual(expected);
}

class FromQuery {
  constructor(readonly query: string) {}
}

/**
 * Marks an input that arrives as a query string. It is parsed the way `express` does it, and the
 * schema is allowed to coerce the resulting strings, as validators do for query parameters.
 */
export const fromQuery = (query: string) => new FromQuery(query);

function unwrap(item: unknown) {
  return item instanceof FromQuery
    ? { location: 'query' as const, value: { ...parse(item.query) } }
    : { location: 'body' as const, value: item };
}

/** Each value is accepted and comes out unchanged. */
export async function inputAccepts<T extends object>(cls: ClassConstructor<T>, values: unknown[]) {
  for (const item of values) {
    await inputTransforms(cls, item, unwrap(item).value as T);
  }
}

/** `from` is accepted and turned into an instance of `cls` with the fields of `to`. */
export async function inputTransforms<T extends object>(
  cls: ClassConstructor<T>,
  from: unknown,
  to: T,
) {
  const { value, instance, error } = await validateInput(cls, from);

  expect(error, JSON.stringify(value)).toBeUndefined();
  expect(instance, JSON.stringify(value)).toStrictEqual(make(cls, to as never));
}

/** Each value is rejected with the same error. */
export async function inputRejects(
  cls: ClassConstructor<object>,
  {
    error,
    values,
    schemaAcceptsValidatorRejects,
  }: {
    error: string;
    values: unknown[];
    /** For rules that the schema has no way to express. */
    schemaAcceptsValidatorRejects?: true;
  },
) {
  for (const item of values) {
    const result = await validateInput(cls, item, schemaAcceptsValidatorRejects);

    expect(result.error, JSON.stringify(result.value)).toBe(error);
  }
}

/**
 * Validates with `class-validator` and checks that `ajv`, given the generated schema,
 * comes to the same accept/reject decision.
 */
async function validateInput<T extends object>(
  cls: ClassConstructor<T>,
  item: unknown,
  schemaAcceptsValidatorRejects?: true,
) {
  const { location, value } = unwrap(item);

  const instance = plainToClass(cls, value as object, { exposeUnsetFields: false });
  const errors = await validate(instance, {
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
  });

  const valid = errors.length === 0;
  const schema = await validateBySchema(cls, value, location);

  expect(
    schema.valid,
    `schema (${location}) vs class-validator for ${JSON.stringify(value)} ${schema.errors}`,
  ).toBe(schemaAcceptsValidatorRejects ? true : valid);

  return { value, instance, error: valid ? undefined : getValidationError(errors[0]) };
}

function output<T>(instance: T): T {
  return instanceToPlain(instance, {
    strategy: 'exposeAll',
    excludeExtraneousValues: true,
    exposeUnsetFields: false,
  }) as T;
}

/** An instance of `cls` with the fields of `from` is turned into `to`, which the schema allows. */
export async function outputs<T extends object>(
  cls: ClassConstructor<T>,
  from: T,
  to: unknown,
  { schemaRejectsOutput }: { schemaRejectsOutput?: true } = {},
) {
  const plain = output(make(cls, from as never));
  expect(plain).toStrictEqual(to);

  const schema = await validateBySchema(cls, plain, 'body');
  expect(schema.valid, `schema vs output ${JSON.stringify(plain)} ${schema.errors}`).toBe(
    !schemaRejectsOutput,
  );
}

function getValidationError(error: ValidationError): string {
  return error.constraints
    ? Object.values(error.constraints)[0]
    : getValidationError((error.children as ValidationError[])[0]);
}

async function generateSchemas(model: Type) {
  const spec = await generateSpec([], [model]);

  return spec.components!.schemas!;
}

export async function generateSpec(controllers: Type[], extraModels: Type[] = []) {
  @Module({ controllers })
  class AppModule {}

  const spec = SwaggerModule.createDocument(
    await NestFactory.create<INestApplication>(AppModule, { logger: false }),
    new DocumentBuilder().build(),
    { extraModels },
  );

  // drop `undefined` properties `@nestjs/swagger` leaves behind
  return JSON.parse(JSON.stringify(spec)) as OpenAPIObject;
}

const CACHED_VALIDATORS = {
  body: new Map<Type, ValidateFunction>(),
  query: new Map<Type, ValidateFunction>(),
};

async function validateBySchema(cls: Type, value: unknown, location: 'body' | 'query') {
  const validator = CACHED_VALIDATORS[location].get(cls) ?? (await compileSchema(cls, location));
  CACHED_VALIDATORS[location].set(cls, validator);

  // the copy keeps coercion from changing `value`, and drops `undefined` like JSON does
  const valid = validator(JSON.parse(JSON.stringify(value)));

  return { valid, errors: JSON.stringify(validator.errors) };
}

async function compileSchema(cls: Type, location: 'body' | 'query') {
  // query values are strings: coerce them, and wrap single values into arrays where needed
  const ajv = new Ajv({ strict: false, coerceTypes: location === 'query' ? 'array' : false });
  addFormats(ajv);

  return ajv.compile({
    $ref: `#/components/schemas/${cls.name}`,
    components: { schemas: await generateSchemas(cls) },
  });
}
