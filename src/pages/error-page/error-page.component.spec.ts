import { Location } from '@angular/common';
import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';

import { ErrorDto } from '@/shared/error/error-dto';
import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { REDIRECT_URI_STATE_KEY } from '@/shared/lib/redirect-uri.helper';
import {
  createMockErrorHandlerService,
  DummyComponent,
  MockErrorHandlerService,
} from '@/shared/testing/mocks';
import { createTranslocoTestingModule } from '@/shared/testing/transloco-testing.module';
import { ReturnToAppComponent } from '@/shared/ui/return-to-app';

import { ErrorPage } from './error-page.component';

function createError(id: string, isHandled: boolean): ErrorDto {
  return {
    id,
    i18nTitle: { i18n: 'title' },
    i18nReason: { i18n: 'reason' },
    originalError: new Error('boom'),
    timestamp: new Date(),
    isHandled,
  };
}

describe('ErrorPageComponent', () => {
  let component: ErrorPage;
  let fixture: ComponentFixture<ErrorPage>;
  let errorService: MockErrorHandlerService;
  let errorsSignal: ReturnType<typeof signal<ErrorDto[]>>;
  let router: Router;

  async function setup(state: unknown = null): Promise<void> {
    errorService = createMockErrorHandlerService();
    errorsSignal = signal<ErrorDto[]>([]);
    errorService.getAllErrors.mockReturnValue(errorsSignal);

    await TestBed.configureTestingModule({
      imports: [ErrorPage, createTranslocoTestingModule({ langs: { de: {} } })],
      providers: [
        { provide: ErrorHandlerService, useValue: errorService },
        provideRouter([{ path: '', component: DummyComponent }]),
        { provide: Location, useValue: { getState: () => state } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ErrorPage);
    component = fixture.componentInstance;
    router = TestBed.inject(Router);
    fixture.detectChanges();
  }

  beforeEach(() => setup());

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('exposes only unhandled errors', () => {
    errorsSignal.set([createError('1', false), createError('2', true)]);

    expect(component['errors']()).toHaveLength(1);
    expect(component['errors']()[0].id).toBe('1');
  });

  it('marks all errors as handled when closing', () => {
    component['closeErrors']();

    expect(errorService.markAllAsHandled).toHaveBeenCalledTimes(1);
  });

  it('marks errors handled and navigates home on back', () => {
    const navSpy = vi.spyOn(router, 'navigate');

    component['back']();

    expect(errorService.markAllAsHandled).toHaveBeenCalledTimes(1);
    expect(navSpy).toHaveBeenCalledWith(['/']);
  });

  it('offers an unverified return to the app when the guard passed a redirect uri', async () => {
    TestBed.resetTestingModule();
    await setup({ [REDIRECT_URI_STATE_KEY]: 'https://example.ch/back' });
    errorsSignal.set([createError('1', false)]);
    fixture.detectChanges();

    const returnToApp = fixture.debugElement.query(By.directive(ReturnToAppComponent));

    expect(returnToApp.componentInstance.url()).toBe('https://example.ch/back');
    expect(returnToApp.componentInstance.verified()).toBe(false);
  });

  it('offers no return without a shown error, e.g. after a reload or once closed', async () => {
    TestBed.resetTestingModule();
    await setup({ [REDIRECT_URI_STATE_KEY]: 'https://example.ch/back' });
    errorsSignal.set([createError('1', true)]);
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.directive(ReturnToAppComponent))).toBeNull();
  });

  it('offers no return without guard state, e.g. a crafted /error?redirect_uri= url', () => {
    expect(fixture.debugElement.query(By.directive(ReturnToAppComponent))).toBeNull();
  });
});
