import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { EventCategory } from '../../generated/prisma/enums.js';

/** Updates event metadata only; seatsAvailable is intentionally excluded to protect bookings. */
export class UpdateEventDto {
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Event code cannot be blank' })
  @MaxLength(64)
  eventCode?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Event name cannot be blank' })
  @MaxLength(200)
  name?: string;

  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty({ message: 'Venue cannot be blank' })
  @MaxLength(200)
  venue?: string;

  @IsOptional()
  @IsEnum(EventCategory, {
    message: `Category must be one of: ${Object.values(EventCategory).join(', ')}`,
  })
  category?: EventCategory;

  @IsOptional()
  @IsDateString({}, { message: 'startsAt must be a valid ISO 8601 date string' })
  startsAt?: string;

  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: 'ticketPrice must be a valid number with up to 2 decimal places' },
  )
  @Min(0, { message: 'ticketPrice must be 0 or greater' })
  ticketPrice?: number;
}
