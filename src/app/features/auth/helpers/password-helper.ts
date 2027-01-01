/** Returns the first broken password rule, or null when the password is fine. */
export function validateNewPassword(password: string, confirmation: string): string | null {
  if (password.length < 8) return 'Geslo mora vsebovati vsaj 8 znakov';
  if (!/[0-9]/.test(password)) return 'Geslo mora vsebovati vsaj 1 številko';
  if (password !== confirmation) return 'Gesli se ne ujemata';
  return null;
}
