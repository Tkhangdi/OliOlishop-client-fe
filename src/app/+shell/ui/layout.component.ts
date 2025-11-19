import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { HeaderComponent } from './components/header/feature/header.component';
import { SidebarComponent } from './components/sidebar/feature/sidebar.component';
import { NzLayoutModule } from 'ng-zorro-antd/layout';
import { FashionChatbotComponent } from '../../shared/ui/components/chatbot/fashion-chatbot.component';
import { NbLayoutModule } from '@nebular/theme';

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
  ],

  templateUrl: 'layout.component.html',
  styleUrls: ['layout.component.scss'],
  animations: [],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LayoutComponent implements OnInit {
  constructor() {}
  ngOnInit() {}
}
