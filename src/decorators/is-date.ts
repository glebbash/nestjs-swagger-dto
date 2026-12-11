import { Transform, TransformationType, TransformFnParams } from 'class-transformer';
import { IsDate as IsDateCV, isDateString, isRFC3339 } from 'class-validator';

import { compose, PropertyOptions } from '../core';

// TODO: array support
export const IsDate = ({
  format,
  default: def,
  example,
  ...base
}: Omit<PropertyOptions<Date, { format: 'date' | 'date-time' }>, 'isArray'>): PropertyDecorator => {
  const dateTime = format === 'date-time';

  return compose(
    { type: 'string', format },
    { ...base, default: stringify(def, dateTime), example: stringify(example, dateTime) },
    TransformHandlingOptional(base, dateTime ? transformDateTime : transformDate),
    IsDateCV({ message: ({ value }) => value?.message }),
  );
};

function transformDate({ key, value, type }: TransformFnParams) {
  if (type === TransformationType.CLASS_TO_PLAIN) {
    if (typeof value === 'string') {
      return value;
    }

    return dateToString(value);
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return new Error(`${key} is not formatted as \`yyyy-mm-dd\``);
  }

  if (!isDateString(value, { strict: true })) {
    return new Error(`${key} is not a valid Date`);
  }

  return new Date(value);
}

function transformDateTime({ key, value, type }: TransformFnParams) {
  if (type === TransformationType.CLASS_TO_PLAIN) {
    if (typeof value === 'string') {
      return value;
    }

    return dateTimeToString(value);
  }

  // `isRFC3339` alone accepts dates like `2020-02-30`
  if (!isDateString(value, { strict: true }) || !isRFC3339(value)) {
    return new Error(`${key} is not in RFC 3339 format`);
  }

  return new Date(value);
}

function stringify(
  value: Date | Date[] | undefined,
  dateTime: boolean,
): string | string[] | undefined {
  if (value === undefined) {
    return value;
  }

  if (value instanceof Date) {
    return dateTime ? dateTimeToString(value) : dateToString(value);
  }

  return value.map((v) => stringify(v, dateTime) as string);
}

function dateTimeToString(date: Date): string {
  return date.toISOString();
}

function dateToString(date: Date): string {
  return date.toISOString().split('T')[0];
}

function TransformHandlingOptional(
  config: { optional?: true; nullable?: true },
  transform: (params: TransformFnParams) => unknown,
) {
  return Transform((params: TransformFnParams) => {
    if (config.optional && params.value === undefined) {
      return params.value;
    }

    if (config.nullable && params.value === null) {
      return params.value;
    }

    if (params.value === null || params.value === undefined) {
      return new Error(`${params.key} does not exist`);
    }

    return transform(params);
  });
}
