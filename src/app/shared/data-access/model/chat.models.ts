export interface ChatMessage {
  id: string;
  session_id: string;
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
  session_id: string;
}

export interface ChatSession {
  session_id: string;
  username: string;
  customer_id: string;
  history: ChatSessopnHistory[];
}
export interface ChatSessopnHistory {
  id: string;
  session_id: string;
  customer_id: string;
  username: string;
  message: string;
  role: string;
  created_at: string;
}
