import { describe, it } from 'vitest';

import * as xpect from '../../tests/helpers';
import { IsConstant } from '../nestjs-swagger-dto';

describe('IsConstant', () => {
  describe('single', () => {
    class Test {
      @IsConstant({ value: 123 })
      constantField!: 123;
    }

    it('accepts specified constant', async () => {
      await xpect.inputAccepts(Test, [{ constantField: 123 }]);
    });

    it('accepts specified constant', async () => {
      class Test {
        @IsConstant({ value: [1, 2, 3] })
        constantField!: [1, 2, 3];
      }

      await xpect.inputRejects(Test, {
        error: 'constantField must be equal to 1, 2, 3',
        values: [{ constantField: [1, 2, 3] }],
      });
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'constantField must be equal to 123',
        values: [
          { constantField: 'true' },
          { constantField: 'false' },
          { constantField: 124 },
          { constantField: [] },
          { constantField: {} },
          { constantField: null },
          {},
        ],
      });
    });
  });

  describe('boolean', () => {
    class Test {
      @IsConstant({ value: true })
      constantField!: true;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: { constantField: { type: 'boolean', enum: [true] } },
          required: ['constantField'],
        },
      });
    });
  });

  describe('nullable', () => {
    class Test {
      @IsConstant({ value: 'abc', nullable: true })
      constantField!: 'abc' | null;
    }

    it('generates a schema that allows null', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            constantField: { type: 'string', enum: ['abc', null], nullable: true },
          },
          required: ['constantField'],
        },
      });
    });

    it('accepts specified constant and null', async () => {
      await xpect.inputAccepts(Test, [{ constantField: 'abc' }, { constantField: null }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'constantField must be equal to abc',
        values: [{ constantField: 'abcd' }, { constantField: [] }, {}],
      });
    });
  });

  describe('array', () => {
    class Test {
      @IsConstant({ value: 1, isArray: { length: 3 } })
      constantField!: [1, 1, 1];
    }

    it('accepts specified constant array', async () => {
      await xpect.inputAccepts(Test, [{ constantField: [1, 1, 1] }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'constantField must contain at least 3 elements',
        values: [{ constantField: [1] }],
      });
      await xpect.inputRejects(Test, {
        error: 'each value in constantField must be equal to 1',
        values: [
          { constantField: ['1'] },
          { constantField: ['1', '1', '1'] },
          { constantField: [1, 2, 3] },
          { constantField: [2, 2, 2] },
        ],
      });
    });
  });
});
