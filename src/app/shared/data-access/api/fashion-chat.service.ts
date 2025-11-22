// fashion-chat.service.ts - Service quản lý API chat

import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { ChatResponse, ChatSession } from '../model/chat.models';
import { ApiResponse } from '../interface/response.type';
import { HttpParamsUtil } from '../service/httpParamsUtil.service';

@Injectable({
  providedIn: 'root',
})
export class FashionChatService {
  private http = inject(HttpClient);
  private readonly httpParamsUtil = inject(HttpParamsUtil);
  private API_BASE_URL = 'http://localhost:8001/api/chat';

  postChatMessage(
    message: string,
    session_id: string
  ): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(`${this.API_BASE_URL}`, {
      message,
      session_id,
    });
  }

  getChatHistory(): Observable<ChatSession> {
    return this.http.get<ChatSession>(`${this.API_BASE_URL}/session`);
  }

  postNewChatSesssion(): Observable<ChatSession> {
    return this.http.post<ChatSession>(
      `${this.API_BASE_URL}/session/new`,
      null
    );
  }
}
