import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';

import { DataRequestStateEnum } from '@/entities/openapi';
import { DataRequestStateBadgeComponent } from '@/shared/data-request';
import { createTranslocoTestingModule } from '@/shared/testing/transloco-testing.module';
import { BadgeVariant } from '@/shared/ui/badge';

const translations = (active: string, terminationPending: string) => ({
  'data-request': {
    stateCode: {
      ACTIVE: active,
      TERMINATION_PENDING: `${terminationPending} {{date}}`,
    },
  },
});

describe('DataRequestStateBadgeComponent', () => {
  let fixture: ComponentFixture<DataRequestStateBadgeComponent>;
  let component: DataRequestStateBadgeComponent;
  let componentRef: ComponentRef<DataRequestStateBadgeComponent>;
  let transloco: TranslocoService;

  const badgeText = (): string =>
    fixture.nativeElement.querySelector('app-agridata-badge').textContent.trim();

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        DataRequestStateBadgeComponent,
        createTranslocoTestingModule({
          langs: {
            de: translations('Aktiv', 'Kündigung bis'),
            fr: translations('Actif', 'Résiliation au'),
          },
          translocoConfig: { availableLangs: ['de', 'fr'], reRenderOnLangChange: true },
        }),
      ],
    }).compileComponents();

    transloco = TestBed.inject(TranslocoService);
    transloco.setActiveLang('de');
    fixture = TestBed.createComponent(DataRequestStateBadgeComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
  });

  it('shows the translated state label', async () => {
    componentRef.setInput('stateCode', DataRequestStateEnum.Active);
    await fixture.whenStable();

    expect(badgeText()).toBe('Aktiv');
  });

  it('shows the formatted notice period end for a pending termination', async () => {
    componentRef.setInput('stateCode', DataRequestStateEnum.TerminationPending);
    componentRef.setInput('terminationPeriodUntil', '2027-01-14');
    await fixture.whenStable();

    expect(badgeText()).toBe('Kündigung bis 14.01.2027');
  });

  it('shows no text without a state code', async () => {
    await fixture.whenStable();

    expect(component['textKey']()).toBe('');
    expect(badgeText()).toBe('');
  });

  it('re-translates the label when the language changes', async () => {
    componentRef.setInput('stateCode', DataRequestStateEnum.Active);
    await fixture.whenStable();
    expect(badgeText()).toBe('Aktiv');

    transloco.setActiveLang('fr');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(badgeText()).toBe('Actif');
  });

  it.each([
    [DataRequestStateEnum.Active, BadgeVariant.SUCCESS],
    [DataRequestStateEnum.TerminationPending, BadgeVariant.WARNING],
  ])('derives the variant for %s', (stateCode, variant) => {
    componentRef.setInput('stateCode', stateCode);

    expect(component['variant']()).toBe(variant);
  });
});
