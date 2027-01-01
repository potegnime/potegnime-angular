import { Injectable, signal } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class TokenService {
  // Signal, so the header and footer follow login and logout
  private readonly token = signal<string | undefined>(undefined);

  public getToken(): string | undefined {
    return this.token();
  }

  public setToken(token: string): void {
    this.token.set(token);
  }

  public deleteToken(): void {
    this.token.set(undefined);
  }

  public tokenExists(): boolean {
    return this.token() !== undefined;
  }
}
