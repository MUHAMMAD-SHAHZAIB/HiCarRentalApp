import { BadRequestException } from '@nestjs/common';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsString,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { createGlobalValidationPipe } from './validation.pipe.js';

class NestedAddressDto {
  @IsString()
  @MinLength(2)
  city!: string;
}

class NestedItemDto {
  @IsString()
  @MinLength(2)
  label!: string;
}

class ComplexTestDto {
  @IsString()
  @MinLength(3)
  name!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  seats!: number;

  @ValidateNested()
  @Type(() => NestedAddressDto)
  address!: NestedAddressDto;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NestedItemDto)
  items!: NestedItemDto[];
}

class StrictBooleanDto {
  @IsInt()
  count!: number;
}

async function catchValidationResponse(
  pipe: ReturnType<typeof createGlobalValidationPipe>,
  value: unknown,
  metatype: new () => unknown,
): Promise<Record<string, unknown>> {
  try {
    await pipe.transform(value, { type: 'body', metatype });
    throw new Error('Expected BadRequestException');
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    return (error as BadRequestException).getResponse() as Record<
      string,
      unknown
    >;
  }
}

describe('createGlobalValidationPipe', () => {
  it('transforms valid DTO with explicit @Type() conversion', async () => {
    const pipe = createGlobalValidationPipe();

    const result = (await pipe.transform(
      {
        name: 'Sedan',
        seats: '4',
        address: { city: 'Lahore' },
        items: [{ label: 'GPS' }],
      },
      { type: 'body', metatype: ComplexTestDto },
    )) as ComplexTestDto;

    expect(result).toBeInstanceOf(ComplexTestDto);
    expect(result.seats).toBe(4);
    expect(result.address).toBeInstanceOf(NestedAddressDto);
    expect(result.items[0]).toBeInstanceOf(NestedItemDto);
  });

  it('keeps implicit conversion disabled when @Type() is not declared', async () => {
    const pipe = createGlobalValidationPipe();

    const response = await catchValidationResponse(
      pipe,
      { count: '5' },
      StrictBooleanDto,
    );

    expect(response.code).toBe('VALIDATION_ERROR');
    expect(response.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'count' }),
      ]),
    );
  });

  it('rejects missing fields, invalid types, min-length, and non-whitelisted properties with exact VALIDATION_ERROR payload', async () => {
    const pipe = createGlobalValidationPipe();

    const response = await catchValidationResponse(
      pipe,
      {
        name: 'ab',
        seats: 0,
        secretExtra: 'should-not-leak',
      },
      ComplexTestDto,
    );

    expect(response).toMatchObject({
      code: 'VALIDATION_ERROR',
      message: 'Validation failed',
    });
    expect(JSON.stringify(response)).not.toContain('should-not-leak');
    expect(response.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'name' }),
        expect.objectContaining({ field: 'seats' }),
        expect.objectContaining({ field: 'secretExtra' }),
      ]),
    );
  });

  it('produces dot-separated field paths for nested objects and nested arrays', async () => {
    const pipe = createGlobalValidationPipe();

    const response = await catchValidationResponse(
      pipe,
      {
        name: 'SUV',
        seats: 5,
        address: { city: 'A' },
        items: [{ label: 'X' }],
      },
      ComplexTestDto,
    );

    expect(response.code).toBe('VALIDATION_ERROR');
    expect(response.errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'address.city' }),
        expect.objectContaining({ field: 'items.0.label' }),
      ]),
    );
  });
});
