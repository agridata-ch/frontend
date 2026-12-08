import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';

import { AgbService } from '@/entities/api';
import { ExceptionEnum } from '@/entities/openapi';
import { ROUTE_PATHS } from '@/shared/constants/constants';
import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { ErrorOutletComponent } from '@/shared/error-alert-outlet/error-outlet.component';
import { getErrorMessage } from '@/shared/lib/form.helper';
import {
  createMockAgbService,
  createMockErrorHandlerService,
  createMockToastService,
  MockAgbService,
  MockErrorHandlerService,
  MockToastService,
  mockAgbRevision,
} from '@/shared/testing/mocks';
import { createTranslocoTestingModule } from '@/shared/testing/transloco-testing.module';
import { ToastService } from '@/shared/toast';
import { LanguageTabsComponent } from '@/shared/ui/language-tabs';

import { AdminAgbFormComponent } from './admin-agb-form.component';
import { AGB_NEW_ID, FORCE_RELOAD_AGB_REVISIONS_STATE_PARAM } from './admin-agb-form.model';
import { availableLangs } from '../../../transloco.config';

describe('AdminAgbFormComponent', () => {
  let fixture: ComponentFixture<AdminAgbFormComponent>;
  let component: AdminAgbFormComponent;
  let componentRef: ComponentFixture<AdminAgbFormComponent>['componentRef'];
  let agbService: MockAgbService;
  let errorService: MockErrorHandlerService;
  let toastService: MockToastService;

  beforeEach(async () => {
    agbService = createMockAgbService();
    errorService = createMockErrorHandlerService();
    toastService = createMockToastService();
    await TestBed.configureTestingModule({
      imports: [AdminAgbFormComponent, createTranslocoTestingModule()],
      providers: [
        provideRouter([]),
        { provide: AgbService, useValue: agbService },
        { provide: ErrorHandlerService, useValue: errorService },
        { provide: ToastService, useValue: toastService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminAgbFormComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('agbId', AGB_NEW_ID);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('should open the sidepanel after the first render', () => {
    expect(component['isOpen']()).toBe(true);
  });

  describe('mode', () => {
    it('should be in create mode for the new id', () => {
      expect(component['isViewMode']()).toBe(false);
      expect(component['sidepanelTitle']()).toBe('admin-agbs.form.title');
    });

    it('should be in view mode for an existing id', () => {
      componentRef.setInput('agbId', 'agb-1');
      fixture.detectChanges();

      expect(component['isViewMode']()).toBe(true);
      expect(component['sidepanelTitle']()).toBe('admin-agbs.table.titleValue');
    });

    it('should have no version without navigation state', () => {
      expect(component['getControl']('version').value).toBe('');
    });
  });

  describe('view mode', () => {
    it('should load the revision by id and fill the form', async () => {
      const viewFixture = TestBed.createComponent(AdminAgbFormComponent);
      viewFixture.componentRef.setInput('agbId', 'agb-1');
      viewFixture.detectChanges();
      await viewFixture.whenStable();
      const viewComponent = viewFixture.componentInstance;

      expect(agbService.fetchAgbRevision).toHaveBeenCalledWith('agb-1');
      expect(viewComponent['getControl']('version').value).toBe(mockAgbRevision.version);
      expect(viewComponent['getControl']('agbText.de').value).toBe(mockAgbRevision.agbText?.de);
      expect(viewComponent['hasEnforceConsentDate']()).toBe(false);
    });

    it('should leave a missing consent date empty', async () => {
      const viewFixture = TestBed.createComponent(AdminAgbFormComponent);
      viewFixture.componentRef.setInput('agbId', 'agb-1');
      viewFixture.detectChanges();
      await viewFixture.whenStable();
      const viewComponent = viewFixture.componentInstance;

      expect(viewComponent['getControl']('enforceConsentFrom').value).toBe('');
    });

    it('should render the AGB texts once loaded', async () => {
      const viewFixture = TestBed.createComponent(AdminAgbFormComponent);
      viewFixture.componentRef.setInput('agbId', 'agb-1');
      viewFixture.detectChanges();
      await viewFixture.whenStable();
      viewFixture.detectChanges();
      await viewFixture.whenStable();

      const text: string = viewFixture.nativeElement.textContent;
      expect(text).toContain(mockAgbRevision.agbText?.de);
      expect(text).toContain(mockAgbRevision.agbText?.fr);
      expect(text).toContain(mockAgbRevision.agbText?.it);
    });

    it('should not fetch a revision by id in create mode', () => {
      expect(agbService.fetchAgbRevision).not.toHaveBeenCalled();
    });
  });

  describe('create mode prefill', () => {
    it('should prefill only the AGB text from the current revision', () => {
      expect(agbService.fetchAgbs).toHaveBeenCalled();
      expect(component['getControl']('agbText.de').value).toBe(mockAgbRevision.agbText?.de);
      expect(component['getControl']('agbText.fr').value).toBe(mockAgbRevision.agbText?.fr);
      expect(component['getControl']('agbText.it').value).toBe(mockAgbRevision.agbText?.it);
      expect(component['getControl']('version').value).toBe('');
      expect(component['getControl']('enforceConsentFrom').value).toBe('');
      expect(component['hasEnforceConsentDate']()).toBe(false);
    });

    it('should replace a viewed revision with the current text when switching to new', async () => {
      const current = { ...mockAgbRevision, agbText: { de: 'cur-de', fr: 'cur-fr', it: 'cur-it' } };
      agbService.fetchAgbs.mockResolvedValue(current);
      componentRef.setInput('agbId', 'agb-1');
      fixture.detectChanges();
      await fixture.whenStable();

      componentRef.setInput('agbId', AGB_NEW_ID);
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component['getControl']('version').value).toBe('');
      expect(component['getControl']('agbText.de').value).toBe('cur-de');
    });

    it('should leave the text empty when there is no current revision', async () => {
      agbService.fetchAgbs.mockRejectedValueOnce(new Error('not found'));
      const newFixture = TestBed.createComponent(AdminAgbFormComponent);
      newFixture.componentRef.setInput('agbId', AGB_NEW_ID);
      newFixture.detectChanges();
      await newFixture.whenStable();

      expect(newFixture.componentInstance['getControl']('agbText.de').value).toBe('');
    });
  });

  describe('consent date', () => {
    it('should exclude the date from validation while the toggle is off', () => {
      expect(component['getControl']('enforceConsentFrom').disabled).toBe(true);
    });

    it('should require the date once the toggle is on', async () => {
      component['hasEnforceConsentDate'].set(true);
      fixture.detectChanges();
      await fixture.whenStable();

      const date = component['getControl']('enforceConsentFrom');
      expect(date.enabled).toBe(true);
      expect(date.hasError('required')).toBe(true);
    });

    it.each([
      ['2000-01-01', true],
      ['2999-01-01', false],
    ])('should flag %s as in the past: %s', async (value, isPast) => {
      component['hasEnforceConsentDate'].set(true);
      fixture.detectChanges();
      await fixture.whenStable();

      const date = component['getControl']('enforceConsentFrom');
      date.setValue(value);
      expect(date.hasError('minToday')).toBe(isPast);
    });
  });

  describe('publish', () => {
    it('should mark the form as touched and not open the confirmation while the consent date is missing', async () => {
      component['hasEnforceConsentDate'].set(true);
      fixture.detectChanges();
      await fixture.whenStable();

      component['openPublishConfirm']();

      expect(component['form'].invalid).toBe(true);
      expect(component['getControl']('enforceConsentFrom').touched).toBe(true);
      expect(component['isPublishConfirmOpen']()).toBe(false);
    });

    it('should show and scroll to the first language with a missing AGB text', async () => {
      const scrollSpy = vi.mocked(HTMLElement.prototype.scrollIntoView);
      scrollSpy.mockClear();
      component['getControl']('version').setValue('2.0.0');
      component['getControl'](`agbText.${availableLangs[1]}`).setValue('');
      component['getControl'](`agbText.${availableLangs[2]}`).setValue('');

      component['openPublishConfirm']();
      fixture.detectChanges();
      await fixture.whenStable();

      const languageTabs = fixture.debugElement.query(By.directive(LanguageTabsComponent));
      expect(languageTabs.componentInstance['activeLang']()).toBe(availableLangs[1]);
      expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
      const missingTextControl = fixture.nativeElement
        .querySelector(`#agb-text-${availableLangs[1]}`)
        ?.closest('app-form-control');
      expect(missingTextControl).toBeTruthy();
      expect(scrollSpy.mock.contexts[0]).toBe(missingTextControl);
      expect(component['isPublishConfirmOpen']()).toBe(false);
    });

    describe('with a valid form', () => {
      let navigateSpy: ReturnType<typeof vi.spyOn>;

      beforeEach(() => {
        navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
        component['getControl']('version').setValue('2.0.0');
        for (const lang of availableLangs) {
          component['getControl'](`agbText.${lang}`).setValue(`<p>${lang}</p>`);
        }
      });

      it('should open the confirmation without creating the revision', () => {
        component['openPublishConfirm']();

        expect(component['isPublishConfirmOpen']()).toBe(true);
        expect(agbService.createAgbRevision).not.toHaveBeenCalled();
      });

      it('should create the revision, show a toast and close', async () => {
        await component['confirmPublish']();

        expect(component['isPublishConfirmOpen']()).toBe(false);

        expect(agbService.createAgbRevision).toHaveBeenCalledWith({
          version: '2.0.0',
          agbText: { de: '<p>de</p>', fr: '<p>fr</p>', it: '<p>it</p>' },
        });
        expect(toastService.show).toHaveBeenCalled();
        expect(navigateSpy).toHaveBeenCalledWith(
          ['/', ROUTE_PATHS.ADMIN_AGBS_PATH],
          expect.objectContaining({ state: { [FORCE_RELOAD_AGB_REVISIONS_STATE_PARAM]: true } }),
        );
      });

      it('should send the consent date as local date time when enforced', async () => {
        component['hasEnforceConsentDate'].set(true);
        fixture.detectChanges();
        await fixture.whenStable();
        component['getControl']('enforceConsentFrom').setValue('2026-12-01');

        await component['confirmPublish']();

        expect(agbService.createAgbRevision).toHaveBeenCalledWith(
          expect.objectContaining({ enforceConsentFrom: '2026-12-01T00:00:00' }),
        );
      });

      it('should report the error and stay open when creating fails', async () => {
        const error = new Error('exists');
        agbService.createAgbRevision.mockRejectedValueOnce(error);

        await component['confirmPublish']();

        expect(errorService.handleError).toHaveBeenCalledWith(error);
        expect(component['isPublishing']()).toBe(false);
        expect(toastService.show).not.toHaveBeenCalled();
        expect(navigateSpy).not.toHaveBeenCalled();
      });

      it.each([
        [ExceptionEnum.AgbVersionNotNewer, 'versionNotNewer'],
        [ExceptionEnum.AgbVersionAlreadyExists, 'versionAlreadyExists'],
      ])('should mark the version as errored on %s', async (type, errorKey) => {
        agbService.createAgbRevision.mockRejectedValueOnce(
          new HttpErrorResponse({ status: 400, error: { type } }),
        );

        await component['confirmPublish']();

        const version = component['getControl']('version');
        expect(version.errors).toEqual({ [errorKey]: true });
        expect(version.touched).toBe(true);
        expect(getErrorMessage(version, errorKey)).toBe(`admin-agbs.create.error.${errorKey}`);
        expect(component['isPublishConfirmOpen']()).toBe(false);
        expect(errorService.handleError).not.toHaveBeenCalled();
        expect(navigateSpy).not.toHaveBeenCalled();
      });

      it.each([ExceptionEnum.AgbVersionNotNewer, ExceptionEnum.AgbVersionAlreadyExists])(
        'should scroll to the errored field on %s',
        async (type) => {
          const scrollSpy = vi.mocked(HTMLElement.prototype.scrollIntoView);
          scrollSpy.mockClear();
          agbService.createAgbRevision.mockRejectedValueOnce(
            new HttpErrorResponse({ status: 400, error: { type } }),
          );

          await component['confirmPublish']();
          fixture.detectChanges();
          await fixture.whenStable();

          expect(scrollSpy).toHaveBeenCalledWith({ behavior: 'smooth', block: 'center' });
        },
      );

      it('should not scroll when the error is not a version error', async () => {
        const scrollSpy = vi.mocked(HTMLElement.prototype.scrollIntoView);
        scrollSpy.mockClear();
        agbService.createAgbRevision.mockRejectedValueOnce(new Error('boom'));

        await component['confirmPublish']();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(scrollSpy).not.toHaveBeenCalled();
      });
    });
  });

  it('should render an error outlet inside the sidepanel', () => {
    expect(fixture.debugElement.query(By.directive(ErrorOutletComponent))).not.toBeNull();
  });

  it('should navigate back to the list without a reload request when closed', () => {
    const navigateSpy = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);

    component['closeSidepanel']();

    expect(navigateSpy).toHaveBeenCalledWith(
      ['/', ROUTE_PATHS.ADMIN_AGBS_PATH],
      expect.objectContaining({ state: { [FORCE_RELOAD_AGB_REVISIONS_STATE_PARAM]: false } }),
    );
  });
});
