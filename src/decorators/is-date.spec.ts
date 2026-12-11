import { describe, it } from 'vitest';

import * as xpect from '../../tests/helpers';
import { IsDate } from '../nestjs-swagger-dto';

describe('IsDate', () => {
  describe('single date', () => {
    class Test {
      @IsDate({ format: 'date' })
      date!: Date;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            date: {
              type: 'string',
              format: 'date',
            },
          },
          required: ['date'],
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, { date: new Date('2011-12-30') }, { date: '2011-12-30' });
    });

    it('accepts date', async () => {
      await xpect.inputTransforms(Test, { date: '2011-12-30' }, { date: new Date('2011-12-30') });
    });

    it('accepts leap day', async () => {
      await xpect.inputTransforms(Test, { date: '2020-02-29' }, { date: new Date('2020-02-29') });
    });

    it('rejects invalid date', async () => {
      await xpect.inputRejects(Test, {
        error: 'date is not a valid Date',
        values: [{ date: '2011-13-13' }, { date: '2020-02-30' }, { date: '2021-02-29' }],
      });

      await xpect.inputRejects(Test, {
        error: 'date is not formatted as `yyyy-mm-dd`',
        values: [{ date: 'not a date' }, { date: '2011/12/02' }],
      });

      await xpect.inputRejects(Test, { error: 'date does not exist', values: [{}] });
    });

    it('works with optional fields', async () => {
      class TestOptional {
        @IsDate({ format: 'date', optional: true })
        date?: Date;
      }

      await xpect.outputs(TestOptional, {}, {});

      await xpect.inputAccepts(TestOptional, [{}]);
    });

    it('works with nullable fields', async () => {
      class TestNullable {
        @IsDate({ format: 'date', nullable: true })
        date!: Date | null;
      }

      await xpect.outputs(TestNullable, { date: null }, { date: null });

      await xpect.inputAccepts(TestNullable, [{ date: null }]);
    });

    describe('with default value', () => {
      const DEFAULT_DATE = new Date();
      const DEFAULT_DATE_STR = DEFAULT_DATE.toISOString().split('T')[0];

      class TestDefault {
        @IsDate({
          format: 'date',
          optional: true,
          example: [DEFAULT_DATE, DEFAULT_DATE],
          default: DEFAULT_DATE,
        })
        date?: Date;
      }

      it('generates correct schema', async () => {
        await xpect.generatesSchema(TestDefault, {
          TestDefault: {
            type: 'object',
            properties: {
              date: {
                type: 'string',
                format: 'date',
                default: DEFAULT_DATE_STR,
                example: [DEFAULT_DATE_STR, DEFAULT_DATE_STR],
              },
            },
          },
        });
      });

      it('transforms to and from plain', async () => {
        await xpect.outputs(TestDefault, {}, { date: DEFAULT_DATE_STR });

        await xpect.inputTransforms(TestDefault, {}, { date: new Date(DEFAULT_DATE_STR) });
      });
    });
  });

  describe('single date-time', () => {
    class Test {
      @IsDate({ format: 'date-time' })
      date!: Date;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            date: {
              type: 'string',
              format: 'date-time',
            },
          },
          required: ['date'],
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(
        Test,
        { date: new Date('2017-06-01T18:43:26.000Z') },
        { date: '2017-06-01T18:43:26.000Z' },
      );
    });

    it('accepts date-time', async () => {
      await xpect.inputTransforms(
        Test,
        { date: '2017-06-01T18:43:26.000Z' },
        { date: new Date('2017-06-01T18:43:26.000Z') },
      );
    });

    it('rejects invalid date-time', async () => {
      await xpect.inputRejects(Test, {
        error: 'date is not in RFC 3339 format',
        values: [
          { date: '2020-01-01' },
          { date: '2020-01-01T00:00:00' },
          { date: '2020-02-30T00:00:00Z' },
          { date: '2011-13-13' },
          { date: 'not a date' },
          { date: '2011/12/02' },
        ],
      });

      await xpect.inputRejects(Test, { error: 'date does not exist', values: [{}] });
    });

    it('works with optional fields', async () => {
      class TestOptional {
        @IsDate({ format: 'date-time', optional: true })
        date?: Date;
      }

      await xpect.outputs(TestOptional, {}, {});

      await xpect.inputAccepts(TestOptional, [{}]);
    });

    it('works with nullable fields', async () => {
      class TestNullable {
        @IsDate({ format: 'date-time', nullable: true })
        date!: Date | null;
      }

      await xpect.outputs(TestNullable, { date: null }, { date: null });

      await xpect.inputAccepts(TestNullable, [{ date: null }]);
    });

    describe('with default value', () => {
      const DEFAULT_DATE = new Date();

      class TestDefault {
        @IsDate({
          format: 'date-time',
          optional: true,
          example: DEFAULT_DATE,
          default: DEFAULT_DATE,
        })
        date?: Date;
      }

      it('generates correct schema', async () => {
        await xpect.generatesSchema(TestDefault, {
          TestDefault: {
            type: 'object',
            properties: {
              date: {
                type: 'string',
                format: 'date-time',
                default: DEFAULT_DATE.toISOString(),
                example: DEFAULT_DATE.toISOString(),
              },
            },
          },
        });
      });

      it('transforms to and from plain', async () => {
        await xpect.outputs(TestDefault, {}, { date: DEFAULT_DATE.toISOString() });

        await xpect.inputTransforms(TestDefault, {}, { date: DEFAULT_DATE });
      });
    });
  });
});
