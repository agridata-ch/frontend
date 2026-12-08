import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { By } from '@angular/platform-browser';

import { createTranslocoTestingModule } from '@/shared/testing/transloco-testing.module';
import { AgridataTabsComponent } from '@/shared/ui/agridata-tabs';

import { LanguageTabDirective } from './language-tab.directive';
import { LanguageTabsComponent } from './language-tabs.component';
import { availableLangs } from '../../../../transloco.config';

@Component({
  imports: [LanguageTabDirective, LanguageTabsComponent],
  template: `
    <app-language-tabs [group]="group()">
      <ng-template appLanguageTab let-lang>
        <span [attr.data-testid]="'content-' + lang">{{ lang }}</span>
      </ng-template>
    </app-language-tabs>
  `,
})
class TestHostComponent {
  readonly group = signal(
    new FormGroup(
      Object.fromEntries(
        availableLangs.map((lang) => [lang, new FormControl('', Validators.required)]),
      ),
    ),
  );
}

describe('LanguageTabsComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let component: LanguageTabsComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestHostComponent, createTranslocoTestingModule()],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    fixture.detectChanges();
    component = fixture.debugElement.query(By.directive(LanguageTabsComponent)).componentInstance;
  });

  it('should render one tab and one template per language', () => {
    expect(component['tabs']().map((tab) => tab.id)).toEqual(availableLangs);
    for (const lang of availableLangs) {
      expect(
        fixture.nativeElement.querySelector(`[data-testid="content-${lang}"]`)?.textContent,
      ).toBe(lang);
    }
  });

  it('should start on the first language and switch on tab change', async () => {
    expect(component['activeLang']()).toBe(availableLangs[0]);

    const tabs = fixture.debugElement.query(By.directive(AgridataTabsComponent));
    tabs.componentInstance.activeTabId.set(availableLangs[1]);
    await fixture.whenStable();

    expect(component['activeLang']()).toBe(availableLangs[1]);
  });

  it('should not mark untouched invalid languages as erroneous', () => {
    expect(component['tabs']().some((tab) => tab.hasError)).toBe(false);
  });

  it('should mark only the invalid languages once the group is touched', async () => {
    const group = fixture.componentInstance.group();
    group.get(availableLangs[0])?.setValue('filled');
    group.markAllAsTouched();
    await fixture.whenStable();

    const errors = component['tabs']().map((tab) => tab.hasError);
    expect(errors).toEqual(availableLangs.map((_, index) => index !== 0));
  });

  it('should mark invalid languages when the group was already touched before', async () => {
    const group = fixture.componentInstance.group();
    group.get(availableLangs[0])?.markAsTouched();
    await fixture.whenStable();
    expect(component['tabs']().filter((tab) => tab.hasError)).toHaveLength(1);

    group.markAllAsTouched();
    await fixture.whenStable();

    expect(component['tabs']().every((tab) => tab.hasError)).toBe(true);
  });

  describe('activateFirstInvalid', () => {
    it('should activate the first invalid language when the active one is valid', () => {
      const group = fixture.componentInstance.group();
      group.get(availableLangs[0])?.setValue('filled');

      component.activateFirstInvalid();

      expect(component['activeLang']()).toBe(availableLangs[1]);
    });

    it('should activate the first invalid language even when the active one is invalid', () => {
      component['activeLang'].set(availableLangs[2]);

      component.activateFirstInvalid();

      expect(component['activeLang']()).toBe(availableLangs[0]);
    });

    it('should keep the active language when all languages are valid', () => {
      const group = fixture.componentInstance.group();
      for (const lang of availableLangs) group.get(lang)?.setValue('filled');
      component['activeLang'].set(availableLangs[1]);

      component.activateFirstInvalid();

      expect(component['activeLang']()).toBe(availableLangs[1]);
    });
  });

  it('should clear the error marker when the language becomes valid', async () => {
    const group = fixture.componentInstance.group();
    group.markAllAsTouched();
    await fixture.whenStable();
    group.get(availableLangs[1])?.setValue('filled');
    await fixture.whenStable();

    expect(component['tabs']()[1].hasError).toBe(false);
  });
});
