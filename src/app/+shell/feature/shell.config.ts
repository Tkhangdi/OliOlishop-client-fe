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
} from '@angular/common/http';
import { provideAnimations } from '@angular/platform-browser/animations';

import { provideNzIcons } from 'ng-zorro-antd/icon';
import { en_US, provideNzI18n } from 'ng-zorro-antd/i18n';
import { registerLocaleData } from '@angular/common';
import en from '@angular/common/locales/en';
import { icons } from '../../shared/ui/icons/icons-provider';
import { interceptors } from '../../shared/utils/interceptor/interceptors';
import { shellRoutes } from './shell.routes';

registerLocaleData(en);

export const shellConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(shellRoutes),
    provideAnimations(),
    provideHttpClient(withInterceptors([interceptors])),
    provideNzI18n(en_US),
    provideNzIcons(icons),
  ],
};
