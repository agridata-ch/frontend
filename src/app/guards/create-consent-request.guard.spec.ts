import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  convertToParamMap,
  RedirectCommand,
  Router,
  UrlTree,
} from '@angular/router';
import type { Mock } from 'vitest';

import {
  CreateConsentRequestGuard,
  InvitationErrorKey,
} from '@/app/guards/create-consent-request.guard';
import { DataRequestService } from '@/entities/api';
import { AgridataStateService } from '@/entities/api/agridata-state.service';
import { ConsentRequestChangeEnum, ConsentRequestOpenedDto, UidDto } from '@/entities/openapi';
import { ROUTE_PATHS } from '@/shared/constants/constants';
import { ErrorHandlerService } from '@/shared/error/error-handler.service';
import { ExternalServiceHttpError } from '@/shared/error/external-service-http-error';
import { AuthService } from '@/shared/lib/auth';
import { REDIRECT_URI_STATE_KEY } from '@/shared/lib/redirect-uri.helper';
import {
  createMockAuthService,
  MockAuthService,
  createMockAgridataStateService,
  MockAgridataStateService,
  createMockDataRequestService,
  MockDataRequestService,
  createMockErrorHandlerService,
  MockErrorHandlerService,
} from '@/shared/testing/mocks';

import { ProducerUidGuard } from './producer-uid.guard';

