import { Location } from '@angular/common';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { REDIRECT_URI_STATE_KEY } from '@/shared/lib/redirect-uri.helper';
import { createTranslocoTestingModule } from '@/shared/testing/transloco-testing.module';
import { ReturnToAppComponent } from '@/shared/ui/return-to-app';

import { ExternalServiceErrorPage } from './external-service-error.page';

describe('ExternalServiceErrorPage', () => {
  let component: ExternalServiceErrorPage;
  let fixture: ComponentFixture<ExternalServiceErrorPage>;

  async function setup(state: unknown = null): Promise<void> {
    await TestBed.configureTestingModule({
      imports: [
        ExternalServiceErrorPage,
        createTranslocoTestingModule({
          langs: {
            de: {},
          },
        }),
      ],
      providers: [{ provide: Location, useValue: { getState: () => state } }],
    }).compileComponents();

    fixture = TestBed.createComponent(ExternalServiceErrorPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  }

  it('should create', async () => {
    await setup();
    expect(component).toBeTruthy();
  });

  it('offers an unverified return to the app when the guard passed a redirect uri', async () => {
    await setup({ [REDIRECT_URI_STATE_KEY]: 'https://example.ch/back' });

    const returnToApp = fixture.debugElement.query(By.directive(ReturnToAppComponent));

    expect(returnToApp.componentInstance.url()).toBe('https://example.ch/back');
    expect(returnToApp.componentInstance.verified()).toBe(false);
  });

  it('offers no return without guard state', async () => {
    await setup();

    expect(fixture.debugElement.query(By.directive(ReturnToAppComponent))).toBeNull();
  });
});
