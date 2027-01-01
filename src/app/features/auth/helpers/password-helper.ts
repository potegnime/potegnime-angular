/** Same rules as in AuthHelper.cs of the API. Returns the first broken password rule, or null when the password is fine. */
export function validateNewPassword(password: string, confirmation: string): string | null {
  if (password.length < 8) return 'Geslo mora vsebovati vsaj 8 znakov';
  if (!/[0-9]/.test(password)) return 'Geslo mora vsebovati vsaj 1 številko';
  if (!/[^\p{L}\p{N}\s]/u.test(password)) {
    return 'Geslo mora vsebovati vsaj 1 poseben znak, na primer ! ali ?';
  }
  if (password !== confirmation) return 'Gesli se ne ujemata';
  return null;
}
