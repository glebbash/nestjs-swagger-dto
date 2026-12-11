import { describe, it, test } from 'vitest';

import * as xpect from '../../tests/helpers';
import { IsString } from '../nestjs-swagger-dto';

describe('IsString', () => {
  describe('single', () => {
    class Test {
      @IsString()
      stringField!: string;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            stringField: {
              type: 'string',
            },
          },
          required: ['stringField'],
        },
      });
    });

    it('accepts strings', async () => {
      await xpect.inputAccepts(Test, [{ stringField: 'abc' }, { stringField: '' }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'stringField must be a string',
        values: [
          { stringField: true },
          { stringField: 1 },
          { stringField: [] },
          { stringField: {} },
          { stringField: null },
          {},
        ],
      });
    });
  });

  describe('length', () => {
    class Test {
      @IsString({ minLength: 5, maxLength: 10 })
      stringField!: string;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            stringField: {
              type: 'string',
              minLength: 5,
              maxLength: 10,
            },
          },
          required: ['stringField'],
        },
      });
    });

    it('checks minLength and maxLength', async () => {
      await xpect.inputAccepts(Test, [{ stringField: 'aaaaa' }]);
      await xpect.inputRejects(Test, {
        error: 'stringField must be longer than or equal to 5 characters',
        values: [{ stringField: 'a' }],
      });
      await xpect.inputRejects(Test, {
        error: 'stringField must be shorter than or equal to 10 characters',
        values: [{ stringField: 'a'.repeat(11) }],
      });
      await xpect.inputRejects(Test, {
        error: 'stringField must be a string',
        values: [{ stringField: false }],
      });
    });

    it('allows empty strings if canBeEmpty is set to true', async () => {
      class TestCanBeEmpty {
        @IsString({ canBeEmpty: true, maxLength: 10 })
        stringField!: string;
      }

      await xpect.inputAccepts(TestCanBeEmpty, [{ stringField: '' }]);
    });

    it('does not allows empty strings if canBeEmpty is set to false', async () => {
      class TestCanNotBeEmpty {
        @IsString({ canBeEmpty: false, maxLength: 10 })
        stringField!: string;
      }

      await xpect.inputRejects(TestCanNotBeEmpty, {
        error: 'stringField should not be empty',
        values: [{ stringField: '' }],
      });
    });
  });

  describe('canBeEmpty: false', () => {
    class Test {
      @IsString({ canBeEmpty: false })
      stringField!: string;

      @IsString({ canBeEmpty: false, minLength: 5 })
      longStringField!: string;

      @IsString({ canBeEmpty: false, isArray: true })
      arrayField!: string[];
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            stringField: { type: 'string', minLength: 1 },
            longStringField: { type: 'string', minLength: 5 },
            arrayField: { type: 'array', items: { type: 'string', minLength: 1 } },
          },
          required: ['stringField', 'longStringField', 'arrayField'],
        },
      });
    });
  });

  describe('pattern', () => {
    class Test {
      @IsString({ pattern: { regex: /^a+$/ } })
      stringField!: string;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            stringField: {
              type: 'string',
              pattern: '^a+$',
            },
          },
          required: ['stringField'],
        },
      });
    });

    it('accepts strings with specified pattern and rejects other ones', async () => {
      await xpect.inputAccepts(Test, [{ stringField: 'aaaaa' }]);
      await xpect.inputRejects(Test, {
        error: 'stringField must match /^a+$/ regular expression',
        values: [{ stringField: 'aaab' }],
      });
      await xpect.inputRejects(Test, {
        error: 'stringField must be a string',
        values: [{ stringField: false }],
      });
    });

    it('returns custom message if pattern fails to match', async () => {
      class TestCustomMessage {
        @IsString({
          pattern: { regex: /^a+$/, message: 'stringField must only contain "a" letters' },
        })
        stringField!: string;
      }

      await xpect.inputRejects(TestCustomMessage, {
        error: 'stringField must only contain "a" letters',
        values: [{ stringField: 'aaab' }],
      });
    });
  });

  describe('email', () => {
    class Test {
      @IsString({ isEmail: true })
      stringField!: string;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            stringField: {
              type: 'string',
              format: 'email',
            },
          },
          required: ['stringField'],
        },
      });
    });

    it('accepts email strings and rejects other ones', async () => {
      await xpect.inputAccepts(Test, [{ stringField: 'abc@abc.abc' }]);
      await xpect.inputRejects(Test, {
        error: 'stringField must be an email',
        values: [{ stringField: 'aaab' }],
      });
      await xpect.inputRejects(Test, {
        error: 'stringField must be a string',
        values: [{ stringField: false }],
      });
    });
  });

  describe('array', () => {
    class Test {
      @IsString({ isArray: true })
      stringField!: string[];
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            stringField: {
              type: 'array',
              items: {
                type: 'string',
              },
            },
          },
          required: ['stringField'],
        },
      });
    });

    it('accepts string arrays', async () => {
      await xpect.inputAccepts(Test, [{ stringField: ['a', 'b', 'c'] }, { stringField: [] }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'each value in stringField must be a string',
        values: [{ stringField: true }, { stringField: [1, 2, 3] }],
      });
    });
  });

  describe('array (in query)', () => {
    class Test {
      @IsString({ optional: true, isArray: { force: true } })
      stringField?: string[];
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            stringField: {
              type: 'array',
              items: {
                type: 'string',
              },
            },
          },
        },
      });
    });

    it('accepts string arrays', async () => {
      await xpect.inputAccepts(Test, [{ stringField: ['a', 'b', 'c'] }, { stringField: [] }]);
    });

    it('accepts singular strings and transforms them into arrays', async () => {
      await xpect.inputTransforms(Test, xpect.fromQuery('stringField=a'), { stringField: ['a'] });

      await xpect.inputTransforms(Test, xpect.fromQuery('stringField=bcde'), {
        stringField: ['bcde'],
      });
    });

    it('works with optionals', async () => {
      await xpect.inputAccepts(Test, [{}]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'each value in stringField must be a string',
        values: [{ stringField: true }, { stringField: [1, 2, 3] }],
      });
    });
  });

  describe('date', () => {
    describe('date', () => {
      class Test {
        @IsString({ isDate: { format: 'date' } })
        stringField!: string;
      }

      it('generates correct schema', async () => {
        await xpect.generatesSchema(Test, {
          Test: {
            type: 'object',
            properties: {
              stringField: {
                type: 'string',
                format: 'date',
              },
            },
            required: ['stringField'],
          },
        });
      });

      it('accepts date as YYYY-MM-DD', async () => {
        await xpect.inputAccepts(Test, [
          { stringField: '2020-01-01' },
          { stringField: '2020-02-29' },
        ]);
      });

      test.each([
        ['2020-01-01_not_a_date'],
        ['2020-01-01 01:01:01'],
        ['2020-01-01T01:01:01.000Z'],
        ['2020-02-30'],
        ['2021-02-29'],
        [''],
        ['not_a_date'],
      ])('rejects %s', async (value) => {
        await xpect.inputRejects(Test, {
          error: 'stringField is not formatted as `yyyy-mm-dd` or not a valid Date',
          values: [{ stringField: value }],
        });
      });
    });

    describe('date-time', () => {
      class Test {
        @IsString({ isDate: { format: 'date-time' } })
        stringField!: string;
      }

      it('generates correct schema', async () => {
        await xpect.generatesSchema(Test, {
          Test: {
            type: 'object',
            properties: {
              stringField: {
                type: 'string',
                format: 'date-time',
              },
            },
            required: ['stringField'],
          },
        });
      });

      it('accepts RFC 3339 strings', async () => {
        await xpect.inputAccepts(Test, [
          { stringField: '2020-01-01T00:00:00Z' },
          { stringField: '2020-01-01 00:00:00Z' },
          { stringField: '2020-01-01T00:00:00.000Z' },
          { stringField: '2020-01-01T00:00:00+00:00' },
        ]);
      });

      test.each([
        ['2020'],
        ['2020-01-01'],
        ['2020-01-01 00:00'],
        ['2020-01-01 00:00:00'],
        ['2020-01-01T00:00:00'],
        ['2020-02-30T00:00:00Z'],
        ['2020-01-01 100'],
        ['2020-01-01 00'],
        ['-1'],
        ['1633099642455'],
        ['Fri Oct 01 2021 18:14:15 GMT+0300 (Eastern European Summer Time)'],
        ['2020333'],
        [''],
        ['not_a_date'],
      ])('rejects %s', async (value) => {
        await xpect.inputRejects(Test, {
          error: 'stringField is not in RFC 3339 format.',
          values: [{ stringField: value }],
        });
      });
    });
  });

  describe('custom validator', () => {
    it('does not fail, if validator returns true', async () => {
      class Test {
        @IsString({
          customValidate: {
            validator: () => true,
            message: 'test error message',
          },
        })
        stringField!: string;
      }

      await xpect.inputAccepts(Test, [{ stringField: 'any' }]);
    });

    it('returns message, if validator returns false', async () => {
      class Test {
        @IsString({
          customValidate: {
            validator: () => false,
            message: 'test error message',
          },
        })
        stringField!: string;
      }

      await xpect.inputRejects(Test, {
        error: 'test error message',
        values: [{ stringField: 'any' }],
        schemaAcceptsValidatorRejects: true,
      });
    });

    it('returns custom message, if validator returns false', async () => {
      class Test {
        @IsString({
          customValidate: {
            validator: () => false,
            message: ({ property }) => `${property} is invalid`,
          },
        })
        stringField!: string;
      }

      await xpect.inputRejects(Test, {
        error: 'stringField is invalid',
        values: [{ stringField: 'any' }],
        schemaAcceptsValidatorRejects: true,
      });
    });

    it('works with arrays', async () => {
      class Test {
        @IsString({
          isArray: true,
          customValidate: {
            validator: () => false,
            message: ({ property }) => `each value in ${property} is invalid`,
          },
        })
        stringField!: string[];
      }

      await xpect.inputRejects(Test, {
        error: 'each value in stringField is invalid',
        values: [{ stringField: 'any' }],
      });
    });
  });
});
