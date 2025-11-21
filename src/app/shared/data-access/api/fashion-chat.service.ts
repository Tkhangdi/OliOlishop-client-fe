// fashion-chat.service.ts - Service quản lý API chat

import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';
import {
  ChatMessage,
  ChatResponse,
  SendMessageRequest,
} from '../model/chat.models';
import { ApiResponse, ResponseRowResult } from '../interface/response.type';
import { HttpParamsUtil } from '../service/httpParamsUtil.service';

@Injectable({
  providedIn: 'root',
})
export class FashionChatService {
  private http = inject(HttpClient);
  private readonly httpParamsUtil = inject(HttpParamsUtil);

  sendMessage(message: string, session_id: string): Observable<ChatResponse> {
    return this.http.post<ChatResponse>(`http://localhost:8001/api/chat`, {
      message,
      session_id,
    });
  }

  getChatHistory(): Observable<ApiResponse<ResponseRowResult<ChatMessage>>> {
    return this.http.get<ApiResponse<ResponseRowResult<ChatMessage>>>(
      `http://localhost:8001/api/chat/session`
    );
  }

  clearChatHistory(): Observable<ApiResponse<null>> {
    return this.http.post<ApiResponse<null>>(
      `http://localhost:8001/api/chat/session/new`,
      null
    );
  }
}
