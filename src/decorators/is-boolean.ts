import { Transform } from 'class-transformer';
import { IsBoolean as IsBooleanCV } from 'class-validator';

import { compose, noop, PropertyOptions } from '../core';

export const IsBoolean = ({
  stringified,
  ...base
}: PropertyOptions<
  boolean,
  {
    /**
     * Will convert `'true'` and `'false'` strings into booleans.
     *
     * Only for `@Query`, `@Param` and `@TypedHeaders` input DTOs, any other use is undefined behavior.
     */
    stringified?: true;
  }
> = {}): PropertyDecorator =>
  compose(
    { type: 'boolean' },
    base,
    IsBooleanCV({ each: !!base.isArray }),
    stringified
      ? Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value), {
          toClassOnly: true,
        })
      : noop,
  );
