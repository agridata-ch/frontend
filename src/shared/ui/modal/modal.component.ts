import { DOCUMENT } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { faClose } from '@awesome.me/kit-0b6d1ed528/icons/classic/regular';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';

import { I18nPipe } from '@/shared/i18n';
import { ScrollFadeDirective } from '@/shared/scroll-fade';
import { ButtonComponent, ButtonVariants } from '@/shared/ui/button';
import { lockPageScroll } from '@/shared/utils';

import { ModalSize } from './modal.model';

const TABBABLE =
  'a[href], button:not([tabindex="-1"]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

/**
 * A reusable modal component that can display content in a modal dialog. It includes a close
 * button, a title, the projected body and an optional `footer` slot for the action buttons, and
 * emits an event when the popup is closed. `size` picks the width: `Action` for short decisions,
 * `View` for read-heavy content. The visibility of the popup is controlled by an input model.
 *
 * CommentLastReviewed: 2026-12-02
 */
@Component({
  selector: 'app-modal',
  imports: [FaIconComponent, ButtonComponent, I18nPipe, ScrollFadeDirective],
  templateUrl: './modal.component.html',
})
export class ModalComponent {
  // Injects
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly host = inject(ElementRef<HTMLElement>);

  // Input properties
  readonly title = input<string>('title');
  readonly showCloseButton = input<boolean>(true);
  readonly dataTestId = input<string | undefined>();
  readonly size = input<ModalSize>(ModalSize.Action);

  // Model properties
  readonly open = model();

  // Output properties
  readonly closed = output<boolean>();

  protected readonly ButtonVariants = ButtonVariants;
  protected readonly closeIcon = faClose;

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  // Ancestors of the last element focused outside the modal (closest first), for when the opener is
  // gone by the time the modal closes (a row menu closes in the same render pass that opens the
  // modal) and the native focus restore of `close()` lands on <body>.
  private lastFocusPath: HTMLElement[] = [];

  // Modals without a close button (e.g. a redirect notice) wrap their content instead of
  // reserving the min-height.
  protected readonly containerClass = computed(() => {
    const width = this.size() === ModalSize.View ? 'sm:w-3xl' : 'sm:w-xl';
    return this.showCloseButton() ? `${width} sm:min-h-100` : width;
  });

  // showModal() renders the dialog in the top layer (above any containing block, with ::backdrop),
  // makes the page inert and restores focus to the opener on close().
  private readonly showDialog = afterRenderEffect((onCleanup) => {
    if (!this.open()) return;
    const dialog = this.dialog().nativeElement;
    // showModal() focuses the first focusable child (the close button), so screen readers would
    // announce "close" instead of the dialog. Inert during showModal() leaves nothing to focus.
    dialog.inert = true;
    dialog.showModal();
    dialog.inert = false;
    dialog.focus();
    onCleanup(() => {
      dialog.close();
      // The opener is gone (else close() restores it natively, e.g. the item of a row menu that
      // closed, or a deleted row): focus the first tabbable element in its closest ancestor still
      // on the page, so Tab continues from there instead of from the end of the body.
      if (this.document.activeElement === this.document.body) {
        this.lastFocusPath
          .find((el) => el.isConnected)
          ?.querySelector<HTMLElement>(TABBABLE)
          ?.focus();
      }
    });
  });

  // Lock background scrolling while the modal is open so the page behind it stays put.
  private readonly bodyScrollLock = effect((onCleanup) => {
    if (!this.open()) return;
    onCleanup(lockPageScroll(this.document));
  });

  private readonly trackFocus = ((): void => {
    const handler = (event: FocusEvent): void => {
      if (event.target instanceof Node && this.host.nativeElement.contains(event.target)) return;
      const body = this.document.body;
      this.lastFocusPath = event
        .composedPath()
        .filter(
          (el): el is HTMLElement => el instanceof HTMLElement && el !== body && body.contains(el),
        );
    };
    this.document.addEventListener('focusin', handler, { capture: true });
    this.destroyRef.onDestroy(() =>
      this.document.removeEventListener('focusin', handler, { capture: true }),
    );
  })();

  close() {
    this.open.set(false);
    this.closed.emit(true);
  }

  // Focus stays inside the modal dialog, so stopping Escape here keeps it from reaching listeners
  // behind the modal (e.g. the sidepanel's document keydown handler that would close the panel).
  // preventDefault() suppresses the native cancel, which would close the dialog behind `open`.
  protected handleEscape(event: Event) {
    event.stopPropagation();
    event.preventDefault();
    if (this.showCloseButton()) {
      this.close();
    }
  }

  // The browser can close the dialog itself (e.g. the Android back gesture when the cancel is not
  // cancelable); keep `open` in sync so the scroll lock is released and the next open works.
  protected handleNativeClose(dialog: HTMLDialogElement) {
    if (this.open() && !dialog.open) {
      this.close();
    }
  }
}
