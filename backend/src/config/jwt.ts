import "./env.ts";

export const getJwtSecret = (): string => {
  const jwtSecret = process.env.JWTSECRET?.trim();

  if (!jwtSecret) {
    throw new Error("JWTSECRET is missing");
  }

  return jwtSecret;
};
