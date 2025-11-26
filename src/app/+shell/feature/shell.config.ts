import {
  ApplicationConfig,
  provideZoneChangeDetection,
  importProvidersFrom,
} from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
  withXsrfConfiguration,
} from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideStore } from '@ngrx/store';
import { provideEffects } from '@ngrx/effects';

import { provideNzIcons } from 'ng-zorro-antd/icon';
import { en_US, provideNzI18n } from 'ng-zorro-antd/i18n';
import { registerLocaleData } from '@angular/common';
import en from '@angular/common/locales/en';
import { icons } from '../../shared/ui/icons/icons-provider';
import { interceptors } from '../../shared/utils/interceptor/interceptors';
import { shellRoutes } from './shell.routes';
import { NbThemeModule } from '@nebular/theme';
import { NbEvaIconsModule } from '@nebular/eva-icons';
import { HomeEffects } from '../../+client/home/data-access/store/home.effects';
import { homeReducer } from '../../+client/home/data-access/store/home.reducer';

registerLocaleData(en);

export const shellConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(shellRoutes),
    provideAnimations(),
    provideHttpClient(
      withInterceptors([interceptors])
      // withXsrfConfiguration({
      //   cookieName: 'XSRF-TOKEN',
      //   headerName: 'X-XSRF-TOKEN',
      // })
    ),
    provideNzI18n(en_US),
    provideNzIcons(icons),
    importProvidersFrom(
      NbThemeModule.forRoot({ name: 'default' }), // hoặc 'cosmic', 'corporate', 'dark'
      NbEvaIconsModule
    ),
    provideStore({
      home: homeReducer,
    }),
    provideEffects([HomeEffects]),
  ],
};
