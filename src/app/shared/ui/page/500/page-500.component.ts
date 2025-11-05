import { ChangeDetectionStrategy, Component } from '@angular/core';

import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzResultModule } from 'ng-zorro-antd/result';

@Component({
  selector: 'app-page-500',
  imports: [NzButtonModule, NzResultModule],
  template: `
    <nz-result
      nzStatus="500"
      nzTitle="500"
      nzSubTitle="Sorry, there is an error on server."
    >
    </nz-result>
  `,
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Page500Component {}
