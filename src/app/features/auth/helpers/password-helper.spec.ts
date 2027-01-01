import { validateNewPassword } from './password-helper';

describe('validateNewPassword', () => {
  it('should report the first broken rule', () => {
    expect(validateNewPassword('kratko1', 'kratko1')).toContain('8 znakov');
    expect(validateNewPassword('brezstevilke', 'brezstevilke')).toContain('številko');
    expect(validateNewPassword('brezposebnega1', 'brezposebnega1')).toContain('poseben znak');
    // Letters with a caron and spaces are not special
    expect(validateNewPassword('čisto navadno 1', 'čisto navadno 1')).toContain('poseben znak');
    expect(validateNewPassword('dobrogeslo1!', 'drugogeslo1!')).toContain('ne ujemata');
  });

  it('should accept a valid password', () => {
    expect(validateNewPassword('dobrogeslo1!', 'dobrogeslo1!')).toBeNull();
  });
});
