import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterOutlet,
} from '@angular/router';
import { SpinnerComponent } from './shared/ui/components/spinner/spinner.component';
import { CartPreviewComponent } from './+client/cart/feature/cart-preview/cart-preview.component';
import { Title } from '@angular/platform-browser';
import { filter, map, mergeMap } from 'rxjs';
import { FashionChatbotComponent } from './shared/ui/components/chatbot/fashion-chatbot.component';
import { NbLayoutModule } from '@nebular/theme';
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    NbLayoutModule,
    RouterOutlet,
    SpinnerComponent,
    CartPreviewComponent,
    FashionChatbotComponent,
  ],
  template: `
    <app-cart-preview></app-cart-preview>
    <router-outlet />
    <app-spinner></app-spinner>
    <app-fashion-chatbot></app-fashion-chatbot>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppComponent {
  title = 'fe-client-oliolishop';
  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly titleService = inject(Title);

  ngOnInit() {
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        map(() => this.activatedRoute),
        map(route => {
          while (route.firstChild) route = route.firstChild;
          return route;
        }),
        mergeMap(route => route.data)
      )
      .subscribe(event => {
        this.titleService.setTitle(event['title'] || this.title);
      });
  }
}
