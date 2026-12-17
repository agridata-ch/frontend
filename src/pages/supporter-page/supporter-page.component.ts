import {
  Component,
  computed,
  DOCUMENT,
  inject,
  resource,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import {
  faArrowUpRightFromSquare,
  faUsers,
} from '@awesome.me/kit-0b6d1ed528/icons/classic/regular';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { UserService } from '@/entities/api/user.service';
import { PageResponseDto, ResourceQueryDto, UserInfoDto } from '@/entities/openapi';
import { UserInfoDtoDirective } from '@/pages/supporter-page/user-info-dto.directive';
import { AGATE_LOGIN_ID_IMPERSONATION_HEADER } from '@/shared/constants/constants';
import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { ErrorOutletComponent } from '@/shared/error-alert-outlet/error-outlet.component';
import { I18nDirective } from '@/shared/i18n';
import { createResourceErrorHandlerEffect } from '@/shared/lib/api.helper';
import { AvatarSize, AvatarSkin } from '@/shared/ui/agridata-avatar';
import {
  AgridataTableComponent,
  CellRendererTypes,
  SortDirections,
  TableMetadata,
} from '@/shared/ui/agridata-table';
import { ButtonComponent, ButtonSize } from '@/shared/ui/button';
import { formatFullName } from '@/shared/utils';
import { AgridataContactCardComponent } from '@/widgets/agridata-contact-card/';

/**
 * Shows a table with all users that can be managed by a supporter.
 * CommentLastReviewed: 2025-09-24
 */
@Component({
  selector: 'app-supporter-page',
  imports: [
    AgridataTableComponent,
    FaIconComponent,
    I18nDirective,
    UserInfoDtoDirective,
    AgridataContactCardComponent,
    ButtonComponent,
    ErrorOutletComponent,
  ],
  templateUrl: './supporter-page.component.html',
})
export class SupporterPageComponent {
  private readonly userService = inject(UserService);
  private readonly errorService = inject(ErrorHandlerService);
  // Use the injected DOCUMENT instead of globalThis/window.location so location reads go through a
  // mockable seam in tests. jsdom 26 (Angular 22 toolchain) fully locks window.location, making it
  // impossible to stub directly. SonarQube prefers globalThis over window, but DOCUMENT is both
  // Sonar-clean and testable.
  private readonly document = inject(DOCUMENT);
  protected readonly NAME_HEADER = 'supporter.table.name';
  protected readonly EMAIL_HEADER = 'supporter.table.email';
  protected readonly PHONE_HEADER = 'supporter.table.phone';
  protected readonly MOBILE_HEADER = 'supporter.table.mobile';
  protected readonly LAST_LOGIN_HEADER = 'supporter.table.lastLogin';
  protected readonly ACTION_HEADER = 'supporter.table.actions';

  protected readonly faUsers = faUsers;
  protected readonly AvatarSize = AvatarSize;
  protected readonly AvatarSkin = AvatarSkin;
  protected readonly ButtonSize = ButtonSize;

  protected readonly faArrowUpRightFromSquare = faArrowUpRightFromSquare;

  private readonly nameTemplate =
    viewChild<TemplateRef<{ $implicit: UserInfoDto }>>('nameTemplate');
  private readonly actionTemplate =
    viewChild<TemplateRef<{ $implicit: UserInfoDto }>>('actionTemplate');
  readonly resourceQueryDto = signal<ResourceQueryDto | undefined>(undefined);

  protected readonly usersTableMetaData = computed<TableMetadata<UserInfoDto>>(() => {
    return {
      idColumn: 'agateLoginId',
      columns: [
        {
          name: this.NAME_HEADER,
          sortField: 'familyName',
          sortable: true,
          renderer: {
            type: CellRendererTypes.TEMPLATE,
            template: this.nameTemplate(),
          },
        },
        {
          name: this.EMAIL_HEADER,
          sortable: true,
          sortField: 'email',
          renderer: { type: CellRendererTypes.FUNCTION, cellRenderFn: (row) => row.email ?? '' },
        },
        {
          name: this.PHONE_HEADER,
          sortable: true,
          sortField: 'phoneNumber',
          renderer: {
            type: CellRendererTypes.FUNCTION,
            cellRenderFn: (row) => row.phoneNumber ?? '-',
          },
        },
        {
          name: this.MOBILE_HEADER,
          sortable: true,
          sortField: 'mobileNumber',
          renderer: {
            type: CellRendererTypes.FUNCTION,
            cellRenderFn: (row) => row.mobileNumber ?? '-',
          },
        },
        {
          name: this.LAST_LOGIN_HEADER,
          sortable: true,
          sortField: 'lastLoginDate',
          initialSortDirection: SortDirections.DESC,
          renderer: {
            type: CellRendererTypes.FUNCTION,
            cellRenderFn: (row) => row.lastLoginDate ?? '',
          },
        },
        {
          name: this.ACTION_HEADER,
          renderer: {
            type: CellRendererTypes.TEMPLATE,
            template: this.actionTemplate(),
          },
        },
      ],
    };
  });

  readonly fetchProducersResource = resource({
    params: () => this.resourceQueryDto(),
    loader: ({ params }) => {
      return this.userService.getProducers(params);
    },

    defaultValue: {} as PageResponseDto,
  });
  fetchProducersErrorHandler = createResourceErrorHandlerEffect(
    this.fetchProducersResource,
    this.errorService,
  );

  protected getName(item: UserInfoDto) {
    return formatFullName(item);
  }

  protected getAddress(item: UserInfoDto) {
    return [item.addressPostalCode, item.addressLocality].filter(Boolean).join(' ');
  }

  protected openImpersonationTab(item: UserInfoDto) {
    const absoluteUrl = `${this.document.location.origin}?${AGATE_LOGIN_ID_IMPERSONATION_HEADER}=${item.agateLoginId}`;
    globalThis.open(absoluteUrl, '_blank');
  }
}
