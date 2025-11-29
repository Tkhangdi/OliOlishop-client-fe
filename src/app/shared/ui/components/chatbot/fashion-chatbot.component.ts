import {
  Component,
  signal,
  inject,
  Input,
  Output,
  EventEmitter,
  OnInit,
  OnChanges,
  SimpleChanges,
  ElementRef,
  ViewChild,
  AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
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
  user: { name: string; avatar: string };
  type?: string;
}

@Component({
  selector: 'app-fashion-chatbot',
  standalone: true,
  imports: [CommonModule, FormsModule, NzIconModule],
  templateUrl: './fashion-chatbot.component.html',
  styleUrls: ['./fashion-chatbot.component.scss'],
})
export class FashionChatbotComponent
  implements OnInit, OnChanges, AfterViewChecked
{
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;
  private chatService = inject(FashionChatService);
  private sanitizer = inject(DomSanitizer);

  @Input() isOpen = false;
  @Output() onClose = new EventEmitter<void>();

  messages = signal<NebularMessage[]>([]);
  isLoading = signal(false);
  inputMessage = '';
  sessionId = signal<string>('');
  private hasLoadedHistory = false;

  private readonly BOT_AVATAR =
    'https://i.pinimg.com/1200x/6e/44/49/6e4449e11fd3dacad45b2ff73bb2668d.jpg';
  private readonly USER_AVATAR =
    'https://i.pinimg.com/1200x/d2/25/07/d2250772dc3221bfe9ed14d1d4cf0ec7.jpg';

  ngOnInit() {}
  ngAfterViewChecked() {
    this.scrollToBottom();
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes['isOpen']?.currentValue && this.isOpen) {
      this.hasLoadedHistory = true;
      this.loadChatHistory();

      setTimeout(() => this.scrollToBottom(), 300);
    }
  }

  private scrollToBottom(): void {
    if (!this.messagesContainer) return;

    const element = this.messagesContainer.nativeElement;
    const isScrolledToBottom =
      element.scrollHeight - element.clientHeight <= element.scrollTop + 50;

    if (isScrolledToBottom || this.isLoading()) {
      setTimeout(() => {
        element.scrollTo({
          top: element.scrollHeight,
          behavior: 'smooth',
        });
      }, 100);
    }
  }
  close() {
    this.onClose.emit();
  }

  private loadChatHistory() {
    this.isLoading.set(true);
    this.chatService.getChatHistory().subscribe({
      next: (response: ChatSession) => {
        this.sessionId.set(response?.session_id || '');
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
        text: 'Xin chào! Tôi là trợ lý AI của Olioli Shop. Hãy mô tả sản phẩm bạn cần tìm, tôi sẽ giúp bạn!',
        date: new Date(),
        reply: false,
        user: { name: 'Trợ lý AI', avatar: this.BOT_AVATAR },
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

  // CHÌA KHÓA: Markdown → HTML an toàn
  toHtml(text: string): SafeHtml {
    if (!text) return '';

    // Backend của bạn đang trả HTML → dùng trực tiếp
    return this.sanitizer.bypassSecurityTrustHtml(text);
  }

  sendMessage() {
    const messageText = this.inputMessage.trim();
    if (!messageText || this.isLoading()) return;

    // Thêm tin nhắn người dùng
    this.messages.update(msgs => [
      ...msgs,
      {
        text: messageText,
        date: new Date(),
        reply: true,
        user: { name: 'Bạn', avatar: this.USER_AVATAR },
      },
    ]);

    this.inputMessage = '';
    this.isLoading.set(true);
    setTimeout(() => this.scrollToBottom(), 100);
    // Tạo typing indicator
    this.messages.update(msgs => [
      ...msgs,
      {
        text: 'Đang tìm kiếm...',
        date: new Date(),
        reply: false,
        type: 'typing',
        user: { name: 'Trợ lý AI', avatar: this.BOT_AVATAR },
      },
    ]);

    // GỌI API – tự động tạo session nếu chưa có
    this.chatService
      .postChatMessage(messageText, this.sessionId())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: response => {
          // Scroll xuống cuối ngay lập tức
          setTimeout(() => this.scrollToBottom(), 100);
          this.messages.update(msgs => msgs.filter(m => m.type !== 'typing'));
          if (response?.session_id) this.sessionId.set(response.session_id);
          if (response?.assistant_message) {
            this.messages.update(msgs => [
              ...msgs,
              {
                text: response.assistant_message,
                date: new Date(),
                reply: false,
                user: { name: 'Trợ lý AI', avatar: this.BOT_AVATAR },
              },
            ]);
          }
        },
        error: () => {
          this.messages.update(msgs => msgs.filter(m => m.type !== 'typing'));
          this.messages.update(msgs => [
            ...msgs,
            {
              text: 'Xin lỗi, đã có lỗi xảy ra. Vui lòng thử lại sau!',
              date: new Date(),
              reply: false,
              user: { name: 'Trợ lý AI', avatar: this.BOT_AVATAR },
            },
          ]);
        },
      });
  }

  resetChat() {
    this.showWelcomeMessage();
    this.chatService.postNewChatSesssion().subscribe({
      next: response => {
        if (response?.session_id) {
          this.sessionId.set(response.session_id);
        }
      },
    });
  }
}
