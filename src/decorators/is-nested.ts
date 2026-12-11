import { ApiExtraModels, ApiPropertyOptions, getSchemaPath } from '@nestjs/swagger';
import { ClassConstructor, Type } from 'class-transformer';
import {
  IsObject,
  ValidateBy,
  ValidateIf,
  ValidateNested,
  ValidationArguments,
} from 'class-validator';

import { compose, PropertyOptions } from '../core';

export const IsNested = <T>({
  type,
  ...base
}: PropertyOptions<T, { type: ClassConstructor<T> }>): PropertyDecorator => {
  let apiPropertyOptions: ApiPropertyOptions = { type };

  const decorators = [
    Type(() => type),
    ValidateNested({
      each: !!base.isArray,
      message: getNestedFieldMessage(!!base.isArray),
    }),
  ];

  if (base.isArray) {
    // `ValidateNested` on its own accepts arrays inside of arrays
    decorators.push(
      ValidateBy(
        { name: 'isNotArray', validator: { validate: (v) => !Array.isArray(v) } },
        { each: true, message: getNestedFieldMessage(true) },
      ),
    );
  } else {
    decorators.push(IsObject({ message: getNestedFieldMessage(false) }));
  }

  // `nullable` and `$ref` does not work together by the OpenAPI 3.0 spec
  //   do a workaround here instead of passing it to `compose`
  if (base.nullable && !base.isArray) {
    delete base.nullable;

    apiPropertyOptions = {
      anyOf: [
        { $ref: getSchemaPath(type) }, // base type
        { type: 'object', nullable: true, enum: [null] }, // or null
      ],
    };

    decorators.push(ValidateIf((_, v) => v !== null));
    decorators.push((target, propertyKey) => {
      Reflect.defineMetadata('design:type', Object, target, propertyKey);
      if (type !== target.constructor) {
        ApiExtraModels(type)(target.constructor as ClassConstructor<unknown>);
      }
    });
  }

  return compose(apiPropertyOptions, base, ...decorators);
};

function getNestedFieldMessage(isArray: boolean) {
  return ({ property }: ValidationArguments) =>
    isArray
      ? `nested property ${property} must only contain objects`
      : `nested property ${property} must be an object`;
}
