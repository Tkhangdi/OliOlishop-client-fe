export interface ChatMessage {
  id: string;
  sessionId: string;
  message: string;
  role: 'user' | 'assistant';
  createdAt: string;
}

export interface ChatResponse {
  session_id: string;
  user_message: string;
  assistant_message: string;
  time_stamp: string | null;
}

export interface SendMessageRequest {
  message: string;
  sessionId: string;
}
