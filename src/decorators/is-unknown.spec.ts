import { describe, it } from 'vitest';

import * as xpect from '../../tests/helpers';
import { IsUnknown } from '../nestjs-swagger-dto';

describe('IsUnknown', () => {
  describe('single (required, non nullable)', () => {
    class Test {
      @IsUnknown()
      unknownField!: unknown;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            unknownField: {
              oneOf: [
                { type: 'string' },
                { type: 'number' },
                { type: 'boolean' },
                { type: 'array' },
                { type: 'object' },
              ],
            },
          },
          required: ['unknownField'],
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, { unknownField: true }, { unknownField: true });
    });

    it('accepts anything except null and undefined', async () => {
      await xpect.inputAccepts(Test, [
        { unknownField: false },
        { unknownField: 123 },
        { unknownField: 'abc' },
        { unknownField: [] },
        { unknownField: {} },
      ]);
    });

    it('rejects null and undefined', async () => {
      await xpect.inputRejects(Test, {
        error: 'unknownField should not be null or undefined',
        values: [{ unknownField: null }, {}],
      });
    });
  });

  describe('single (required, nullable)', () => {
    class Test {
      @IsUnknown({ nullable: true })
      unknownField!: unknown;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            unknownField: {
              anyOf: [{}],
            },
          },
          required: ['unknownField'],
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, { unknownField: true }, { unknownField: true });
    });

    it('accepts anything except undefined', async () => {
      await xpect.inputAccepts(Test, [
        { unknownField: false },
        { unknownField: 123 },
        { unknownField: 'abc' },
        { unknownField: [] },
        { unknownField: {} },
        { unknownField: null },
      ]);
    });

    it('rejects undefined', async () => {
      await xpect.inputRejects(Test, {
        error: 'unknownField should not be null or undefined',
        values: [{}],
      });
    });
  });

  describe('single (optional, nullable)', () => {
    class Test {
      @IsUnknown({ nullable: true, optional: true })
      unknownField?: unknown;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            unknownField: {
              anyOf: [{}],
            },
          },
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, { unknownField: true }, { unknownField: true });
    });

    it('accepts anything', async () => {
      await xpect.inputAccepts(Test, [
        { unknownField: false },
        { unknownField: 123 },
        { unknownField: 'abc' },
        { unknownField: [] },
        { unknownField: {} },
        { unknownField: null },
      ]);
      await xpect.inputTransforms(Test, { unknownField: undefined }, {});
    });
  });
});
