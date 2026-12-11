import { IsDefined, ValidateIf } from 'class-validator';

import { BasePropertyOptions, compose } from '../core';

export const IsUnknown = ({
  nullable,
  ...base
}: BasePropertyOptions & {
  example?: unknown;
  default?: unknown;
} = {}): PropertyDecorator =>
  compose(
    nullable
      ? { anyOf: [{}] } // accepts anything
      : {
          // all but null
          oneOf: [
            { type: 'string' },
            { type: 'number' },
            { type: 'boolean' },
            { type: 'array' },
            { type: 'object' },
          ],
        },
    base,
    ...(nullable ? [ValidateIf((_, v) => v !== null)] : []),
    IsDefined(),
  );
