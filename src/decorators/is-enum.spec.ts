import { Controller, Get, Query } from '@nestjs/common';
import { describe, expect, it } from 'vitest';

import * as xpect from '../../tests/helpers';
import { IsEnum } from '../nestjs-swagger-dto';

describe('IsEnum', () => {
  describe('array enum', () => {
    class Test {
      @IsEnum({ enum: { OneOrTwo: [1, 2] } })
      enumField!: 1 | 2;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        OneOrTwo: {
          enum: [1, 2],
          type: 'number',
        },
        Test: {
          type: 'object',
          properties: {
            enumField: {
              allOf: [{ $ref: '#/components/schemas/OneOrTwo' }],
            },
          },
          required: ['enumField'],
        },
      });
    });

    it('accepts specified enum', async () => {
      await xpect.inputAccepts(Test, [{ enumField: 1 }, { enumField: 2 }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'enumField must be one of the following values: 1, 2',
        values: [
          { enumField: 'true' },
          { enumField: 'false' },
          { enumField: 0 },
          { enumField: [] },
          { enumField: {} },
          { enumField: null },
          {},
        ],
      });
    });
  });

  describe('object enum', () => {
    enum Enum {
      On = 'On',
      Off = 'Off',
    }

    class Test {
      @IsEnum({ enum: { Enum } })
      enumField!: Enum;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Enum: {
          enum: ['On', 'Off'],
          type: 'string',
        },
        Test: {
          type: 'object',
          properties: {
            enumField: {
              allOf: [{ $ref: '#/components/schemas/Enum' }],
            },
          },
          required: ['enumField'],
        },
      });
    });

    it('accepts specified enum', async () => {
      await xpect.inputAccepts(Test, [{ enumField: Enum.On }, { enumField: Enum.Off }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'enumField must be one of the following values: On, Off',
        values: [
          { enumField: true },
          { enumField: 'abc' },
          { enumField: 0 },
          { enumField: [] },
          { enumField: {} },
          { enumField: null },
          {},
        ],
      });
    });
  });

  describe('nullable', () => {
    enum Enum {
      On = 'On',
      Off = 'Off',
    }

    class Test {
      @IsEnum({ enum: { Enum }, nullable: true })
      nullableField!: Enum | null;

      @IsEnum({ enum: { Enum } })
      requiredField!: Enum;
    }

    it('generates a schema that allows null', async () => {
      await xpect.generatesSchema(Test, {
        Enum: { enum: ['On', 'Off'], type: 'string' },
        // only exists to register `Enum`
        __Enum: {
          type: 'object',
          description: 'Not used by the API, only here to define the `Enum` enum.',
          properties: { value: { allOf: [{ $ref: '#/components/schemas/Enum' }] } },
          required: ['value'],
        },
        Test: {
          type: 'object',
          properties: {
            nullableField: {
              anyOf: [
                { $ref: '#/components/schemas/Enum' },
                { type: 'string', nullable: true, enum: [null] },
              ],
            },
            requiredField: { allOf: [{ $ref: '#/components/schemas/Enum' }] },
          },
          required: ['nullableField', 'requiredField'],
        },
      });
    });

    it('accepts specified enum and null', async () => {
      await xpect.inputAccepts(Test, [
        { nullableField: Enum.On, requiredField: Enum.On },
        { nullableField: null, requiredField: Enum.On },
      ]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'nullableField must be one of the following values: On, Off',
        values: [
          { nullableField: 'abc', requiredField: 'On' },
          { nullableField: [], requiredField: 'On' },
          { requiredField: 'On' },
        ],
      });
      await xpect.inputRejects(Test, {
        error: 'requiredField must be one of the following values: On, Off',
        values: [{ nullableField: null, requiredField: null }],
      });
    });
  });

  describe('nullable numeric enum used by multiple fields', () => {
    class Test {
      @IsEnum({ enum: { OneOrTwo: [1, 2] }, nullable: true, description: 'first' })
      first!: 1 | 2 | null;

      @IsEnum({ enum: { OneOrTwo: [1, 2] }, nullable: true, description: 'second' })
      second!: 1 | 2 | null;
    }

    const anyOf = [
      { $ref: '#/components/schemas/OneOrTwo' },
      { type: 'number', nullable: true, enum: [null] },
    ];

    it('generates a schema with a single named enum', async () => {
      await xpect.generatesSchema(Test, {
        OneOrTwo: { enum: [1, 2], type: 'number' },
        __OneOrTwo: {
          type: 'object',
          description: 'Not used by the API, only here to define the `OneOrTwo` enum.',
          properties: { value: { allOf: [{ $ref: '#/components/schemas/OneOrTwo' }] } },
          required: ['value'],
        },
        Test: {
          type: 'object',
          properties: {
            first: { anyOf, description: 'first' },
            second: { anyOf, description: 'second' },
          },
          required: ['first', 'second'],
        },
      });
    });

    it('accepts values and null', async () => {
      await xpect.inputAccepts(Test, [
        { first: 1, second: 2 },
        { first: null, second: null },
      ]);
    });

    it('generates correct schema when used in @Query', async () => {
      @Controller('x')
      class AppController {
        @Get()
        someEndpoint(@Query() {}: Test) {}
      }

      const spec = await xpect.generateSpec([AppController]);

      expect(spec.paths['/x'].get!.parameters).toStrictEqual(
        ['first', 'second'].map((name) => ({
          in: 'query',
          name,
          required: true,
          description: name,
          schema: { type: 'number', anyOf },
        })),
      );
    });
  });

  describe('numeric TypeScript enum', () => {
    enum OneOrTwo {
      One = 1,
      Two = 2,
    }

    class Test {
      @IsEnum({ enum: { OneOrTwo } })
      enumField!: OneOrTwo;
    }

    it('generates a schema without the member names', async () => {
      await xpect.generatesSchema(Test, {
        OneOrTwo: { enum: [1, 2], type: 'number' },
        Test: {
          type: 'object',
          properties: { enumField: { allOf: [{ $ref: '#/components/schemas/OneOrTwo' }] } },
          required: ['enumField'],
        },
      });
    });

    it('accepts values and rejects member names', async () => {
      await xpect.inputAccepts(Test, [{ enumField: OneOrTwo.One }, { enumField: OneOrTwo.Two }]);
      await xpect.inputRejects(Test, {
        error: 'enumField must be one of the following values: 1, 2',
        values: [{ enumField: 'One' }, { enumField: '1' }],
      });
    });
  });

  describe('enums as arrays', () => {
    class Test {
      @IsEnum({ enum: { Words: ['one', 'two'] } })
      word!: string;

      // looks like the reverse mapping of a TypeScript enum, if treated as an object
      @IsEnum({ enum: { Bits: [1, 0] } })
      bit!: number;
    }

    it('keeps all the values', async () => {
      await xpect.inputAccepts(Test, [
        { word: 'one', bit: 1 },
        { word: 'two', bit: 0 },
      ]);
    });
  });

  describe('enum name validation', () => {
    it('throws if enum name cannot be extracted', () => {
      expect(() => IsEnum({ enum: {} })).toThrow(
        new Error('EnumOptions object should have exactly one key'),
      );
      expect(() => IsEnum({ enum: { a: [1, 2, 3], b: [3, 4, 5] } })).toThrow(
        new Error('EnumOptions object should have exactly one key'),
      );
    });
  });

  describe('array of enums', () => {
    const AOrB = ['a', 'b'];

    class Test {
      @IsEnum({ enum: { AOrB }, isArray: true })
      enumField!: ('a' | 'b')[];
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        AOrB: {
          enum: ['a', 'b'],
          type: 'string',
        },
        Test: {
          type: 'object',
          properties: {
            enumField: {
              type: 'array',
              items: {
                $ref: '#/components/schemas/AOrB',
              },
            },
          },
          required: ['enumField'],
        },
      });
    });

    it('generates correct schema including minLength and maxLength when used in @Query', async () => {
      enum Flag {
        On = 'On',
        Off = 'Off',
      }

      class TestQuery {
        @IsEnum({
          enum: { Flag },
          isArray: { minLength: 1, maxLength: 2, force: true },
          optional: true,
        })
        enumField?: Flag;
      }

      @Controller('x')
      class AppController {
        @Get()
        someEndpoint(@Query() {}: TestQuery) {}
      }

      const spec = await xpect.generateSpec([AppController]);

      expect(spec.paths['/x'].get).toStrictEqual({
        operationId: 'AppController_someEndpoint',
        parameters: [
          {
            in: 'query',
            name: 'enumField',
            required: false,
            schema: {
              items: { $ref: '#/components/schemas/Flag' },
              maxItems: 2,
              minItems: 1,
              type: 'array',
            },
          },
        ],
        responses: { '200': { description: '' } },
        tags: ['App'],
      });
    });

    it('registers the named enum and keeps the description when `force` is used', async () => {
      class TestQuery {
        @IsEnum({ enum: { AOrB }, isArray: { force: true }, description: 'a or b' })
        enumField!: ('a' | 'b')[];
      }

      await xpect.generatesSchema(TestQuery, {
        AOrB: { enum: ['a', 'b'], type: 'string', description: 'a or b' },
        TestQuery: {
          type: 'object',
          properties: {
            enumField: {
              type: 'array',
              items: { $ref: '#/components/schemas/AOrB' },
              description: 'a or b',
            },
          },
          required: ['enumField'],
        },
      });
    });

    it('accepts enum arrays', async () => {
      await xpect.inputAccepts(Test, [{ enumField: ['a', 'b'] }, { enumField: [] }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'each value in enumField must be one of the following values: a, b',
        values: [{ enumField: true }, { enumField: ['a', 'b', 'c'] }],
      });
    });
  });
});
