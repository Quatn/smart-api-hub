import jwt from "jsonwebtoken";

export type AuthenticatedUser = {
  id: number;
  email: string;
  role: string;
};

const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET) {
  throw new Error("Missing JWT_SECRET configuration");
}

export function createAccessToken(user: AuthenticatedUser): string {
  return jwt.sign(user, JWT_SECRET!, { expiresIn: "1h" });
}

export function verifyAccessToken(token: string): AuthenticatedUser {
  return jwt.verify(token, JWT_SECRET!) as AuthenticatedUser;
}
