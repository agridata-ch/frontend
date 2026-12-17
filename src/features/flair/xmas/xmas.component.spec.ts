import { ComponentFixture, TestBed } from '@angular/core/testing';

import { XmasComponent } from './xmas.component';

describe('XmasComponent', () => {
  const root = document.documentElement;
  let fixture: ComponentFixture<XmasComponent>;
  let header: HTMLElement;

  const rub = (target: HTMLElement, reversals: number) => {
    for (let i = 0; i <= reversals; i++) {
      target.dispatchEvent(
        new MouseEvent('pointermove', { clientX: i % 2 === 0 ? 0 : 50, bubbles: true }),
      );
    }
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    root.className = '';
    // jsdom has neither Web Animations nor matchMedia (used by the trees)
    Element.prototype.animate = vi.fn().mockReturnValue({ cancel: vi.fn() });
    window.matchMedia = vi.fn().mockReturnValue({ matches: false });
    header = document.createElement('app-header-widget');
    document.body.appendChild(header);

    await TestBed.configureTestingModule({ imports: [XmasComponent] }).compileComponents();
    fixture = TestBed.createComponent(XmasComponent);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    fixture.destroy();
    header.remove();
    vi.useRealTimers();
  });

  describe('snowstorm', () => {
    it('should start when rubbing the header and end after a while', () => {
      rub(header, 6);

      expect(root.classList.contains('xmas-storm')).toBe(true);

      vi.advanceTimersByTime(8000);

      expect(root.classList.contains('xmas-storm')).toBe(false);
    });

    it('should not start when rubbing too little', () => {
      rub(header, 5);

      expect(root.classList.contains('xmas-storm')).toBe(false);
    });

    it('should not start when rubbing outside the header', () => {
      rub(document.body, 6);

      expect(root.classList.contains('xmas-storm')).toBe(false);
    });

    it('should stop a running storm when the mode is turned off', () => {
      rub(header, 6);

      fixture.destroy();

      expect(root.classList.contains('xmas-storm')).toBe(false);
    });
  });
});
