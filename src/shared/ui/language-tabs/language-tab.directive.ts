import { Directive } from '@angular/core';

/**
 * Marks the template rendered per language inside `app-language-tabs` and types its `let-lang`
 * context as the language code.
 *
 * CommentLastReviewed: 2026-12-08
 */
@Directive({
  selector: 'ng-template[appLanguageTab]',
})
export class LanguageTabDirective {
  static ngTemplateContextGuard(
    _dir: LanguageTabDirective,
    _ctx: unknown,
  ): _ctx is { $implicit: string } {
    return true;
  }
}
