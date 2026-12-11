import { Controller, Get, INestApplication, Module } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { IsBoolean, IsNumber, IsString, TypedHeaders } from '../nestjs-swagger-dto';

export class TestHeaders {
  @IsString({
    name: 'country-code',
    maxLength: 2,
    minLength: 2,
    example: 'US',
  })
  countryCode!: string;

  @IsString({
    isDate: { format: 'date-time' },
    name: 'timestamp',
  })
  timestamp!: string;
}

export class TestStringifiedHeaders {
  @IsNumber({ name: 'api-version', stringified: true })
  apiVersion!: number;

  @IsBoolean({ name: 'dry-run', stringified: true })
  dryRun!: boolean;
}

@Controller({ path: 'test', version: '1' })
export class TestController {
  @Get()
  async test(@TypedHeaders() headers: TestHeaders): Promise<string> {
    return headers.countryCode;
  }

  @Get('stringified')
  async stringified(@TypedHeaders() { apiVersion, dryRun }: TestStringifiedHeaders) {
    return { apiVersion, dryRun };
  }
}

describe('TypedHeaders decorator', () => {
  let app: INestApplication;
  let url: string;

  beforeAll(async () => {
    @Module({ controllers: [TestController] })
    class AppModule {}

    app = await NestFactory.create(AppModule, { logger: false });
    await app.listen(0, '127.0.0.1');
    url = `${await app.getUrl()}/test`;
  });

  afterAll(() => app.close());

  it('creates class with transformed properties', async () => {
    const response = await fetch(url, {
      headers: {
        'Country-Code': 'US',
        Timestamp: '2011-12-01T00:00:00.000Z',
      },
    });

    expect(response.status).toBe(200);
    expect(await response.text()).toBe('US'); // Country code
  });

  it('uses decorators to validate headers', async () => {
    const response = await fetch(url, { headers: { 'Country-Code': 'USA' } });

    expect(response.status).toBe(400);
    expect(await response.json()).toStrictEqual({
      statusCode: 400,
      message: [
        'countryCode must be shorter than or equal to 2 characters',
        'timestamp must be a string',
        'timestamp is not in RFC 3339 format.',
      ],
      error: 'Bad Request',
    });
  });

  it('converts stringified headers', async () => {
    const response = await fetch(`${url}/stringified`, {
      headers: { 'Api-Version': '2', 'Dry-Run': 'false' },
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toStrictEqual({ apiVersion: 2, dryRun: false });
  });

  it('rejects stringified headers that can not be converted', async () => {
    const response = await fetch(`${url}/stringified`, {
      headers: { 'Api-Version': 'two', 'Dry-Run': 'no' },
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toStrictEqual({
      statusCode: 400,
      message: [
        'apiVersion must be a number conforming to the specified constraints',
        'dryRun must be a boolean value',
      ],
      error: 'Bad Request',
    });
  });

  it('fails when emitDecoratorMetadata is disabled', async () => {
    expect(() => {
      vi.spyOn(Reflect, 'getOwnMetadata').mockReturnValue(undefined);

      @Controller({ path: 'test', version: '1' })
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      class TestControllerWithoutEmitDecoratorMetadata {
        @Get()
        async test(@TypedHeaders() headers: TestHeaders): Promise<string> {
          return headers.countryCode;
        }
      }
    }).toThrow(
      new Error(
        'Type metadata not found. See https://www.typescriptlang.org/docs/handbook/decorators.html#metadata',
      ),
    );
  });
});
