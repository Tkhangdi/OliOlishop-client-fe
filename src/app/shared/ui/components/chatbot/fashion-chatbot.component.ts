// fashion-chatbot.component.ts
import { CommonModule } from '@angular/common';
import {
  Component,
  signal,
  ChangeDetectionStrategy,
  inject,
  OnInit,
} from '@angular/core';
import { NbChatModule, NbLayoutModule } from '@nebular/theme';
import { finalize } from 'rxjs/operators';
import { FashionChatService } from '../../../data-access/api/fashion-chat.service';
import { ChatMessage } from '../../../data-access/model/chat.models';
import {
  ApiResponse,
  ResponseRowResult,
} from '../../../data-access/interface/response.type';

interface NebularMessage {
  text: string;
  date: Date;
  reply: boolean;
  user: {
    name: string;
    avatar: string;
  };
  type?: string;
}

@Component({
  selector: 'app-fashion-chatbot',
  standalone: true,
  imports: [NbChatModule, CommonModule, NbLayoutModule],
  templateUrl: './fashion-chatbot.component.html',
  styleUrls: ['./fashion-chatbot.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FashionChatbotComponent implements OnInit {
  private chatService = inject(FashionChatService);

  messages = signal<NebularMessage[]>([]);
  isLoading = signal(false);
  sessionId = signal<string>('');

  private readonly BOT_AVATAR = 'https://i.imgur.com/1QYrZ5G.png';
  private readonly USER_AVATAR = 'https://i.imgur.com/73hZDYK.png';

  ngOnInit() {
    this.initSession();
  }

  private initSession() {
    let sessionId = localStorage.getItem('chatSessionId');

    if (!sessionId) {
      sessionId = this.generateSessionId();
      localStorage.setItem('chatSessionId', sessionId);
    }

    this.sessionId.set(sessionId);
    this.loadChatHistory();
  }

  private generateSessionId(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  private loadChatHistory() {
    this.isLoading.set(true);

    this.chatService.getChatHistory().subscribe({
      next: (response: ApiResponse<ResponseRowResult<ChatMessage>>) => {
        if (
          response.code === 1000 &&
          response?.result?.content &&
          Array.isArray(response.result.content) &&
          response.result.content.length > 0
        ) {
          const nebularMessages = response.result.content.map(msg =>
            this.convertToNebularMessage(msg)
          );
          this.messages.set(nebularMessages);
        } else {
          this.showWelcomeMessage();
        }
        this.isLoading.set(false);
      },
      error: error => {
        console.error('Error loading chat history:', error);
        this.showWelcomeMessage();
        this.isLoading.set(false);
      },
    });
  }

  private showWelcomeMessage() {
    this.messages.set([
      {
        text: 'Xin chào! Tôi là trợ lý AI của Olioli Shop. Hãy mô tả sản phẩm bạn cần tìm, tôi sẽ giúp bạn! 😊',
        date: new Date(),
        reply: false,
        user: {
          name: 'Trợ lý AI',
          avatar: this.BOT_AVATAR,
        },
      },
    ]);
  }

  private convertToNebularMessage(apiMsg: ChatMessage): NebularMessage {
    return {
      text: this.formatMessage(apiMsg.message),
      date: new Date(apiMsg.createdAt),
      reply: apiMsg.role === 'user',
      user: {
        name: apiMsg.role === 'user' ? 'Bạn' : 'Trợ lý AI',
        avatar: apiMsg.role === 'user' ? this.USER_AVATAR : this.BOT_AVATAR,
      },
    };
  }

  // Format message để hiển thị markdown (bold, list, v.v.)
  private formatMessage(text: string): string {
    // Chuyển **text** thành <strong>text</strong>
    let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    // Chuyển line break thành <br>
    formatted = formatted.replace(/\n/g, '<br>');

    return formatted;
  }

  sendMessage(event: any) {
    const messageText = event.message?.trim();

    if (!messageText || this.isLoading()) {
      return;
    }

    // Thêm tin nhắn user vào UI ngay lập tức
    const userMessage: NebularMessage = {
      text: messageText,
      date: new Date(),
      reply: true,
      user: {
        name: 'Bạn',
        avatar: this.USER_AVATAR,
      },
    };

    this.messages.update(msgs => [...msgs, userMessage]);

    // Hiển thị typing indicator
    this.isLoading.set(true);
    const typingMessage: NebularMessage = {
      text: 'Đang tìm kiếm...',
      date: new Date(),
      reply: false,
      type: 'typing',
      user: {
        name: 'Trợ lý AI',
        avatar: this.BOT_AVATAR,
      },
    };
    this.messages.update(msgs => [...msgs, typingMessage]);

    // Gọi API POST - response đã có sẵn assistant message
    this.chatService
      .sendMessage(messageText, this.sessionId())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: response => {
          // Xóa typing indicator
          this.messages.update(msgs => msgs.filter(m => m.type !== 'typing'));

          // Thêm response của assistant từ POST response
          if (response.code === 1000 && response?.result?.assistant_message) {
            const assistantMessage: NebularMessage = {
              text: this.formatMessage(response.result.assistant_message),
              date: new Date(),
              reply: false,
              user: {
                name: 'Trợ lý AI',
                avatar: this.BOT_AVATAR,
              },
            };
            this.messages.update(msgs => [...msgs, assistantMessage]);
          }
        },
        error: error => {
          console.error('Error sending message:', error);

          // Xóa typing indicator
          this.messages.update(msgs => msgs.filter(m => m.type !== 'typing'));

          // Hiển thị thông báo lỗi
          const errorMessage: NebularMessage = {
            text: 'Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại sau! 😔',
            date: new Date(),
            reply: false,
            user: {
              name: 'Trợ lý AI',
              avatar: this.BOT_AVATAR,
            },
          };
          this.messages.update(msgs => [...msgs, errorMessage]);
        },
      });
  }

  // Reset chat và tạo session mới
  resetChat() {
    const newSessionId = this.generateSessionId();
    this.sessionId.set(newSessionId);
    localStorage.setItem('chatSessionId', newSessionId);
    this.showWelcomeMessage();
  }
}
