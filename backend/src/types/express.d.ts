import 'express';

export interface AuthenticatedUser {
  uid: string;
  email: string;
  displayName: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: AuthenticatedUser;
    }
  }
}
