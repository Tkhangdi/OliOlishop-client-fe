import { CommonModule } from '@angular/common';
import {
  Component,
  signal,
  ChangeDetectionStrategy,
  inject,
  OnInit,
  ChangeDetectorRef,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
} from '@angular/core';
import { NbChatModule, NbLayoutModule } from '@nebular/theme';
import { NzIconModule } from 'ng-zorro-antd/icon';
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
  imports: [NbChatModule, CommonModule, NbLayoutModule, NzIconModule],
  templateUrl: './fashion-chatbot.component.html',
  styleUrls: ['./fashion-chatbot.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FashionChatbotComponent implements OnInit, OnChanges {
  private chatService = inject(FashionChatService);
  private cdr = inject(ChangeDetectorRef);

  @Input() isOpen: boolean = false;
  @Output() onClose = new EventEmitter<void>();

  messages = signal<NebularMessage[]>([]);
  isLoading = signal(false);
  sessionId = signal<string>('cf43ddd9-68d2-494c-af2f-963de6b98fc9');
  private hasLoadedHistory = false;

  private readonly BOT_AVATAR = 'https://i.imgur.com/1QYrZ5G.png';
  private readonly USER_AVATAR = 'https://i.imgur.com/73hZDYK.png';

  ngOnInit() {}

  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen'] && this.isOpen && !this.hasLoadedHistory) {
      this.hasLoadedHistory = true;
      this.loadChatHistory();
    }
  }

  close() {
    this.onClose.emit();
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

  private formatMessage(text: string): string {
    let formatted = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    formatted = formatted.replace(/\n/g, '<br>');

    return formatted;
  }

  sendMessage(event: any) {
    const messageText = event.message?.trim();

    if (!messageText || this.isLoading()) {
      return;
    }

    const userMessage: NebularMessage = {
      text: this.formatMessage(messageText),
      date: new Date(),
      reply: true,
      user: {
        name: 'Bạn',
        avatar: this.USER_AVATAR,
      },
    };

    this.messages.update(msgs => [...msgs, userMessage]);
    this.cdr.markForCheck();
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
    this.cdr.markForCheck();
    this.chatService
      .sendMessage(messageText, this.sessionId())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: response => {
          this.messages.update(msgs => msgs.filter(m => m.type !== 'typing'));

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
          this.cdr.markForCheck();
        },
        error: error => {
          this.messages.update(msgs => msgs.filter(m => m.type !== 'typing'));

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
          this.cdr.markForCheck();
        },
      });
  }

  resetChat() {
    this.showWelcomeMessage();
  }
}
