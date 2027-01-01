export class AuthResetHelper {
  private static forgotPasswordTimeoutCacheKey = 'potegnime-forgot-password-timeout';

  public static setForgotPasswordTimeout(): void {
    const timeout = new Date(Date.now() + 2 * 60 * 1000);
    localStorage.setItem(this.forgotPasswordTimeoutCacheKey, timeout.toISOString());
  }

  public static getForgotPasswordTimeout(): Date | null {
    const item = localStorage.getItem(this.forgotPasswordTimeoutCacheKey);
    return item ? new Date(item) : null;
  }

  public static removeForgotPasswordTimeout(): void {
    localStorage.removeItem(this.forgotPasswordTimeoutCacheKey);
  }
}
