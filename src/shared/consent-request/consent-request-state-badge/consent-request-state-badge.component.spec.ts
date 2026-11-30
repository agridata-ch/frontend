import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';

import { ConsentRequestAggregationStateEnum, ConsentRequestStateEnum } from '@/entities/openapi';
import { ConsentRequestStateBadgeComponent } from '@/shared/consent-request';
import { createTranslocoTestingModule } from '@/shared/testing/transloco-testing.module';
import { BadgeVariant } from '@/shared/ui/badge';

const translations = (opened: string, granted: string, unknown: string) => ({
  'consent-request': {
    stateCode: {
      OPENED: opened,
      GRANTED: granted,
      UNKNOWN: unknown,
      tooltip: { GRANTED: `${granted} {{date}}` },
    },
  },
});

describe('ConsentRequestStateBadgeComponent', () => {
  let fixture: ComponentFixture<ConsentRequestStateBadgeComponent>;
  let component: ConsentRequestStateBadgeComponent;
  let componentRef: ComponentRef<ConsentRequestStateBadgeComponent>;
  let transloco: TranslocoService;

  const wrapper = (): HTMLElement => fixture.nativeElement.querySelector('span');
  const badgeText = (): string =>
    fixture.nativeElement.querySelector('app-agridata-badge').textContent.trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        ConsentRequestStateBadgeComponent,
        createTranslocoTestingModule({
          langs: {
            de: translations('Offen', 'Erteilt', 'Unbekannt'),
            fr: translations('Ouvert', 'Accordé', 'Inconnu'),
          },
          translocoConfig: { availableLangs: ['de', 'fr'], reRenderOnLangChange: true },
        }),
      ],
    }).compileComponents();

    transloco = TestBed.inject(TranslocoService);
    transloco.setActiveLang('de');
    fixture = TestBed.createComponent(ConsentRequestStateBadgeComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
  });

  it('shows the translated state label', async () => {
    componentRef.setInput('stateCode', ConsentRequestStateEnum.Opened);
    await fixture.whenStable();

    expect(badgeText()).toBe('Offen');
  });

  it('falls back to the unknown label without a state', async () => {
    await fixture.whenStable();

    expect(badgeText()).toBe('Unbekannt');
  });

  it('re-translates the label and tooltip when the language changes', async () => {
    componentRef.setInput('stateCode', ConsentRequestStateEnum.Granted);
    componentRef.setInput('lastStateChangeDate', '2026-10-01T10:00:00Z');
    await fixture.whenStable();
    expect(badgeText()).toBe('Erteilt');
    expect(wrapper().getAttribute('aria-label')).toContain('Erteilt');

    transloco.setActiveLang('fr');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(badgeText()).toBe('Accordé');
    expect(wrapper().getAttribute('aria-label')).toContain('Accordé');
  });

  it.each([
    ConsentRequestStateEnum.Granted,
    ConsentRequestStateEnum.Declined,
    ConsentRequestStateEnum.LegallyPermitted,
    ConsentRequestAggregationStateEnum.PartiallyGranted,
  ])('uses the decision date tooltip key for %s', (stateCode) => {
    componentRef.setInput('stateCode', stateCode);
    componentRef.setInput('lastStateChangeDate', '2026-10-01T10:00:00Z');

    expect(component['tooltipKey']()).toBe(`consent-request.stateCode.tooltip.${stateCode}`);
  });

  it.each([
    undefined,
    ConsentRequestStateEnum.Opened,
    ConsentRequestAggregationStateEnum.PartiallyOpened,
  ])('shows no tooltip for %s', (stateCode) => {
    componentRef.setInput('stateCode', stateCode);
    componentRef.setInput('lastStateChangeDate', '2026-10-01T10:00:00Z');

    expect(component['tooltipKey']()).toBe('');
  });

  it('shows no tooltip for a dated state without a date', () => {
    componentRef.setInput('stateCode', ConsentRequestStateEnum.Granted);

    expect(component['tooltipKey']()).toBe('');
  });

  it('derives the variant from the state code', () => {
    componentRef.setInput('stateCode', ConsentRequestStateEnum.Granted);

    expect(component['variant']()).toBe(BadgeVariant.SUCCESS);
  });

  describe('accessibility attributes', () => {
    it('makes the badge focusable and labelled when it has a tooltip', async () => {
      componentRef.setInput('stateCode', ConsentRequestStateEnum.Granted);
      componentRef.setInput('lastStateChangeDate', '2026-10-01T10:00:00Z');
      await fixture.whenStable();

      expect(wrapper().getAttribute('tabindex')).toBe('0');
      expect(wrapper().getAttribute('aria-label')).toBe(`Erteilt ${component['formattedDate']()}`);
    });

    it('adds no tabindex or aria-label without a tooltip', async () => {
      componentRef.setInput('stateCode', ConsentRequestStateEnum.Opened);
      await fixture.whenStable();

      expect(wrapper().hasAttribute('tabindex')).toBe(false);
      expect(wrapper().hasAttribute('aria-label')).toBe(false);
    });
  });
});
