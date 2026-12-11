import { Equals } from 'class-validator';

import { compose, PropertyOptions } from '../core';

export const IsConstant = <T>({
  value,
  ...base
}: PropertyOptions<T, { value: T }>): PropertyDecorator =>
  compose(
    { enum: base.nullable && !base.isArray ? [value, null] : [value] },
    base,
    Equals(value, { each: !!base.isArray }),
  );
