export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export function isStrongPassword(password: unknown): boolean {
  return typeof password === 'string' && PASSWORD_PATTERN.test(password);
}
