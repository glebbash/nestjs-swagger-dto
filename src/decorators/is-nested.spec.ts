import { describe, it } from 'vitest';

import * as xpect from '../../tests/helpers';
import { IsNested, IsNumber } from '../nestjs-swagger-dto';

describe('IsNested', () => {
  describe('single', () => {
    class Nested {
      @IsNumber()
      numberField!: number;
    }

    class Test {
      @IsNested({ type: Nested })
      nestedField!: Nested;
    }

    it('accepts nested object fields', async () => {
      await xpect.inputTransforms(
        Test,
        { nestedField: { numberField: 1 } },
        { nestedField: xpect.make(Nested, { numberField: 1 }) },
      );
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'numberField must be a number conforming to the specified constraints',
        values: [{ nestedField: { numberField: 'abc' } }],
      });

      await xpect.inputRejects(Test, {
        error: 'nested property nestedField must be an object',
        values: [
          { nestedField: 'abc' },
          { nestedField: false },
          { nestedField: [] },
          { nestedField: 0 },
          { nestedField: null },
          {},
        ],
      });
    });
  });

  describe('nullable', () => {
    class Nested {
      @IsNumber()
      numberField!: number;
    }

    class Test {
      @IsNested({ type: Nested, nullable: true })
      nestedField!: Nested | null;
    }

    class Tree {
      @IsNested({ type: Tree, nullable: true })
      parent!: Tree | null;
    }

    it('generates a schema that allows null', async () => {
      await xpect.generatesSchema(Test, {
        Nested: {
          type: 'object',
          properties: { numberField: { type: 'number' } },
          required: ['numberField'],
        },
        Test: {
          type: 'object',
          properties: {
            nestedField: {
              anyOf: [
                { $ref: '#/components/schemas/Nested' },
                { type: 'object', nullable: true, enum: [null] },
              ],
            },
          },
          required: ['nestedField'],
        },
      });
    });

    it('works with self-referencing classes', async () => {
      await xpect.generatesSchema(Tree, {
        Tree: {
          type: 'object',
          properties: {
            parent: {
              anyOf: [
                { $ref: '#/components/schemas/Tree' },
                { type: 'object', nullable: true, enum: [null] },
              ],
            },
          },
          required: ['parent'],
        },
      });
    });

    it('accepts null', async () => {
      await xpect.inputAccepts(Test, [{ nestedField: null }]);
    });
  });

  describe('array', () => {
    class Nested {
      @IsNumber()
      numberField!: number;
    }

    class Test {
      @IsNested({ type: Nested, isArray: true })
      nestedField!: Nested[];
    }

    it('transforms nested object arrays', async () => {
      await xpect.outputs(
        Test,
        {
          nestedField: [
            xpect.make(Nested, { numberField: 1 }),
            xpect.make(Nested, { numberField: 2 }),
            xpect.make(Nested, { numberField: 3 }),
          ],
        },
        {
          nestedField: [{ numberField: 1 }, { numberField: 2 }, { numberField: 3 }],
        },
      );
    });

    it('accepts nested object arrays', async () => {
      await xpect.inputTransforms(
        Test,
        {
          nestedField: [{ numberField: 1 }, { numberField: 2 }, { numberField: 3 }],
        },
        {
          nestedField: [
            xpect.make(Nested, { numberField: 1 }),
            xpect.make(Nested, { numberField: 2 }),
            xpect.make(Nested, { numberField: 3 }),
          ],
        },
      );
      await xpect.inputAccepts(Test, [{ nestedField: [] }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'property a should not exist',
        values: [
          {
            nestedField: [{ a: 1 }, { b: 2 }, { c: 3 }],
          },
        ],
      });
      await xpect.inputRejects(Test, {
        error: 'nestedField must be an array',
        values: [{ nestedField: true }],
      });
      await xpect.inputRejects(Test, {
        error: 'nested property nestedField must only contain objects',
        values: [{ nestedField: [[]] }, { nestedField: ['a', 'b', 'c'] }],
      });
    });
  });
});
