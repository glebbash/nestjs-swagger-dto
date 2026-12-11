import { ApiProperty, ApiPropertyOptions } from '@nestjs/swagger';
import { Expose, Transform } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, ValidateIf } from 'class-validator';

export type PropertyOptions<T, CustomOptions = Record<string, never>> = BasePropertyOptions &
  CustomOptions &
  (SingularPropertyOptions<T> | ArrayPropertyOptions<T>);

export type BasePropertyOptions = {
  name?: string;
  optional?: true;
  description?: string;
  deprecated?: true;
  nullable?: true;
};

export type SingularPropertyOptions<T> = {
  example?: T;
  default?: T;
  isArray?: undefined;
};

export type ArrayPropertyOptions<T> = {
  example?: T[];
  default?: T[];
  isArray:
    | true
    | {
        minLength?: number;
        maxLength?: number;
        length?: number;
        /**
         * Wheter to put singular value into an array of it's own.
         * Only for `@Query`, `@Param` and `@TypedHeaders` input DTOs, any other use is undefined behavior.
         *
         * *NOTE*: This does not create an empty array if the value is not present.
         */
        force?: boolean;
      };
};

const ForceArrayTransform = Transform(({ value }) => {
  if (value === undefined) {
    return value;
  }
  return Array.isArray(value) ? value : [value];
});

export const noop = (): void => undefined;

export const compose = <T, CustomOptions>(
  apiPropertyOptions: Partial<ApiPropertyOptions>,
  opts: PropertyOptions<T, CustomOptions>,
  ...decorators: PropertyDecorator[]
): PropertyDecorator => {
  const arrayProps = typeof opts.isArray === 'object' ? opts.isArray : {};
  const length = arrayProps.length;
  const minLength = length ?? arrayProps.minLength;
  const maxLength = length ?? arrayProps.maxLength;
  const forceArray = arrayProps.force ?? false;

  return applyDecorators(
    ...decorators,
    Expose({ name: opts.name }),
    opts.optional ? ValidateIf((_, v) => v !== undefined) : noop,
    opts.nullable ? ValidateIf((_, v) => v !== null) : noop,
    !!opts.isArray ? IsArray() : noop,
    minLength ? ArrayMinSize(minLength) : noop,
    maxLength ? ArrayMaxSize(maxLength) : noop,
    forceArray ? ForceArrayTransform : noop,
    opts.default !== undefined
      ? Transform(({ value }) => (value === undefined ? opts.default : value))
      : noop,
    ApiProperty({
      ...apiPropertyOptions,
      minItems: minLength,
      maxItems: maxLength,
      ...(opts.nullable && { nullable: opts.nullable }),
      isArray: !!opts.isArray,
      name: opts.name,
      description: opts.description,
      deprecated: opts.deprecated,
      example: opts.example,
      default: opts.default,
      required: !opts.optional,
    } as ApiPropertyOptions),
  );
};

function applyDecorators(...decorators: PropertyDecorator[]): PropertyDecorator {
  return (target, propertyKey) => {
    for (const decorator of decorators) {
      decorator(target, propertyKey);
    }
  };
}
