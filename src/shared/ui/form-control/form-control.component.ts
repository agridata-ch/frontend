import {
  booleanAttribute,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { AbstractControl, ReactiveFormsModule } from '@angular/forms';
import { faEdit } from '@awesome.me/kit-0b6d1ed528/icons/classic/regular';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';

import { I18nPipe } from '@/shared/i18n';
import { FormControlWithMessages, getErrorMessage } from '@/shared/lib/form.helper';
import { TooltipDirective } from '@/shared/tooltip';
import { AgridataDatepickerComponent } from '@/shared/ui/agridata-datepicker';
import { AgridataDigitInputComponent } from '@/shared/ui/agridata-digit-input';
import { AgridataInputComponent } from '@/shared/ui/agridata-input';
import {
  AgridataMultiSelectComponent,
  MultiSelectCategory,
  MultiSelectOption,
} from '@/shared/ui/agridata-multi-select';
import {
  AgridataRadioGroupComponent,
  AgridataRadioGroupOption,
} from '@/shared/ui/agridata-radio-group';
import { AgridataSelectComponent } from '@/shared/ui/agridata-select';
import { AgridataTextareaComponent } from '@/shared/ui/agridata-textarea';
import { AgridataWysiwygComponent, WysiwygSize } from '@/shared/ui/agridata-wysiwyg';
import { ButtonComponent, ButtonSize, ButtonVariants } from '@/shared/ui/button';

import { ControlTypes } from './form-control.model';

/**
 * Implements the core logic of the form control wrapper. It dynamically renders the appropriate
 * input type based on configuration, handles validation states, retrieves error messages, and
 * displays helper text. It integrates with Angular reactive forms and provides hooks for blur
 * events and accessibility attributes.
 *
 * CommentLastReviewed: 2026-12-08
 */
@Component({
  selector: 'app-form-control',
  host: { '[class.has-error]': 'hasError()' },
  imports: [
    ReactiveFormsModule,
    AgridataMultiSelectComponent,
    AgridataRadioGroupComponent,
    AgridataTextareaComponent,
    AgridataSelectComponent,
    AgridataInputComponent,
    AgridataDatepickerComponent,
    AgridataDigitInputComponent,
    AgridataWysiwygComponent,
    ButtonComponent,
    I18nPipe,
    FontAwesomeModule,
    TooltipDirective,
  ],
  templateUrl: './form-control.component.html',
})
export class FormControlComponent {
  readonly categories = input<MultiSelectCategory[]>([]);
  readonly control = input<FormControlWithMessages>();
  readonly controlType = input<ControlTypes>(ControlTypes.INPUT);
  readonly disabled = input<boolean>(false);
  readonly disabledInfo = input<string>('');
  readonly helperText = input<string>('');
  readonly id = input<string>();
  readonly inputClass = input<string>('');
  readonly inputPrefix = input<string>('');
  readonly label = input<string>();
  readonly options = input<MultiSelectOption[]>([]);
  readonly pattern = input<string | RegExp>('');
  readonly placeholder = input<string>('');
  readonly radioOptions = input<readonly AgridataRadioGroupOption[]>([]);
  readonly length = input<number>(1);
  readonly min = input<string | null>(null);
  readonly singleCategorySelection = input<boolean>(false);
  readonly type = input<'text' | 'number'>('text');
  readonly wysiwygSize = input<WysiwygSize>(WysiwygSize.Medium);
  readonly isViewMode = input(false, { transform: booleanAttribute });
  readonly allowHeadings = input(false, { transform: booleanAttribute });
  readonly hideLabel = input(false, { transform: booleanAttribute });
  readonly isWysiwyg = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly showEditButton = input(false, { transform: booleanAttribute });

  readonly handleBlur = output<void>();
  readonly editAction = output<void>();
  readonly saveAction = output<void>();
  readonly cancelAction = output<void>();

  protected readonly ControlTypes = ControlTypes;
  protected readonly ButtonSize = ButtonSize;
  protected readonly ButtonVariants = ButtonVariants;
  protected readonly editIcon = faEdit;
  protected readonly WysiwygSize = WysiwygSize;

  // Signals
  protected readonly hasError = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly controlDisabled = signal(false);

  // Computed Signals
  // Treat a disabled bound control as disabled without requiring the caller to also pass [disabled]:
  // control.disable() then greys and blocks every field type (incl. the custom select, which has no
  // ControlValueAccessor). The [disabled] input still works for pure UI gates that don't disable the control.
  protected readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());

  // Lets the WYSIWYG or other special input reference the label through aria-labelledby: <label for> can't name its div host.
  protected readonly labelId = computed(() => (this.id() ? `${this.id()}-label` : undefined));

  // Lets a field reference the error/helper text through aria-describedby.
  protected readonly messageId = computed(() => (this.id() ? `${this.id()}-message` : undefined));

  // Surface the reason a field is locked, like app-agridata-button's disabledInfo. View mode is not a
  // lock, so it deliberately does not trigger this.
  protected readonly disabledTooltip = computed(
    () => (this.isDisabled() && this.disabledInfo()) || '',
  );

  // Effects
  // The control's touched/status state is not a signal, so in zoneless change detection a
  // markAllAsTouched() or blur would not re-render the error state. Feed the state signals from the
  // control's events stream so hasError()/errorMessage()/controlDisabled() stay reactive.
  private readonly syncErrorStateEffect = effect((onCleanup) => {
    const control = this.control();
    const update = () => {
      const invalid = (control?.touched && control?.invalid) ?? false;
      this.hasError.set(invalid);
      this.errorMessage.set(
        invalid && control?.errors
          ? getErrorMessage(control, Object.keys(control.errors)[0])
          : null,
      );
      this.controlDisabled.set(control?.disabled ?? false);
    };
    update();
    const subscription = control?.events.subscribe(update);
    onCleanup(() => subscription?.unsubscribe());
  });

  getMaxCharacters() {
    const control = this.control();

    // First check if the maxLength was directly set on the control
    if (control?.maxLength) {
      return control.maxLength;
    }

    if (control?.validator) {
      const result = control.validator({ value: 'x'.repeat(100_000) } as AbstractControl);
      const requiredLength = result?.['maxlength']?.requiredLength;
      if (requiredLength != null) {
        return requiredLength as number;
      }
    }

    // For specific known controls, provide hardcoded values
    // This allows us to display character count without complex validator inspection
    return this.controlType() === ControlTypes.TEXT_AREA && this.id() === 'contactFormMessage'
      ? 500
      : null;
  }
}
