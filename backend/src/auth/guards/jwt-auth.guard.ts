import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Guard that authenticates requests using the Passport JWT strategy. */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
