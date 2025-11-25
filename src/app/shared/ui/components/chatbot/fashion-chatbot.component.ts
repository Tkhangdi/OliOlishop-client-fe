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
  HostBinding,
} from '@angular/core';
import { NbChatModule, NbLayoutModule } from '@nebular/theme';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { finalize } from 'rxjs/operators';
import { FashionChatService } from '../../../data-access/api/fashion-chat.service';
import {
  ChatSession,
  ChatSessopnHistory,
} from '../../../data-access/model/chat.models';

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

  @HostBinding('style.pointer-events') get pointerEvents() {
    return this.isOpen ? 'auto' : 'none';
  }

  @HostBinding('style.visibility') get visibility() {
    return this.isOpen ? 'visible' : 'hidden';
  }

  messages = signal<NebularMessage[]>([]);
  isLoading = signal<boolean>(false);
  sessionId = signal<string>('');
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
      next: (response: ChatSession) => {
        this.sessionId.set(response?.session_id);

        const hasHistory = !!response?.history?.length;

        if (hasHistory) {
          const nebularMessages = response.history.map(msg =>
            this.convertToNebularMessage(msg)
          );
          this.messages.set(nebularMessages);
        } else {
          this.showWelcomeMessage();
        }

        this.isLoading.set(false);
      },

      error: () => {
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

  private convertToNebularMessage(apiMsg: ChatSessopnHistory): NebularMessage {
    return {
      text: apiMsg.message,
      date: new Date(apiMsg.created_at),
      reply: apiMsg.role === 'user',
      user: {
        name: apiMsg.role === 'user' ? 'Bạn' : 'Trợ lý AI',
        avatar: apiMsg.role === 'user' ? this.USER_AVATAR : this.BOT_AVATAR,
      },
    };
  }

  sendMessage(event: any) {
    const messageText = event.message?.trim();

    if (!messageText || this.isLoading()) {
      return;
    }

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
      .postChatMessage(messageText, this.sessionId())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: response => {
          this.messages.update(msgs => msgs.filter(m => m.type !== 'typing'));

          if (response && response?.assistant_message) {
            const assistantMessage: NebularMessage = {
              text: response.assistant_message,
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
    this.chatService.postNewChatSesssion().subscribe({
      next: response => {
        if (response) {
          this.sessionId.set(response.session_id);
        }
      },
    });
  }
}
