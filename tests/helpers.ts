import { INestApplication, Module, Type } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { ClassConstructor, instanceToPlain, plainToClass } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';

export type Result<T, E> = { ok: T } | { err: E };
export const Result = {
  ok: <T>(ok: T) => ({ ok }),
  err: <E>(err: E) => ({ err }),
};

export function make<C extends ClassConstructor<unknown>>(
  cls: C,
  object: InstanceType<C>,
): InstanceType<C> {
  return Object.assign(new cls() as never, object);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function input<T extends Record<string, any>>(
  cls: ClassConstructor<T>,
  object: unknown,
): Promise<Result<T, string>> {
  const res = plainToClass(cls, object, { exposeUnsetFields: false });
  const errors = await validate(res, {
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
  });
  return errors.length === 0 ? Result.ok(res) : Result.err(getValidationError(errors[0]));
}

export function output<T>(instance: T): T {
  return instanceToPlain(instance, {
    strategy: 'exposeAll',
    excludeExtraneousValues: true,
    exposeUnsetFields: false,
  }) as T;
}

function getValidationError(error: ValidationError): string {
  return error.constraints
    ? Object.values(error.constraints)[0]
    : getValidationError((error.children as ValidationError[])[0]);
}

export async function generateSchemas(models: Type[]) {
  const spec = await generateSpec([], models);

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
