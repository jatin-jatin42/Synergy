import 'express';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
      };
    }
  }
}

export {};
import { Request } from 'express';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE' | 'INTERN';
  };
}
