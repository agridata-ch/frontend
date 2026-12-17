import { Injectable } from '@angular/core';
import { DefaultTranspiler } from '@jsverse/transloco';

/**
 * Extends DefaultTranspiler to preserve unresolved {{placeholders}} instead
 * of replacing them with an empty string (e.g. the literal `{{bur}}` in REST
 * template help texts). Replaces in a single pass over the original template,
 * so inserted param values are never scanned again, and only resolves own
 * properties of params and translation.
 *
 * CommentLastReviewed: 2026-12-17
 */
@Injectable()
export class SkipMissingParamTranspiler extends DefaultTranspiler {
  override transpile(opts: Parameters<DefaultTranspiler['transpile']>[0]): unknown {
    const { value, params = {}, translation, key } = opts;
    if (typeof value !== 'string') {
      return super.transpile(opts);
    }

    return value.replace(this.interpolationMatcher, (fullMatch, rawKey: string) => {
      const paramKey = rawKey.trim();
      if (Object.hasOwn(params, paramKey)) {
        return String(params[paramKey]);
      }
      if (Object.hasOwn(translation, paramKey)) {
        return String(this.transpile({ params, translation, key, value: translation[paramKey] }));
      }
      return fullMatch;
    });
  }
}
