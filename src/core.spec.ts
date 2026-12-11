import { IsBoolean } from 'class-validator';
import { describe, expect, it } from 'vitest';

import * as xpect from '../tests/helpers';
import { compose, PropertyOptions } from './core';

describe('core options', () => {
  const DtoDecorator = ({
    meta,
    ...base
  }: PropertyOptions<boolean, { meta?: string }>): PropertyDecorator =>
    compose(
      { type: 'boolean' },
      base,
      IsBoolean({ each: !!base.isArray }),
      Reflect.metadata('meta', meta),
    );

  describe('support for custom options', () => {
    class Test {
      @DtoDecorator({ meta: 'hello' })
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

    it('applies property decorator correctly', async () => {
      const testInstance = new Test();

      expect(Reflect.getMetadata('meta', testInstance, 'booleanField')).toBe('hello');
    });
  });

  describe('description and depreacted properties', () => {
    class Test {
      @DtoDecorator({
        description: 'Deprecated. Just a normal boolean field',
        deprecated: true,
      })
      booleanField!: boolean;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            booleanField: {
              type: 'boolean',
              description: 'Deprecated. Just a normal boolean field',
              deprecated: true,
            },
          },
          required: ['booleanField'],
        },
      });
    });
  });

  describe('optional', () => {
    class Test {
      @DtoDecorator({ optional: true, meta: 'hello' })
      booleanField?: boolean;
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
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, {}, {});
    });

    it('accepts value and undefined', async () => {
      await xpect.inputAccepts(Test, [{ booleanField: true }, { booleanField: false }, {}]);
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
        ],
      });
    });
  });

  describe('default', () => {
    class Test {
      @DtoDecorator({ optional: true, default: false })
      booleanField?: boolean;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            booleanField: {
              type: 'boolean',
              default: false,
            },
          },
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, {}, { booleanField: false });
    });

    it('returns specified defaults if value is undefined', async () => {
      await xpect.inputAccepts(Test, [{ booleanField: true }, { booleanField: false }]);
      await xpect.inputTransforms(Test, {}, { booleanField: false });
    });
  });

  describe('nullable', () => {
    class Test {
      @DtoDecorator({ nullable: true })
      booleanField!: boolean | null;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            booleanField: {
              type: 'boolean',
              nullable: true,
            },
          },
          required: ['booleanField'],
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, { booleanField: null }, { booleanField: null });
    });

    it('accepts value and null', async () => {
      await xpect.inputAccepts(Test, [
        { booleanField: true },
        { booleanField: false },
        { booleanField: null },
      ]);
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
          {},
        ],
      });
    });
  });

  describe('optional and nullable', () => {
    class Test {
      @DtoDecorator({ optional: true, nullable: true })
      booleanField?: boolean | null;
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            booleanField: {
              type: 'boolean',
              nullable: true,
            },
          },
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, { booleanField: null }, { booleanField: null });

      await xpect.outputs(Test, {}, {});
    });

    it('accepts value, null and undefined', async () => {
      await xpect.inputAccepts(Test, [
        { booleanField: true },
        { booleanField: false },
        { booleanField: null },
        {},
      ]);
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
        ],
      });
    });
  });

  describe('array', () => {
    class Test {
      @DtoDecorator({ isArray: true })
      booleanField!: boolean[];
    }

    it('generates correct schema', async () => {
      await xpect.generatesSchema(Test, {
        Test: {
          type: 'object',
          properties: {
            booleanField: {
              type: 'array',
              items: {
                type: 'boolean',
              },
            },
          },
          required: ['booleanField'],
        },
      });
    });

    it('transforms to plain', async () => {
      await xpect.outputs(Test, { booleanField: [true, false] }, { booleanField: [true, false] });
    });

    it('accepts value arrays', async () => {
      await xpect.inputAccepts(Test, [{ booleanField: [true, false] }, { booleanField: [] }]);
    });

    it('rejects everything else', async () => {
      await xpect.inputRejects(Test, {
        error: 'booleanField must be an array',
        values: [{ booleanField: true }],
      });
      await xpect.inputRejects(Test, {
        error: 'each value in booleanField must be a boolean value',
        values: [{ booleanField: [1, 2, 3] }],
      });
    });
  });
});
