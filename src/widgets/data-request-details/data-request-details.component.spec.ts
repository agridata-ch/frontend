import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';

import { BurRegisterService, ContractRevisionService, DataRequestService } from '@/entities/api';
import { AgridataStateService } from '@/entities/api/agridata-state.service';
import { MasterDataService } from '@/entities/api/master-data.service';
import {
  ContractRevisionDto,
  DataRequestDto,
  DataRequestStateEnum,
  SealAttemptStateEnum,
} from '@/entities/openapi';
import { ACTING_ROLES } from '@/shared/constants/constants';
import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { I18nService } from '@/shared/i18n';
import { AuthService } from '@/shared/lib/auth';
import { SidepanelComponent } from '@/shared/sidepanel';
import {
  createMockAgridataStateService,
  MockAgridataStateService,
  createMockAuthService,
  MockAuthService,
  createMockBurRegisterService,
  createMockContractRevisionService,
  MockContractRevisionService,
  createMockDataRequestService,
  MockDataRequestService,
  createMockErrorHandlerService,
  MockErrorHandlerService,
  createMockI18nService,
  createMockMasterDataService,
  MockMasterDataService,
} from '@/shared/testing/mocks';
import { AgridataWizardComponent } from '@/widgets/agridata-wizard';
import { DataRequestContentComponent } from '@/widgets/data-request-content';

import { DataRequestDetailsRequestComponent } from './data-request-details-request';
import { DataRequestDetailsComponent } from './data-request-details.component';
import { DETAILS_TABS_ID } from './data-request-details.model';

