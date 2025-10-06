import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { LoginRequest } from '../model/login.model';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  constructor(private _http: HttpClient) {}
  login(formLogin: LoginRequest) {
    return this._http.post('/auth/login', formLogin);
  }

  logout(): void {}
}
