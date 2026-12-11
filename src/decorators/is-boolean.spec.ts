import { describe, it } from 'vitest';

import * as xpect from '../../tests/helpers';
import { IsBoolean } from '../nestjs-swagger-dto';

describe('IsBoolean', () => {
  describe('normal', () => {
    class Test {
      @IsBoolean()
      booleanField!: boolean;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            booleanField: {
              type: 'boolean',
            },
          },
          required: ['booleanField'],
        },
      });
    });

    it('accepts booleans', async () => {
      await xpect.inputAccepts(Test, [{ booleanField: true }, { booleanField: false }]);
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, { booleanField: true }, { booleanField: true });
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'booleanField must be a boolean value',
        values: [
          { booleanField: 'true' },
          { booleanField: 'false' },
          { booleanField: 'abc' },
          { booleanField: 0 },
          { booleanField: [] },
          { booleanField: {} },
          { booleanField: null },
          {},
        ],
      });
    });
  });

  describe('stringified', () => {
    class Test {
      @IsBoolean({ stringified: true })
      booleanField!: boolean;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            booleanField: {
              type: 'boolean',
            },
          },
          required: ['booleanField'],
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, { booleanField: true }, { booleanField: true });
    });

    it('accepts boolean strings and booleans', async () => {
      await xpect.inputTransforms(Test, xpect.fromQuery('booleanField=true'), {
        booleanField: true,
      });
      await xpect.inputTransforms(Test, xpect.fromQuery('booleanField=false'), {
        booleanField: false,
      });
      await xpect.inputAccepts(Test, [{ booleanField: true }, { booleanField: false }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'booleanField must be a boolean value',
        values: [
          { booleanField: 'True' },
          { booleanField: 'False' },
          { booleanField: 'true ' },
          { booleanField: ' false' },
          { booleanField: 'abc' },
          { booleanField: 0 },
          { booleanField: [] },
          { booleanField: {} },
          { booleanField: null },
          {},
        ],
      });
    });
  });

  describe('stringified and optional', () => {
    class Test {
      @IsBoolean({ stringified: true, optional: true })
      booleanField?: boolean;
    }

    it('transforms to plain', async () => {
      await xpect.outputs(Test, {}, {});
    });

    it('accepts undefined value', async () => {
      await xpect.inputAccepts(Test, [{}]);
    });
  });
});
