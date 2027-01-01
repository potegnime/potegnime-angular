import { validateNewPassword } from './password-helper';

describe('validateNewPassword', () => {
  it('should report the first broken rule', () => {
    expect(validateNewPassword('kratko1', 'kratko1')).toContain('8 znakov');
    expect(validateNewPassword('brezstevilke', 'brezstevilke')).toContain('številko');
    expect(validateNewPassword('dobrogeslo1', 'drugogeslo1')).toContain('ne ujemata');
  });

  it('should accept a valid password', () => {
    expect(validateNewPassword('dobrogeslo1', 'dobrogeslo1')).toBeNull();
  });
});
