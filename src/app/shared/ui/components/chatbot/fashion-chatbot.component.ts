import { CommonModule } from '@angular/common';
import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { NbChatModule, NbLayoutModule } from '@nebular/theme';

@Component({
  selector: 'app-fashion-chatbot',
  standalone: true,
  imports: [NbChatModule, CommonModule, NbLayoutModule],
  templateUrl: './fashion-chatbot.component.html',
  styleUrls: ['./fashion-chatbot.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FashionChatbotComponent {
  messages = signal<any[]>([
    {
      text: 'Xin chào chị! Mình là trợ lý thời trang OLIOLI đây',
      reply: true,
      sender: 'OLIOLI Bot',
      date: new Date(),
      avatar: 'https://i.imgur.com/7k1r1vP.png',
    },
    {
      text: 'Chị đang tìm váy maxi, áo sơ mi hay đồ công sở? Mình tư vấn ngay!',
      reply: true,
      sender: 'OLIOLI Bot',
      date: new Date(),
    },
  ]);

  sendMessage(event: any) {
    // Thêm tin nhắn khách
    this.messages.update(msgs => [
      ...msgs,
      {
        text: event.message,
        reply: false,
        sender: 'Khách',
        date: new Date(),
      },
    ]);

    // Bot trả lời tự động
    setTimeout(() => {
      const replies = [
        'Size M còn 3 cái cuối chị ơi! Giá chỉ 399k',
        'Sản phẩm đang sale còn 299k, có 4 màu: hồng, trắng, xanh, beige',
        'Mã giảm giá hôm nay: <strong>OLIOLI20</strong> giảm 20% toàn đơn từ 500k!',
      ];
      const randomReply = replies[Math.floor(Math.random() * replies.length)];

      this.messages.update(msgs => [
        ...msgs,
        {
          text: randomReply,
          reply: true,
          sender: 'OLIOLI Bot',
          date: new Date(),
          avatar: 'https://i.imgur.com/7k1r1vP.png',
        },
      ]);
    }, 1000);
  }
}
