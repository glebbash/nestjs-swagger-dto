import {
  ApiExtraModels,
  ApiProperty,
  ApiPropertyOptions,
  ApiSchema,
  getSchemaPath,
} from '@nestjs/swagger';
import { ClassConstructor } from 'class-transformer';
import { IsIn, ValidateIf } from 'class-validator';

import { compose, PropertyOptions } from '../core';

export type EnumValue<T extends number | string> = T[] | Record<string, T>;
export type EnumOptions<T extends number | string> = Record<string, EnumValue<T>>;

/**
 * Usage:
 * ```ts
 * enum OneOrTwo { One = 1, Two = 2, }
 * IsEnum({ enum: { OneOrTwo } })
 *
 * IsEnum({ enum: { OneOrTwo: [1, 2] } })
 * ```
 */
export const IsEnum = <T extends number | string>({
  enum: enumOptions,
  ...base
}: PropertyOptions<T, { enum: EnumOptions<T> }>): PropertyDecorator => {
  const { enumValues, enumName } = getEnumNameAndValues(enumOptions);

  const type = typeof enumValues[0] as 'string' | 'number';

  let apiPropertyOptions: ApiPropertyOptions = { type, enum: enumValues, enumName };

  const decorators = [IsIn(enumValues, { each: !!base.isArray })];

  // `nullable` and `$ref` does not work together by the OpenAPI 3.0 spec
  //   do a workaround here instead of passing it to `compose`
  if (base.nullable && !base.isArray) {
    delete base.nullable;

    apiPropertyOptions = {
      anyOf: [{ $ref: getSchemaPath(enumName) }, { type, nullable: true, enum: [null] }],
    };

    decorators.push(ValidateIf((_, v) => v !== null));
    decorators.push((target, propertyKey) => {
      // used for the `@Query` parameter, older `@nestjs/swagger` can not handle `Object` there
      const designType = type === 'number' ? Number : String;
      Reflect.defineMetadata('design:type', designType, target, propertyKey);

      const holder = createEnumHolder(enumName, type, enumValues);
      ApiExtraModels(holder)(target.constructor as ClassConstructor<unknown>);
    });
  }

  return compose(apiPropertyOptions, base, ...decorators);
};

/**
 * `@nestjs/swagger` only creates a named enum for a property that uses it directly,
 * so a class with such a property is registered to be able to `$ref` the enum.
 */
function createEnumHolder(enumName: string, type: 'string' | 'number', values: unknown[]) {
  class EnumHolder {}
  ApiSchema({
    name: `__${enumName}`,
    description: `Not used by the API, only here to define the \`${enumName}\` enum.`,
  })(EnumHolder);
  ApiProperty({ type, enum: values as string[], enumName })(EnumHolder.prototype, 'value');

  return EnumHolder;
}

function getEnumNameAndValues<T extends number | string>(
  e: EnumOptions<T>,
): {
  enumValues: T[];
  enumName: string;
} {
  const keys = Object.keys(e);
  if (keys.length !== 1) {
    throw new Error('EnumOptions object should have exactly one key');
  }

  const [enumName] = keys;
  return { enumName, enumValues: getEnumValues(e[enumName]) };
}

function getEnumValues<T extends number | string>(e: EnumValue<T>): T[] {
  if (Array.isArray(e)) {
    return e;
  }

  // numeric TypeScript enums also map values back to names: `{ One: 1, '1': 'One' }`
  return Object.values(e).filter((value) => typeof e[String(value)] !== 'number');
}
