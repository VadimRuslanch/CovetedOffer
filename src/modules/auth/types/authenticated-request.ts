import { JwtPayload } from './jwt-payload.js';
import type { Request } from 'express';

export type AuthenticatedRequest = Request & {
  user: JwtPayload;
};
