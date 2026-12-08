import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  contentChild,
  effect,
  inject,
  input,
  signal,
  TemplateRef,
} from '@angular/core';
import { FormGroup } from '@angular/forms';

import { I18nService } from '@/shared/i18n';
import { AgridataTabsComponent, Tab } from '@/shared/ui/agridata-tabs';

import { LanguageTabDirective } from './language-tab.directive';
import { availableLangs } from '../../../../transloco.config';

/**
 * Shows one tab per available language and renders the projected `appLanguageTab` template for
 * each of them. Inactive panels are only hidden, so their fields stay mounted. A tab is marked
 * with an error while its control in the given language group is touched and invalid.
 *
 * CommentLastReviewed: 2026-12-08
 */
@Component({
  selector: 'app-language-tabs',
  imports: [AgridataTabsComponent, NgTemplateOutlet],
  templateUrl: './language-tabs.component.html',
})
export class LanguageTabsComponent {
  // Injects
  private readonly i18nService = inject(I18nService);

  // Constants
  protected readonly availableLangs = availableLangs;

  // Input properties
  readonly group = input.required<FormGroup>();

  // Signals
  protected readonly activeLang = signal(this.i18nService.lang());
  protected readonly tabTemplate = contentChild.required(LanguageTabDirective, {
    read: TemplateRef,
  });
  private readonly formStateVersion = signal(0);

  // Computed Signals
  protected readonly tabs = computed<Tab[]>(() => {
    this.i18nService.lang();
    this.formStateVersion();
    const group = this.group();
    return availableLangs.map((lang) => {
      const control = group.get(lang);
      return {
        id: lang,
        label: this.i18nService.translate(`common.languages.${lang}`),
        hasError: !!control?.touched && !!control?.invalid,
      };
    });
  });

  // Effects
  // touched/status are not signals, so in zoneless change detection the error markers would not
  // update after markAllAsTouched() or typing. Listen on each language control: the group itself
  // emits no event on markAllAsTouched() once it is already touched.
  private readonly syncFormStateEffect = effect((onCleanup) => {
    const group = this.group();
    const subscriptions = availableLangs.map((lang) =>
      group
        .get(lang)
        ?.events.subscribe(() => this.formStateVersion.update((version) => version + 1)),
    );
    onCleanup(() => subscriptions.forEach((subscription) => subscription?.unsubscribe()));
  });

  /** Shows the first invalid language, so it is also the first visible error in DOM order. */
  activateFirstInvalid(): void {
    const group = this.group();
    const invalidLang = availableLangs.find((lang) => group.get(lang)?.invalid);
    if (invalidLang) this.activeLang.set(invalidLang);
  }
}
