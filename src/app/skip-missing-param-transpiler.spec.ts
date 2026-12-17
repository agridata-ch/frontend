import { TestBed } from '@angular/core/testing';

import { SkipMissingParamTranspiler } from './skip-missing-param-transpiler';

describe('SkipMissingParamTranspiler', () => {
  let transpiler: SkipMissingParamTranspiler;

  const translation = { 'other.key': 'Other {{ name }}' };

  const transpile = (value: unknown, params: Record<string, unknown> = {}): unknown =>
    transpiler.transpile({ value, params, translation, key: 'test.key' });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [SkipMissingParamTranspiler] });
    transpiler = TestBed.inject(SkipMissingParamTranspiler);
  });

  describe('substitution', () => {
    it('should replace a known param', () => {
      expect(transpile('Hello {{ name }}', { name: 'Alice' })).toBe('Hello Alice');
    });

    it('should keep an unknown placeholder as is', () => {
      expect(transpile('z.B. /api/v1/bur/{{bur}}/nutztiere')).toBe(
        'z.B. /api/v1/bur/{{bur}}/nutztiere',
      );
    });

    it('should resolve a translation key referenced by the template', () => {
      expect(transpile('See {{ other.key }}', { name: 'Bob' })).toBe('See Other Bob');
    });

    it('should delegate non-string values to the default transpiler', () => {
      expect(transpile(['Hi {{ name }}'], { name: 'Eve' })).toEqual(['Hi Eve']);
    });
  });

  describe('untrusted param values', () => {
    it('should not rescan a param value that contains its own placeholder', () => {
      expect(transpile('Request {{ requestName }}', { requestName: '{{requestName}}' })).toBe(
        'Request {{requestName}}',
      );
    });

    it('should not resolve params that reference each other', () => {
      expect(transpile('{{a}} / {{b}}', { a: '{{b}}', b: '{{a}}' })).toBe('{{b}} / {{a}}');
    });

    it('should not resolve a translation key injected via a param value', () => {
      expect(transpile('Name: {{ name }}', { name: '{{ other.key }}' })).toBe(
        'Name: {{ other.key }}',
      );
    });

    it.each(['constructor', 'toString', '__proto__'])(
      'should keep inherited member {{%s}} as is',
      (member) => {
        expect(transpile(`{{${member}}}`)).toBe(`{{${member}}}`);
      },
    );
  });
});
