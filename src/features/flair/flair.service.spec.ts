import { TestBed } from '@angular/core/testing';

import { FLAIR_MODES, FlairMode } from './flair-modes';
import { FlairService } from './flair.service';

describe('FlairService', () => {
  const root = document.documentElement;
  const codeword = FLAIR_MODES[FlairMode.Xmas].codeword;
  let service: FlairService;

  const type = (text: string, target: EventTarget = document.body) => {
    for (const key of text) {
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    }
  };

  const startService = () => {
    service = TestBed.inject(FlairService);
    service.start();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 15));
    localStorage.clear();
    root.className = '';
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  describe('codeword', () => {
    beforeEach(() => startService());

    it('should activate the mode, set its class and persist it', () => {
      type(codeword);

      expect(service.activeMode()).toBe(FlairMode.Xmas);
      expect(root.classList.contains(FlairMode.Xmas)).toBe(true);
      expect(localStorage.getItem('agridata-flair')).toBe(FlairMode.Xmas);
    });

    it('should turn the mode off when typed again, case-insensitive', () => {
      type(codeword);
      type(codeword.toUpperCase());

      expect(service.activeMode()).toBeNull();
      expect(root.classList.contains(FlairMode.Xmas)).toBe(false);
      expect(localStorage.getItem('agridata-flair')).toBeNull();
    });

    it('should ignore typing inside form fields', () => {
      const input = document.createElement('input');
      document.body.appendChild(input);

      type(codeword, input);

      expect(service.activeMode()).toBeNull();
      input.remove();
    });

    it('should ignore an interrupted codeword', () => {
      type(`${codeword.slice(0, 3)} ${codeword.slice(3)}`);

      expect(service.activeMode()).toBeNull();
    });
  });

  describe('availability window (December)', () => {
    it.each([
      ['December 1st', new Date(2026, 11, 1, 0, 0)],
      ['December 31st', new Date(2026, 11, 31, 23, 59)],
    ])('should activate on %s', (_label, date) => {
      vi.setSystemTime(date);
      startService();

      type(codeword);

      expect(service.activeMode()).toBe(FlairMode.Xmas);
    });

    it.each([
      ['November 30th', new Date(2026, 10, 30, 23, 59)],
      ['January 1st', new Date(2027, 0, 1, 0, 0)],
    ])('should ignore the codeword on %s', (_label, date) => {
      vi.setSystemTime(date);
      startService();

      type(codeword);

      expect(service.activeMode()).toBeNull();
      expect(localStorage.getItem('agridata-flair')).toBeNull();
    });

    it('should still turn the mode off after the window has ended', () => {
      startService();
      type(codeword);
      vi.setSystemTime(new Date(2027, 0, 1));

      type(codeword);

      expect(service.activeMode()).toBeNull();
    });
  });

  describe('persistence', () => {
    it('should restore the stored mode on start', () => {
      localStorage.setItem('agridata-flair', FlairMode.Xmas);

      startService();

      expect(service.activeMode()).toBe(FlairMode.Xmas);
      expect(root.classList.contains(FlairMode.Xmas)).toBe(true);
    });

    it('should not restore the stored mode outside its window', () => {
      vi.setSystemTime(new Date(2027, 0, 2));
      localStorage.setItem('agridata-flair', FlairMode.Xmas);

      startService();

      expect(service.activeMode()).toBeNull();
      expect(root.className).toBe('');
    });

    it('should ignore an unknown stored value', () => {
      localStorage.setItem('agridata-flair', 'true');

      startService();

      expect(service.activeMode()).toBeNull();
    });
  });
});
