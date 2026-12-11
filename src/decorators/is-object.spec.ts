import { describe, it } from 'vitest';

import * as xpect from '../../tests/helpers';
import { IsObject } from '../nestjs-swagger-dto';

describe('IsObject', () => {
  describe('single', () => {
    class Test {
      @IsObject()
      objectField!: Record<string, unknown>;
    }

    it('accepts objects', async () => {
      await xpect.inputAccepts(Test, [{ objectField: { a: 1 } }, { objectField: {} }]);
    });

    it('transforms objects', async () => {
      await xpect.outputs(Test, { objectField: { a: 1 }, b: 2 } as never, {
        objectField: { a: 1 },
      });
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'objectField must be an object',
        values: [
          { objectField: 'abc' },
          { objectField: false },
          { objectField: [] },
          { objectField: 0 },
          { objectField: null },
          {},
        ],
      });
    });
  });

  describe('properties', () => {
    it('checks minProperties', async () => {
      class Test {
        @IsObject({ minProperties: 3 })
        objectField!: Record<string, unknown>;
      }

      await xpect.inputAccepts(Test, [{ objectField: { a: 1, b: 2, c: 3 } }]);
      await xpect.inputRejects(Test, {
        error: 'objectField must have at least 3 properties',
        values: [{ objectField: { a: 1 } }],
      });
      await xpect.inputRejects(Test, {
        error: 'objectField must be an object',
        values: [{ objectField: false }, { objectField: undefined }, { objectField: null }],
      });
    });

    it('checks maxProperties', async () => {
      class Test {
        @IsObject({ maxProperties: 1 })
        objectField!: Record<string, unknown>;
      }

      await xpect.inputAccepts(Test, [{ objectField: { a: 1 } }]);
      await xpect.inputRejects(Test, {
        error: 'objectField must have at most 1 properties',
        values: [{ objectField: { a: 1, b: 2 } }],
      });
      await xpect.inputRejects(Test, {
        error: 'objectField must be an object',
        values: [{ objectField: false }, { objectField: undefined }, { objectField: null }],
      });
    });

    it('works with minProperties && nullable', async () => {
      class Test {
        @IsObject({ minProperties: 1, nullable: true })
        objectField!: Record<string, unknown> | null;
      }

      await xpect.inputAccepts(Test, [{ objectField: { a: 1 } }]);
      await xpect.inputRejects(Test, {
        error: 'objectField must be an object',
        values: [{ objectField: undefined }],
      });
      await xpect.inputAccepts(Test, [{ objectField: null }]);
    });

    it('works with minProperties && optional', async () => {
      class Test {
        @IsObject({ minProperties: 1, optional: true })
        objectField?: Record<string, unknown>;
      }

      await xpect.inputAccepts(Test, [{ objectField: { a: 1 } }]);
      await xpect.inputTransforms(Test, { objectField: undefined }, {});
      await xpect.inputRejects(Test, {
        error: 'objectField must be an object',
        values: [{ objectField: null }],
      });
    });

    it('works with maxProperties && nullable', async () => {
      class Test {
        @IsObject({ maxProperties: 1, nullable: true })
        objectField!: Record<string, unknown> | null;
      }

      await xpect.inputAccepts(Test, [{ objectField: { a: 1 } }]);
      await xpect.inputRejects(Test, {
        error: 'objectField must be an object',
        values: [{ objectField: undefined }],
      });
      await xpect.inputAccepts(Test, [{ objectField: null }]);
    });

    it('works with maxProperties && optional', async () => {
      class Test {
        @IsObject({ maxProperties: 1, optional: true })
        objectField?: Record<string, unknown>;
      }

      await xpect.inputAccepts(Test, [{ objectField: { a: 1 } }]);
      await xpect.inputTransforms(Test, { objectField: undefined }, {});
      await xpect.inputRejects(Test, {
        error: 'objectField must be an object',
        values: [{ objectField: null }],
      });
    });
  });

  describe('array', () => {
    class Test {
      @IsObject({ isArray: true })
      objectField!: Record<string, unknown>[];
    }

    it('accepts object arrays', async () => {
      await xpect.inputAccepts(Test, [
        { objectField: [{ a: 1 }, { b: 2 }, { c: 3 }] },
        { objectField: [] },
      ]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'each value in objectField must be an object',
        values: [{ objectField: true }, { objectField: ['a', 'b', 'c'] }],
      });
    });
  });
});
