import { describe, it } from 'vitest';

import * as xpect from '../../tests/helpers';
import { IsNumber } from '../nestjs-swagger-dto';

describe('IsNumber', () => {
  describe('single', () => {
    class Test {
      @IsNumber()
      numberField!: number;
    }

    it('accepts numbers', async () => {
      await xpect.inputAccepts(Test, [{ numberField: 1 }, { numberField: 1.1 }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'numberField must be a number conforming to the specified constraints',
        values: [
          { numberField: 'true' },
          { numberField: 'false' },
          { numberField: '10' },
          { numberField: [] },
          { numberField: {} },
          { numberField: null },
          {},
        ],
      });
    });
  });

  describe('bounds', () => {
    it('checks minimum', async () => {
      class Test {
        @IsNumber({ min: 5 })
        numberField!: number;
      }

      await xpect.inputAccepts(Test, [{ numberField: 10 }]);
      await xpect.inputRejects(Test, {
        error: 'numberField must not be less than 5',
        values: [{ numberField: 1 }],
      });
      await xpect.inputRejects(Test, {
        error: 'numberField must be a number conforming to the specified constraints',
        values: [{ numberField: false }],
      });
    });

    it('checks maximum', async () => {
      class Test {
        @IsNumber({ max: 10 })
        numberField!: number;
      }

      await xpect.inputAccepts(Test, [{ numberField: 5 }]);
      await xpect.inputRejects(Test, {
        error: 'numberField must not be greater than 10',
        values: [{ numberField: 11 }],
      });
      await xpect.inputRejects(Test, {
        error: 'numberField must be a number conforming to the specified constraints',
        values: [{ numberField: false }],
      });
    });

    it('checks minimum and maximum', async () => {
      class Test {
        @IsNumber({ min: 5, max: 10 })
        numberField!: number;
      }

      await xpect.inputAccepts(Test, [{ numberField: 5 }]);
      await xpect.inputRejects(Test, {
        error: 'numberField must not be less than 5',
        values: [{ numberField: 1 }],
      });
      await xpect.inputRejects(Test, {
        error: 'numberField must not be greater than 10',
        values: [{ numberField: 11 }],
      });
      await xpect.inputRejects(Test, {
        error: 'numberField must be a number conforming to the specified constraints',
        values: [{ numberField: false }],
      });
    });
  });

  describe('stringified', () => {
    class Test {
      @IsNumber({ stringified: true })
      numberField!: number;
    }

    it('accepts number strings and numbers', async () => {
      await xpect.inputTransforms(Test, xpect.fromQuery('numberField=10'), { numberField: 10 });
      await xpect.inputTransforms(Test, xpect.fromQuery('numberField=-10.5'), {
        numberField: -10.5,
      });
      await xpect.inputAccepts(Test, [{ numberField: 10 }, { numberField: -10.5 }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'numberField must be a number conforming to the specified constraints',
        values: [
          { numberField: 'true' },
          { numberField: 'false' },
          { numberField: '1 ' },
          { numberField: ' 1' },
          { numberField: [] },
          { numberField: {} },
          { numberField: null },
          {},
        ],
      });
    });
  });

  describe('integer', () => {
    class Test {
      @IsNumber({ type: 'integer', format: 'int32' })
      integerField!: number;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            integerField: {
              type: 'integer',
              format: 'int32',
            },
          },
          required: ['integerField'],
        },
      });
    });

    it('transforms to plain without converting floats to ints', async () => {
      await xpect.outputs(
        Test,
        { integerField: 10.5 },
        { integerField: 10.5 },
        { schemaRejectsOutput: true },
      );
    });

    it('accepts integers', async () => {
      await xpect.inputAccepts(Test, [{ integerField: 10 }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'integerField must be a number conforming to the specified constraints',
        values: [
          { integerField: 10.5 },
          { integerField: 'true' },
          { integerField: 'false' },
          { integerField: [] },
          { integerField: {} },
          { integerField: null },
          {},
        ],
      });
    });
  });

  describe('default and stringified', () => {
    class Test {
      @IsNumber({ optional: true, stringified: true, default: 25 })
      numberField?: number;
    }

    it('returns specified defaults and parses stringified fields', async () => {
      await xpect.inputTransforms(Test, xpect.fromQuery('numberField=1'), { numberField: 1 });
      await xpect.inputTransforms(Test, {}, { numberField: 25 });
    });
  });

  describe('default stringified min', () => {
    class Test {
      @IsNumber({ stringified: true, optional: true, default: 200, min: 0 })
      numberField?: number;
    }

    it('returns specified defaults and parses stringified fields', async () => {
      await xpect.inputTransforms(Test, xpect.fromQuery('numberField=2'), { numberField: 2 });
    });
    it('returns specified defaults and parses stringified fields', async () => {
      await xpect.inputAccepts(Test, [{ numberField: 2 }]);
    });
  });

  describe('array', () => {
    class Test {
      @IsNumber({ isArray: true })
      numberField!: number[];
    }

    it('accepts number arrays', async () => {
      await xpect.inputAccepts(Test, [{ numberField: [1, 2, 3] }, { numberField: [] }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'each value in numberField must be a number conforming to the specified constraints',
        values: [{ numberField: true }, { numberField: ['a', 'b', 'c'] }],
      });
    });
  });
});
