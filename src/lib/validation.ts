/** Sign-up rules, shared by the form and the server so they cannot drift apart. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 128;

export function nameError(name: string) {
  if (!name.trim()) return "Enter your full name.";
  if (name.trim().length > 100) return "Name must be 100 characters or fewer.";
}

export function emailError(email: string) {
  if (!email.trim()) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return "Enter a valid email address.";
}

export const PHONE_LENGTH = 11;

/** Optional: an empty value is allowed. */
export function phoneError(phone: string) {
  const value = phone.trim();
  if (!value) return;
  if (!/^\d+$/.test(value) || value.length !== PHONE_LENGTH) {
    return `Enter an ${PHONE_LENGTH}-digit phone number, or leave it empty.`;
  }
}

export function passwordError(password: string) {
  if (!password) return "Enter a password.";
  if (password.length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (password.length > PASSWORD_MAX) return `Use ${PASSWORD_MAX} characters or fewer.`;
}
