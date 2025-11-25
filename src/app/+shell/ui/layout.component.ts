import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  signal,
  inject,
} from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { HeaderComponent } from './components/header/feature/header.component';
import { SidebarComponent } from './components/sidebar/feature/sidebar.component';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { FashionChatbotComponent } from '../../shared/ui/components/chatbot/fashion-chatbot.component';
import { NzFloatButtonModule } from 'ng-zorro-antd/float-button';
import { NzIconModule } from 'ng-zorro-antd/icon';
import { AuthService } from '../../+client/+auth/data-access/api/auth.service';
import { FooterComponent } from './components/footer/feature/footer.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [
    CommonModule,
    SidebarComponent,
    HeaderComponent,
    RouterOutlet,
    NzLayoutModule,
    FashionChatbotComponent,
    NzFloatButtonModule,
    NzIconModule,
    FooterComponent,
  ],

  templateUrl: 'layout.component.html',
  styleUrls: ['layout.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutComponent implements OnInit {
  isLoggedIn = signal<boolean>(false);
  isChatbotOpen = signal<boolean>(false);

  private authService = inject(AuthService);

  ngOnInit() {
    this.authService.currentUser$.subscribe(user => {
      this.isLoggedIn.set(!!user);
    });
  }

  toggleChatbot() {
    this.isChatbotOpen.update(val => !val);
  }

  closeChatbot() {
    this.isChatbotOpen.set(false);
  }
}