describe('createConsentRequestGuard', () => {
  let createConsentRequestGuard: CreateConsentRequestGuard;
  let dataRequestService: MockDataRequestService;
  let authService: MockAuthService;
  let errorService: MockErrorHandlerService;
  const testUid = '123';
  const testDataRequestId = 'test-data-request';
  const testConsentRequestId = 'test-consent-request-id';

  const mockUrlTree = { toString: () => 'mock-url' } as UrlTree;

  let mockRouter: {
    createUrlTree: Mock;
    navigate: Mock;
  };

  let mockProducerUidGuard: {
    canActivate: Mock;
  };

  let agridataStateService: MockAgridataStateService;

  beforeEach(() => {
    authService = createMockAuthService();
    authService.initializeAuthorizedUids.mockResolvedValue([{ uid: testUid } as UidDto]);
    errorService = createMockErrorHandlerService();
    mockRouter = {
      createUrlTree: vi.fn().mockReturnValue(mockUrlTree),
      navigate: vi.fn(),
    };

    mockProducerUidGuard = {
      canActivate: vi.fn().mockResolvedValue(true),
    };
    dataRequestService = createMockDataRequestService();

    agridataStateService = createMockAgridataStateService();

    TestBed.configureTestingModule({
      providers: [
        CreateConsentRequestGuard,
        { provide: DataRequestService, useValue: dataRequestService },
        { provide: AuthService, useValue: authService },
        { provide: AgridataStateService, useValue: agridataStateService },
        { provide: ErrorHandlerService, useValue: errorService },
        { provide: ProducerUidGuard, useValue: mockProducerUidGuard },
        { provide: Router, useValue: mockRouter },
      ],
    });

    createConsentRequestGuard = TestBed.inject(CreateConsentRequestGuard);
  });

  function expectRedirectState(result: RedirectCommand, redirectUri: string): void {
    expect(result.navigationBehaviorOptions).toEqual({
      state: { [REDIRECT_URI_STATE_KEY]: redirectUri },
    });
  }

  function expectErrorPage(key: InvitationErrorKey): void {
    expect(errorService.handleError).toHaveBeenCalledWith(
      expect.any(Error),
      { i18n: `errors.invitation.${key}.message` },
      { i18n: `errors.invitation.${key}.title` },
    );
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([ROUTE_PATHS.ERROR]);
  }

  it('should be created', () => {
    expect(createConsentRequestGuard).toBeTruthy();
  });

  it('should redirect to error page when no dataRequestId is provided', async () => {
    const route = {
      paramMap: convertToParamMap({}),
      queryParamMap: convertToParamMap({}),
    } as ActivatedRouteSnapshot;

    const result = await createConsentRequestGuard.canActivate(route);

    expectErrorPage(InvitationErrorKey.InvalidLink);
    expect(result.redirectTo).toBe(mockUrlTree);
  });

  it('should redirect to error page when no consent requests are opened', async () => {
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({}),
    } as ActivatedRouteSnapshot;
    dataRequestService.openConsentRequestsForUids.mockResolvedValue([]);

    const result = await createConsentRequestGuard.canActivate(route);

    expect(dataRequestService.openConsentRequestsForUids).toHaveBeenCalledWith(testDataRequestId, [
      testUid,
    ]);
    expectErrorPage(InvitationErrorKey.TechnicalError);
    expect(result.redirectTo).toBe(mockUrlTree);
  });

  it('should open consent requests for all uids and redirect to consent request matching active uid', async () => {
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({}),
    } as ActivatedRouteSnapshot;

    const firstUidDto: UidDto = { uid: '1' };
    const userUids: UidDto[] = [firstUidDto, { uid: '2' }];
    authService.initializeAuthorizedUids.mockResolvedValue(userUids);

    agridataStateService.__testSignals.activeUid.set(firstUidDto.uid);

    const mockConsentRequest: ConsentRequestOpenedDto = {
      id: testConsentRequestId,
      dataProducerUid: firstUidDto.uid,
      change: ConsentRequestChangeEnum.Created,
    };

    dataRequestService.openConsentRequestsForUids.mockResolvedValue([mockConsentRequest]);

    const result = await createConsentRequestGuard.canActivate(route);

    expect(dataRequestService.openConsentRequestsForUids).toHaveBeenCalledWith(
      testDataRequestId,
      userUids.map((uidDto) => uidDto.uid),
    );
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      ROUTE_PATHS.CONSENT_REQUEST_PRODUCER_PATH,
      firstUidDto.uid,
      testDataRequestId,
    ]);
    expect(result.redirectTo).toBe(mockUrlTree);
  });

  it('when uid parameter set, should open consent requests for that uid only and redirect to it', async () => {
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({ uid: '1' }),
    } as ActivatedRouteSnapshot;

    const firstUidDto: UidDto = { uid: '1' };
    const userUids: UidDto[] = [firstUidDto, { uid: '2' }];

    const mockConsentRequest: ConsentRequestOpenedDto = {
      id: testConsentRequestId,
      dataProducerUid: firstUidDto.uid,
      change: ConsentRequestChangeEnum.Created,
    };
    authService.initializeAuthorizedUids.mockResolvedValue(userUids);

    agridataStateService.__testSignals.activeUid.set(firstUidDto.uid);

    dataRequestService.openConsentRequestsForUids.mockResolvedValue([mockConsentRequest]);

    const result = await createConsentRequestGuard.canActivate(route);

    expect(dataRequestService.openConsentRequestsForUids).toHaveBeenCalledWith(testDataRequestId, [
      firstUidDto.uid,
    ]);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      ROUTE_PATHS.CONSENT_REQUEST_PRODUCER_PATH,
      firstUidDto.uid,
      testDataRequestId,
    ]);
    expect(result.redirectTo).toBe(mockUrlTree);
  });

  it('should redirect to specific consent request page when a matching consent request is found with a redirectUrl', async () => {
    const testRedirectUri = 'https://example.com/redirect';
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({ redirect_uri: testRedirectUri }),
    } as ActivatedRouteSnapshot;

    const mockConsentRequest: ConsentRequestOpenedDto = {
      id: testConsentRequestId,
      dataProducerUid: testUid,
      change: ConsentRequestChangeEnum.Created,
    };
    dataRequestService.openConsentRequestsForUids.mockResolvedValue([mockConsentRequest]);
    agridataStateService.__testSignals.activeUid.set(testUid);

    const result = await createConsentRequestGuard.canActivate(route);

    expect(dataRequestService.openConsentRequestsForUids).toHaveBeenCalledWith(testDataRequestId, [
      testUid,
    ]);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      ROUTE_PATHS.CONSENT_REQUEST_PRODUCER_PATH,
      testUid,
      testDataRequestId,
    ]);
    expectRedirectState(result, testRedirectUri);
  });

  it('should set active uid when a valid uid is provided in query parameters', async () => {
    const validUid = '123'; // Valid UID from mockUserService
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({ uid: validUid }),
    } as ActivatedRouteSnapshot;
    const mockConsentRequest: ConsentRequestOpenedDto = {
      id: testConsentRequestId,
      dataProducerUid: validUid,
      change: ConsentRequestChangeEnum.Created,
    };
    dataRequestService.openConsentRequestsForUids.mockResolvedValue([mockConsentRequest]);
    authService.initializeAuthorizedUids.mockResolvedValue([{ uid: validUid } as UidDto]);

    agridataStateService.__testSignals.activeUid.set(validUid);

    const result = await createConsentRequestGuard.canActivate(route);

    expect(agridataStateService.setActiveUid).toHaveBeenCalledWith(validUid);
    expect(dataRequestService.openConsentRequestsForUids).toHaveBeenCalledWith(testDataRequestId, [
      testUid,
    ]);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      ROUTE_PATHS.CONSENT_REQUEST_PRODUCER_PATH,
      validUid,
      testDataRequestId,
    ]);
    expect(result.redirectTo).toBe(mockUrlTree);
  });

  it('should redirect to error page when an invalid uid is provided', async () => {
    const invalidUid = 'invalid-uid'; // This uid does not exist in mockUserService
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({ uid: invalidUid }),
    } as ActivatedRouteSnapshot;

    authService.initializeAuthorizedUids.mockResolvedValue([
      { uid: '1' } as UidDto,
      { uid: '2' } as UidDto,
      { uid: testUid } as UidDto,
    ]);

    const result = await createConsentRequestGuard.canActivate(route);

    expectErrorPage(InvitationErrorKey.UidNotAuthorized);
    expect(result.redirectTo).toBe(mockUrlTree);
    // Verify that setActiveUid was not called with the invalid uid
    expect(agridataStateService.setActiveUid).not.toHaveBeenCalledWith(invalidUid);
  });

  it('should redirect to error page when openConsentRequestsForUids throws an error', async () => {
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({}),
    } as ActivatedRouteSnapshot;
    const testError = new Error('Test error');
    dataRequestService.openConsentRequestsForUids.mockRejectedValue(testError);

    const result = await createConsentRequestGuard.canActivate(route);

    expect(dataRequestService.openConsentRequestsForUids).toHaveBeenCalledWith(testDataRequestId, [
      testUid,
    ]);
    expectErrorPage(InvitationErrorKey.TechnicalError);
    expect(result.redirectTo).toBe(mockUrlTree);
  });

  it('should redirect to consent request when no activeUid is set but consent requests exist', async () => {
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({}),
    } as ActivatedRouteSnapshot;

    const mockConsentRequest: ConsentRequestOpenedDto = {
      id: testConsentRequestId,
      dataProducerUid: testUid,
      change: ConsentRequestChangeEnum.Created,
    };
    dataRequestService.openConsentRequestsForUids.mockResolvedValue([mockConsentRequest]);
    agridataStateService.__testSignals.activeUid.set(undefined);

    const result = await createConsentRequestGuard.canActivate(route);

    expect(agridataStateService.setActiveUid).toHaveBeenCalledWith(testUid);
    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([
      ROUTE_PATHS.CONSENT_REQUEST_PRODUCER_PATH,
      testUid,
      testDataRequestId,
    ]);
    expect(result.redirectTo).toBe(mockUrlTree);
  });

  it('should redirect to external service error page when ExternalServiceHttpError is thrown', async () => {
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({}),
    } as ActivatedRouteSnapshot;
    authService.initializeAuthorizedUids.mockRejectedValueOnce(new ExternalServiceHttpError());

    const result = await createConsentRequestGuard.canActivate(route);

    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([ROUTE_PATHS.EXTERNAL_SERVICE_ERROR]);
    expect(result.redirectTo).toBe(mockUrlTree);
  });

  it('should pass the redirect_uri to the external service error page', async () => {
    const testRedirectUri = 'https://example.com/callback';
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({ redirect_uri: testRedirectUri }),
    } as ActivatedRouteSnapshot;
    authService.initializeAuthorizedUids.mockRejectedValueOnce(new ExternalServiceHttpError());

    const result = await createConsentRequestGuard.canActivate(route);

    expect(mockRouter.createUrlTree).toHaveBeenCalledWith([ROUTE_PATHS.EXTERNAL_SERVICE_ERROR]);
    expectRedirectState(result, testRedirectUri);
  });

  it('should redirect to error page when the user has no uids', async () => {
    const route = {
      paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
      queryParamMap: convertToParamMap({}),
    } as ActivatedRouteSnapshot;
    authService.initializeAuthorizedUids.mockResolvedValue([]);

    await createConsentRequestGuard.canActivate(route);

    expectErrorPage(InvitationErrorKey.NoCompanies);
  });

  describe('http error handling', () => {
    it.each([
      [404, {}, InvitationErrorKey.NotFound],
      [400, { uid: testUid }, InvitationErrorKey.UidNotAuthorized],
      [400, {}, InvitationErrorKey.TechnicalError],
      [403, { uid: testUid }, InvitationErrorKey.UidNotAuthorized],
      [403, {}, InvitationErrorKey.TechnicalError],
      [500, {}, InvitationErrorKey.TechnicalError],
    ])(
      'should show the error page with the redirect_uri on HTTP %s (link params %o)',
      async (status, linkParams, key) => {
        const testRedirectUri = 'https://example.com/callback';
        const route = {
          paramMap: convertToParamMap({ dataRequestId: testDataRequestId }),
          queryParamMap: convertToParamMap({ ...linkParams, redirect_uri: testRedirectUri }),
        } as ActivatedRouteSnapshot;
        dataRequestService.openConsentRequestsForUids.mockRejectedValue(
          new HttpErrorResponse({ status }),
        );

        const result = await createConsentRequestGuard.canActivate(route);

        expect(errorService.handleError).toHaveBeenCalledWith(
          expect.any(HttpErrorResponse),
          { i18n: `errors.invitation.${key}.message` },
          { i18n: `errors.invitation.${key}.title` },
        );
        expect(mockRouter.createUrlTree).toHaveBeenCalledWith([ROUTE_PATHS.ERROR]);
        expect(result.redirectTo).toBe(mockUrlTree);
        expectRedirectState(result, testRedirectUri);
      },
    );
  });
});