describe('DataRequestDetailsComponent', () => {
  let fixture: ComponentFixture<DataRequestDetailsComponent>;
  let component: DataRequestDetailsComponent;
  let componentRef: ComponentRef<DataRequestDetailsComponent>;
  let authService: MockAuthService;
  let contractRevisionService: MockContractRevisionService;
  let dataRequestService: MockDataRequestService;
  let errorService: MockErrorHandlerService;
  let masterDataService: MockMasterDataService;
  let stateService: MockAgridataStateService;

  beforeEach(async () => {
    contractRevisionService = createMockContractRevisionService();
    dataRequestService = createMockDataRequestService();
    errorService = createMockErrorHandlerService();
    masterDataService = createMockMasterDataService();
    stateService = createMockAgridataStateService();

    // Create factory mock and provide it so tests can mutate signals directly
    authService = createMockAuthService();

    await TestBed.configureTestingModule({
      imports: [DataRequestDetailsComponent, ReactiveFormsModule, AgridataWizardComponent],
      providers: [
        { provide: AgridataStateService, useValue: stateService },
        { provide: AuthService, useValue: authService },
        { provide: ContractRevisionService, useValue: contractRevisionService },
        { provide: DataRequestService, useValue: dataRequestService },
        { provide: ErrorHandlerService, useValue: errorService },
        { provide: I18nService, useValue: createMockI18nService() },
        { provide: MasterDataService, useValue: masterDataService },
        { provide: BurRegisterService, useValue: createMockBurRegisterService() },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DataRequestDetailsComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;

    // Set up mock behavior
    authService.getUserFullName.mockReturnValue('Test User');

    // Set required input before detectChanges
    componentRef.setInput('dataRequestId', 'test-id');

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('updateDataRequestFromRessourceEffect', () => {
    it('should update dataRequest when request loaded', async () => {
      const newRequest: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        dataProviderId: 'test-provider',
        stateCode: DataRequestStateEnum.Draft,
        advantages: [],
        dataConsumerDisplayName: { de: 'Test Consumer' },
        dataConsumerCity: 'Test City',
        contactPhoneNumber: '1234567890',
        contactEmailAddress: 'test@example.com',
        products: ['product1'],
      };

      dataRequestService.fetchDataRequest.mockResolvedValue(newRequest);

      const newFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const newComponentRef = newFixture.componentRef;
      newComponentRef.setInput('dataRequestId', 'test-id');
      newFixture.detectChanges();
      await newFixture.whenStable();

      expect(newFixture.componentInstance['dataRequest']()).toEqual(newRequest);
    });

    it('should return null when resource is loading', async () => {
      // The resource starts loading immediately, but may resolve quickly
      // We need to check before it finishes loading
      const slowRequest: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        dataProviderId: 'test-provider',
        stateCode: DataRequestStateEnum.Draft,
        advantages: [],
      };

      let resolveRequest: (value: DataRequestDto) => void;
      const slowPromise = new Promise<DataRequestDto>((resolve) => {
        resolveRequest = resolve;
      });

      dataRequestService.fetchDataRequest.mockReturnValue(slowPromise);

      const slowFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const slowComponentRef = slowFixture.componentRef;
      slowComponentRef.setInput('dataRequestId', 'slow-test-id');
      slowFixture.detectChanges();

      // At this point, resource should be loading
      expect(slowFixture.componentInstance['dataRequestResource'].isLoading()).toBe(true);
      expect(slowFixture.componentInstance['dataRequest']()).toBeNull();

      // Resolve the promise
      resolveRequest!(slowRequest);
      await slowFixture.whenStable();
    });

    it('should open panel once data is loaded', async () => {
      const newRequest: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        dataProviderId: 'test-provider',
        stateCode: DataRequestStateEnum.Draft,
        advantages: [],
        dataConsumerDisplayName: { de: 'Test Consumer' },
      };

      dataRequestService.fetchDataRequest.mockResolvedValue(newRequest);

      const newFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const newComponentRef = newFixture.componentRef;
      newComponentRef.setInput('dataRequestId', 'test-id');
      newFixture.detectChanges();
      await newFixture.whenStable();

      const sidePanelComp = newFixture.debugElement.query(By.directive(SidepanelComponent));
      expect(sidePanelComp).toBeTruthy();
      expect(sidePanelComp.componentInstance.isOpen()).toBe(true);
    });

    it('should handle errors from dataRequestsResource and send them to errorService', async () => {
      const testError = new Error('Test error from fetchDataRequests');
      dataRequestService.fetchDataRequest.mockRejectedValueOnce(testError);

      const errorFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const errorComponentRef = errorFixture.componentRef;
      errorComponentRef.setInput('dataRequestId', 'error-test-id');

      try {
        errorFixture.detectChanges();
        await errorFixture.whenStable();
      } catch {
        // Expected error during resource loading
      }

      expect(errorService.handleError).toHaveBeenCalledWith(testError);
    });
  });

  describe('handleSidepanelClose', () => {
    it('should emit closeSidepanel output', () => {
      const emitSpy = vi.spyOn(component.closeSidepanel, 'emit');

      component['handleSidepanelClose']();

      expect(emitSpy).toHaveBeenCalled();
    });

    it('should be called when sidepanel emits closeSidepanel', async () => {
      const newRequest: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        dataProviderId: 'test-provider',
        stateCode: DataRequestStateEnum.Draft,
        advantages: [],
      };

      dataRequestService.fetchDataRequest.mockResolvedValue(newRequest);

      const newFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const newComponentRef = newFixture.componentRef;
      newComponentRef.setInput('dataRequestId', 'test-id');
      newFixture.detectChanges();
      await newFixture.whenStable();

      const emitSpy = vi.spyOn(newFixture.componentInstance.closeSidepanel, 'emit');
      const sidepanel = newFixture.debugElement.query(By.directive(SidepanelComponent));

      sidepanel.componentInstance.closeSidepanel.emit();

      expect(emitSpy).toHaveBeenCalled();
    });
  });

  describe('RedirectUrlRegexEditable', () => {
    it('should pass isRedirectUriRegexEditable to the request details component', async () => {
      const newRequest: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        dataProviderId: 'test-provider',
        stateCode: DataRequestStateEnum.Draft,
        advantages: [],
      };

      dataRequestService.fetchDataRequest.mockResolvedValue(newRequest);

      const newFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const newComponentRef = newFixture.componentRef;
      newComponentRef.setInput('dataRequestId', 'test-id');
      newComponentRef.setInput('isRedirectUriRegexEditable', true);
      newFixture.detectChanges();
      await newFixture.whenStable();

      const requestDetailsComp = newFixture.debugElement.query(
        By.directive(DataRequestDetailsRequestComponent),
      );
      expect(requestDetailsComp).toBeTruthy();
      expect(requestDetailsComp.componentInstance.isRedirectUriRegexEditable()).toBe(true);
    });
  });

  describe('preview tab', () => {
    it('should render the preview of the loaded data request', async () => {
      const request: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        dataProviderId: 'test-provider',
        stateCode: DataRequestStateEnum.Draft,
        advantages: [],
      };
      dataRequestService.fetchDataRequest.mockResolvedValue(request);

      const newFixture = TestBed.createComponent(DataRequestDetailsComponent);
      newFixture.componentRef.setInput('dataRequestId', 'test-id');
      newFixture.detectChanges();
      await newFixture.whenStable();

      newFixture.componentInstance['activeTabId'].set(DETAILS_TABS_ID.PREVIEW);
      newFixture.detectChanges();

      const preview = newFixture.debugElement.query(By.directive(DataRequestContentComponent));
      expect(preview.componentInstance.dataRequest()).toEqual(request);
    });
  });

  describe('contract loading', () => {
    it('should not fetch contract while contract tab is not active', async () => {
      const requestWithContract: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        currentContractRevisionId: 'contract-revision-id',
        dataProviderId: 'test-provider',
        stateCode: DataRequestStateEnum.ToBeSignedByProvider,
        advantages: [],
      };
      dataRequestService.fetchDataRequest.mockResolvedValue(requestWithContract);

      const newFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const newComponentRef = newFixture.componentRef;
      newComponentRef.setInput('dataRequestId', 'test-id');
      newFixture.detectChanges();
      await newFixture.whenStable();

      expect(contractRevisionService.fetchContract).not.toHaveBeenCalled();
    });

    it('should fetch contract when contract tab becomes active', async () => {
      const requestWithContract: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        currentContractRevisionId: 'contract-revision-id',
        dataProviderId: 'test-provider',
        stateCode: DataRequestStateEnum.ToBeSignedByProvider,
        advantages: [],
      };
      dataRequestService.fetchDataRequest.mockResolvedValue(requestWithContract);

      const newFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const newComponentRef = newFixture.componentRef;
      newComponentRef.setInput('dataRequestId', 'test-id');
      newFixture.detectChanges();
      await newFixture.whenStable();

      newFixture.componentInstance['activeTabId'].set(DETAILS_TABS_ID.CONTRACT);
      newFixture.detectChanges();
      await newFixture.whenStable();

      expect(contractRevisionService.fetchContract).toHaveBeenCalledWith(
        'contract-revision-id',
        undefined,
      );
    });

    it('should refetch contract when opening contract tab repeatedly', async () => {
      const requestWithContract: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        currentContractRevisionId: 'contract-revision-id',
        dataProviderId: 'test-provider',
        stateCode: DataRequestStateEnum.ToBeSignedByProvider,
        advantages: [],
      };
      dataRequestService.fetchDataRequest.mockResolvedValue(requestWithContract);

      const newFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const newComponentRef = newFixture.componentRef;
      newComponentRef.setInput('dataRequestId', 'test-id');
      newFixture.detectChanges();
      await newFixture.whenStable();

      newFixture.componentInstance['activeTabId'].set(DETAILS_TABS_ID.CONTRACT);
      newFixture.detectChanges();
      await newFixture.whenStable();

      newFixture.componentInstance['activeTabId'].set(DETAILS_TABS_ID.REQUEST);
      newFixture.detectChanges();
      await newFixture.whenStable();

      newFixture.componentInstance['activeTabId'].set(DETAILS_TABS_ID.CONTRACT);
      newFixture.detectChanges();
      await newFixture.whenStable();

      expect(contractRevisionService.fetchContract).toHaveBeenCalledTimes(2);
    });
  });

  describe('autoOpenUnsealedContractTab', () => {
    const buildContract = (sealState: SealAttemptStateEnum): ContractRevisionDto => ({
      id: 'contract-revision-id',
      dataRequestId: 'test-id',
      dataConsumerName: 'Test Consumer',
      dataConsumerCity: 'Test City',
      dataProviderName: 'Test Provider',
      dataProviderCity: 'Provider City',
      contractTemplateVersion: '1.0',
      dataRequestContext: {} as ContractRevisionDto['dataRequestContext'],
      sealState,
    });

    const createDetails = async (options: {
      autoOpen: boolean;
      stateCode?: DataRequestStateEnum;
      currentContractRevisionId?: string;
      sealState?: SealAttemptStateEnum;
    }): Promise<ComponentFixture<DataRequestDetailsComponent>> => {
      const request: DataRequestDto = {
        burPresent: false,
        id: 'test-id',
        dataProviderId: 'test-provider',
        currentContractRevisionId: options.currentContractRevisionId ?? 'contract-revision-id',
        stateCode: options.stateCode ?? DataRequestStateEnum.ToBeActivated,
        advantages: [],
      };
      dataRequestService.fetchDataRequest.mockResolvedValue(request);
      contractRevisionService.fetchContract.mockResolvedValue(
        buildContract(options.sealState ?? SealAttemptStateEnum.NotStarted),
      );
      stateService.__testSignals.actingRole.set(ACTING_ROLES.ADMIN);

      const newFixture = TestBed.createComponent(DataRequestDetailsComponent);
      const newComponentRef = newFixture.componentRef;
      newComponentRef.setInput('dataRequestId', 'test-id');
      newComponentRef.setInput('autoOpenUnsealedContractTab', options.autoOpen);
      newFixture.detectChanges();
      await newFixture.whenStable();

      return newFixture;
    };

    it('should open the contract tab when activatable and the contract is not sealed', async () => {
      const newFixture = await createDetails({ autoOpen: true });

      expect(newFixture.componentInstance['activeTabId']()).toBe(DETAILS_TABS_ID.CONTRACT);
    });

    it('should stay on the request tab when the contract is sealed', async () => {
      const newFixture = await createDetails({
        autoOpen: true,
        sealState: SealAttemptStateEnum.Completed,
      });

      expect(newFixture.componentInstance['activeTabId']()).toBe(DETAILS_TABS_ID.REQUEST);
    });

    it('should not fetch the contract for other states and stay on the request tab', async () => {
      const newFixture = await createDetails({
        autoOpen: true,
        stateCode: DataRequestStateEnum.InReview,
      });

      expect(contractRevisionService.fetchContract).not.toHaveBeenCalled();
      expect(newFixture.componentInstance['activeTabId']()).toBe(DETAILS_TABS_ID.REQUEST);
    });

    it('should not fetch the contract when the behavior is not opted in', async () => {
      const newFixture = await createDetails({ autoOpen: false });

      expect(contractRevisionService.fetchContract).not.toHaveBeenCalled();
      expect(newFixture.componentInstance['activeTabId']()).toBe(DETAILS_TABS_ID.REQUEST);
    });

    it('should not override a manual tab switch when the data request reloads', async () => {
      const newFixture = await createDetails({ autoOpen: true });
      expect(newFixture.componentInstance['activeTabId']()).toBe(DETAILS_TABS_ID.CONTRACT);

      newFixture.componentInstance['activeTabId'].set(DETAILS_TABS_ID.REQUEST);
      newFixture.componentInstance.dataRequestResource.reload();
      newFixture.detectChanges();
      await newFixture.whenStable();

      expect(newFixture.componentInstance['activeTabId']()).toBe(DETAILS_TABS_ID.REQUEST);
    });
  });
});
