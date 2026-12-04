import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { StorageService } from './storage';
// datos del login
export interface AuthUser {
  id: string;
  username: string;
  email?: string | null;
  createdAt?: string;
  password?: string;
  token?: string;
}

interface AuthApiResponse {
  token: string;
  message?: string;
  user: AuthUser;
}

@Injectable({
  providedIn: 'root',
})
export class AuthApiService { // Servicio de autenticación y gestión de usuarios
  private readonly usersKey = 'lista_usuarios';
  private readonly currentUserKey = 'usuario_actual';
  private readonly loggedInKey = 'isLoggedIn';
  private readonly apiUrl = environment.apiUrl;

  constructor(
    private readonly http: HttpClient,
    private readonly storageService: StorageService
  ) {}

  async getKnownUsers(): Promise<Pick<AuthUser, 'username' | 'email' | 'createdAt'>[]> {
    const users = await this.storageService.get(this.usersKey);
    if (!Array.isArray(users)) return [];
    return users
      .filter((u) => u && typeof u.username === 'string')
      .map((u) => ({
        username: this.normalizeUsername(u.username),
        email: typeof u.email === 'string' ? u.email : '',
        createdAt: typeof u.createdAt === 'string' ? u.createdAt : undefined,
      }));
  }

  async register(data: { username: string; password: string; email?: string }): Promise<AuthUser> {
    const username = this.normalizeUsername(data.username);
    const password = (data.password ?? '').trim();

    if (!username || !password) {
      throw new Error('Username and password are required.');
    }

    try {
      const response = await firstValueFrom(
        this.http.post<AuthApiResponse>(`${this.apiUrl}/auth/register`, {
          username,
          password,
          email: data.email?.trim() ?? '',
        })
      );

      return this.formatUser(response.user);
    } catch (error: any) {
      throw new Error(error?.error?.message || 'Could not register the user.');
    }
  }

  async login(username: string, password: string): Promise<AuthUser> {
    const normalizedUsername = this.normalizeUsername(username);

    try {
      const response = await firstValueFrom(
        this.http.post<AuthApiResponse>(`${this.apiUrl}/auth/login`, {
          username: normalizedUsername,
          password,
        })
      );

      const user = this.formatUser(response.user);
      await this.persistSession(user, response.token);
      return user;
    } catch (error: any) {
      throw new Error(error?.error?.message || 'Incorrect username or password.');
    }
  }

  async switchUser(username: string, password: string): Promise<AuthUser> {
    const normalizedUsername = this.normalizeUsername(username);

    try {
      const response = await firstValueFrom(
        this.http.post<AuthApiResponse>(`${this.apiUrl}/auth/switch-user`, {
          username: normalizedUsername,
          password,
        })
      );

      const user = this.formatUser(response.user);
      await this.persistSession(user, response.token);
      return user;
    } catch (error: any) {
      throw new Error(error?.error?.message || 'Could not switch user.');
    }
  }

  async logout(): Promise<void> {
    const currentUser = await this.getCurrentUser();
    const token = currentUser?.token;

    if (token) {
      try {
        await firstValueFrom(
          this.http.post(`${this.apiUrl}/auth/logout`, {}, {
            headers: { Authorization: `Bearer ${token}` }
          })
        );
      } catch (error) {
        console.warn('Could not close the session on the backend:', error);
      }
    }

    await this.storageService.set(this.loggedInKey, false);
    await this.storageService.remove(this.currentUserKey);
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    const currentUser = await this.storageService.get(this.currentUserKey);
    return currentUser ? { ...currentUser } : null;
  }

  async isAuthenticated(): Promise<boolean> {
    return Boolean(await this.storageService.get(this.loggedInKey));
  }

  private async persistSession(user: AuthUser, token: string): Promise<void> {
    const safeUser = this.formatUser(user);
    await this.storageService.set(this.currentUserKey, { ...safeUser, token });
    await this.storageService.set(this.loggedInKey, true);

    const existingUsers = await this.getKnownUsers();
    const withoutCurrent = existingUsers.filter((u) => u.username.toLowerCase() !== safeUser.username.toLowerCase());
    await this.storageService.set(this.usersKey, [{ username: safeUser.username, email: safeUser.email, createdAt: safeUser.createdAt }, ...withoutCurrent].slice(0, 10));
  }

  private formatUser(user: AuthUser): AuthUser {
    return {
      ...user,
      username: this.normalizeUsername(user.username),
      email: user.email ?? '',
      createdAt: user.createdAt ?? new Date().toISOString(),
    };
  }

  private normalizeUsername(username: string): string {
    return (username ?? '').trim();
  }
}
