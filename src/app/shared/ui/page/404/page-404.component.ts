import { ChangeDetectionStrategy, Component } from '@angular/core';

import { NzButtonModule } from 'ng-zorro-antd/button';
import { NzResultModule } from 'ng-zorro-antd/result';

@Component({
  selector: 'app-page-404',
  imports: [NzButtonModule, NzResultModule],
  template: `
    <nz-result
      nzStatus="404"
      nzTitle="404"
      nzSubTitle="Sorry, the page you visited does not exist."
    >
      <div nz-result-extra>
        <button nz-button nzType="primary"><a href="/">Back Home</a></button>
      </div>
    </nz-result>
  `,
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Page404Component {}
