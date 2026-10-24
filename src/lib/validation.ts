export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

/** Strips non-digits and takes the last 10 — matches source `_digits()` behavior. */
export function last10Digits(value: string): string {
  return onlyDigits(value).slice(-10);
}

/** Keep a phone field as 10 digits. A pasted +91 / 0 prefix is reduced to the mobile number. */
export function phoneInputDigits(value: string): string {
  const digits = onlyDigits(value);
  if (digits.length <= 10) return digits;
  return last10Digits(digits);
}

/**
 * Indian mobile: 10 digits starting 6–9.
 * Accepts a leading 0 or 91 country code and ignores spaces.
 */
export function isValidPhone10(value: string): boolean {
  const digits = onlyDigits(value);
  let mobile = digits;
  if (digits.length === 12 && digits.startsWith("91")) mobile = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) mobile = digits.slice(1);
  else if (digits.length !== 10) return false;
  return /^[6-9]\d{9}$/.test(mobile);
}

const EMAIL_RE =
  /^[a-z0-9](?:[a-z0-9._%+-]*[a-z0-9])?@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z]{2,})+$/i;

export function isValidEmail(value: string): boolean {
  const email = value.trim();
  if (email.length < 6 || email.length > 254) return false;
  if (email.includes("..")) return false;
  return EMAIL_RE.test(email);
}

/** Person name: at least 2 letters, spaces, and simple punctuation. */
export function isValidPersonName(value: string): boolean {
  const name = value.trim();
  if (name.length < 2 || name.length > 60) return false;
  return /^[A-Za-z][A-Za-z .'-]*[A-Za-z.]$/.test(name) || /^[A-Za-z]{2,}$/.test(name);
}

export function isValidPincode(value: string): boolean {
  return /^\d{6}$/.test(value.trim());
}

/** City or state label. */
export function isValidPlaceName(value: string): boolean {
  const place = value.trim();
  if (place.length < 2 || place.length > 40) return false;
  return /^[A-Za-z][A-Za-z .'-]*$/.test(place);
}

export function isValidAddressLine(value: string): boolean {
  const line = value.trim();
  return line.length >= 3 && line.length <= 120;
}

/** Profile email is optional; only reject a non-empty malformed value. */
export function isValidEmailOrEmpty(value: string): boolean {
  const trimmed = value.trim();
  return trimmed === "" || isValidEmail(trimmed);
}

const VPA_RE = /^[\w.-]{2,}@[a-z]{2,}$/i;
export function isValidVpa(value: string): boolean {
  return VPA_RE.test(value);
}

export function isValidCardNumber(value: string): boolean {
  return onlyDigits(value).length >= 16;
}

const EXPIRY_RE = /^\d{2}\/\d{2}$/;
export function isValidExpiry(value: string): boolean {
  return EXPIRY_RE.test(value);
}

export function isValidCvv(value: string): boolean {
  return onlyDigits(value).length >= 3;
}

export function isValidAuthOtp(value: string): boolean {
  return onlyDigits(value).length === 4;
}
