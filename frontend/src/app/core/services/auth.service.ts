import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';

const API_URL = 'http://localhost:8000/api';

export interface AuthResponse {
  success: boolean;
  access_token: string;
  token_type: string;
  user: { id: number; full_name: string; email: string };
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(private http: HttpClient) {}

  signup(data: { full_name: string; email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_URL}/auth/signup`, data).pipe(tap(r => this.save(r)));
  }

  login(data: { email: string; password: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${API_URL}/auth/login`, data).pipe(tap(r => this.save(r)));
  }

  private save(response: AuthResponse): void {
    localStorage.setItem('recruitguard_token', response.access_token);
    localStorage.setItem('recruitguard_user', JSON.stringify(response.user));
  }

  token(): string | null { return localStorage.getItem('recruitguard_token'); }
  user(): AuthResponse['user'] | null {
    const value = localStorage.getItem('recruitguard_user');
    return value ? JSON.parse(value) : null;
  }
  logout(): void {
    localStorage.removeItem('recruitguard_token');
    localStorage.removeItem('recruitguard_user');
  }
  isLoggedIn(): boolean { return !!this.token(); }
}
