import { HttpErrorResponse } from '@angular/common/http';
import {
  afterNextRender,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  resource,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { faSpinnerThird } from '@awesome.me/kit-0b6d1ed528/icons/duotone/solid';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { format } from 'date-fns';

import { AgbService } from '@/entities/api';
import { ROUTE_PATHS } from '@/shared/constants/constants';
import { formatDate } from '@/shared/date';
import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { getBackendErrorType } from '@/shared/error/http-error-method';
import { ErrorOutletComponent } from '@/shared/error-alert-outlet/error-outlet.component';
import { I18nDirective, I18nService } from '@/shared/i18n';
import { createResourceErrorHandlerEffect } from '@/shared/lib/api.helper';
import {
  flattenFormGroup,
  getFormControlWithMessages,
  getFormGroup,
  populateFormFromDto,
} from '@/shared/lib/form.helper';
import { ScrollFadeDirective } from '@/shared/scroll-fade';
import { SidepanelComponent } from '@/shared/sidepanel';
import { ToastService, ToastType } from '@/shared/toast';
import { AgridataToggleComponent } from '@/shared/ui/agridata-toggle';
import { WysiwygSize } from '@/shared/ui/agridata-wysiwyg';
import { ButtonComponent, ButtonVariants } from '@/shared/ui/button';
import { ControlTypes, FormControlComponent } from '@/shared/ui/form-control';
import { LanguageTabDirective, LanguageTabsComponent } from '@/shared/ui/language-tabs';
import { ModalComponent } from '@/shared/ui/modal';
import { ViewSectionDirective } from '@/shared/view-section';

import {
  AGB_NEW_ID,
  AGB_VERSION_ERRORS,
  AgbFormValue,
  agbFormsModel,
  buildAgbForm,
  EMPTY_AGB_FORM_VALUE,
  FORCE_RELOAD_AGB_REVISIONS_STATE_PARAM,
  toAgbCreateDto,
  toAgbFormValue,
} from './admin-agb-form.model';

/**
 * Sidepanel for creating a new AGB revision (route id `new`) or viewing an existing one.
 * In view mode the revision is loaded by id and shown read-only. In create mode the text is
 * prefilled from the current revision.
 *
 * CommentLastReviewed: 2026-12-08
 */
@Component({
  selector: 'app-admin-agb-form',
  imports: [
    AgridataToggleComponent,
    ButtonComponent,
    ErrorOutletComponent,
    FaIconComponent,
    FormControlComponent,
    I18nDirective,
    LanguageTabDirective,
    LanguageTabsComponent,
    ModalComponent,
    ScrollFadeDirective,
    SidepanelComponent,
    ViewSectionDirective,
  ],
  templateUrl: './admin-agb-form.component.html',
})
export class AdminAgbFormComponent {
  // Injects
  private readonly agbService = inject(AgbService);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly errorService = inject(ErrorHandlerService);
  private readonly i18nService = inject(I18nService);
  private readonly injector = inject(Injector);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  // Constants
  protected readonly ButtonVariants = ButtonVariants;
  protected readonly ControlTypes = ControlTypes;
  protected readonly today = format(new Date(), 'yyyy-MM-dd'); // local date, <input type="date"> format
  protected readonly faSpinnerThird = faSpinnerThird;
  protected readonly WysiwygSize = WysiwygSize;

  // Input properties
  readonly agbId = input<string>();

  // Signals
  protected readonly hasEnforceConsentDate = signal(false);
  protected readonly isOpen = signal(false);
  protected readonly isPublishConfirmOpen = signal(false);
  protected readonly isPublishing = signal(false);

  protected readonly form = buildAgbForm(this.i18nService);
  protected readonly agbTextGroup = getFormGroup(this.form, 'agbText');
  private readonly languageTabs = viewChild(LanguageTabsComponent);

  // In create mode this loads the current revision, whose text the new one starts from.
  protected readonly fetchAgbRevisionResource = resource({
    params: () => this.agbId(),
    loader: ({ params }) =>
      params === AGB_NEW_ID
        ? this.agbService.fetchAgbs()
        : this.agbService.fetchAgbRevision(params),
  });

  // Computed Signals
  protected readonly isViewMode = computed(() => this.agbId() !== AGB_NEW_ID);

  protected readonly sidepanelTitle = computed(() =>
    this.i18nService.translate(
      this.isViewMode() ? 'admin-agbs.table.titleValue' : 'admin-agbs.form.title',
    ),
  );

  protected readonly validityLabel = computed(() => {
    const revision = this.fetchAgbRevisionResource.value();
    const from = formatDate(revision?.validFrom) ?? '';
    const to = formatDate(revision?.validTo);
    return to
      ? `${from} - ${to}`
      : this.i18nService.translate('admin-agbs.validity.openEnded', { date: from });
  });

  // Effects
  protected readonly fetchErrorHandler = createResourceErrorHandlerEffect(
    this.fetchAgbRevisionResource,
    this.errorService,
  );

  // The date only takes part in validation while the toggle is on.
  private readonly syncConsentDateEffect = effect(() => {
    const control = this.getControl('enforceConsentFrom');
    if (this.hasEnforceConsentDate()) control.enable();
    else control.disable();
  });

  private readonly fillFormEffect = effect(() => {
    // value() throws in error state, e.g. when no current revision exists yet.
    const revision = this.fetchAgbRevisionResource.hasValue()
      ? this.fetchAgbRevisionResource.value()
      : undefined;
    untracked(() => {
      if (revision && this.isViewMode()) {
        this.hasEnforceConsentDate.set(!!revision.enforceConsentFrom);
        populateFormFromDto(this.form, toAgbFormValue(revision), agbFormsModel);
        return;
      }
      // Create mode (the instance is reused when navigating from a viewed revision to `new`):
      // start from the current revision's text only.
      this.hasEnforceConsentDate.set(false);
      this.form.reset({
        ...EMPTY_AGB_FORM_VALUE,
        agbText: revision?.agbText ?? EMPTY_AGB_FORM_VALUE.agbText,
      });
    });
  });

  private readonly openAfterRender = afterNextRender(() => this.isOpen.set(true));

  protected closeSidepanel(refresh = false): void {
    void this.router.navigate(['/', ROUTE_PATHS.ADMIN_AGBS_PATH], {
      state: { [FORCE_RELOAD_AGB_REVISIONS_STATE_PARAM]: refresh },
    });
  }

  protected async confirmPublish(): Promise<void> {
    if (this.isPublishing()) return;
    const value = flattenFormGroup<AgbFormValue>(this.form, false);
    this.isPublishing.set(true);
    const created = await this.agbService
      .createAgbRevision(toAgbCreateDto(value, this.hasEnforceConsentDate()))
      .then(() => true)
      .catch((error: Error | HttpErrorResponse) => {
        this.handlePublishError(error);
        return false;
      });
    this.isPublishing.set(false);
    this.isPublishConfirmOpen.set(false);
    if (!created) return;
    this.toastService.show(
      this.i18nService.translate('admin-agbs.create.successTitle'),
      this.i18nService.translate('admin-agbs.create.successMessage', { version: value.version }),
      ToastType.Success,
    );
    this.closeSidepanel(true);
  }

  protected getControl(path: string) {
    return getFormControlWithMessages(this.form, path);
  }

  protected openPublishConfirm(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      this.languageTabs()?.activateFirstInvalid();
      this.scrollToError();
      return;
    }
    this.isPublishConfirmOpen.set(true);
  }

  private handlePublishError(error: Error | HttpErrorResponse): void {
    const type = getBackendErrorType(error);
    const versionError = type && AGB_VERSION_ERRORS[type];
    if (!versionError) {
      this.errorService.handleError(error);
      return;
    }
    const versionControl = this.getControl('version');
    versionControl.setErrors({ [versionError]: true });
    versionControl.markAsTouched();
    this.scrollToError();
  }

  /** Scrolls the sidepanel to the first field showing an error, once it is rendered. */
  private scrollToError(): void {
    afterNextRender(
      () =>
        this.elementRef.nativeElement
          .querySelector('app-form-control.has-error')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      { injector: this.injector },
    );
  }
}
