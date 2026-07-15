export {};

declare global {
  namespace Express {
    interface AuthenticatedUser {
      id: string;
      role?: string;
    }

    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
