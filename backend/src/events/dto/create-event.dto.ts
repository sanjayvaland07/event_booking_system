import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { EventCategory } from '../../generated/prisma/enums.js';

export class CreateEventDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Event code is required' })
  @MaxLength(64)
  eventCode: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Event name is required' })
  @MaxLength(200)
  name: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Venue is required' })
  @MaxLength(200)
  venue: string;

  @IsEnum(EventCategory, {
    message: `Category must be one of: ${Object.values(EventCategory).join(', ')}`,
  })
  category: EventCategory;

  @IsDateString({}, { message: 'startsAt must be a valid ISO 8601 date string' })
  startsAt: string;

  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'ticketPrice must be a valid number with up to 2 decimal places' },
  )
  @Min(0, { message: 'ticketPrice must be 0 or greater' })
  ticketPrice: number;

  @IsInt({ message: 'seatsAvailable must be a whole number' })
  @Min(0, { message: 'seatsAvailable must be 0 or greater' })
  seatsAvailable: number;
}
