import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { of } from 'rxjs';

import { BackendInfoService } from '@/entities/api/backend-info.service';
import { UserService } from '@/entities/api/user.service';
import { AGATE_LOGIN_ID_IMPERSONATION_HEADER, ROUTE_PATHS } from '@/shared/constants/constants';
import { AuthService } from '@/shared/lib/auth';
import {
  BE_VERSION,
  createMockAuthService,
  MockAuthService,
  mockUserInfo,
  createMockUserService,
  MockUserService,
} from '@/shared/testing/mocks';

import { AgridataStateService } from './agridata-state.service';

const createMockBackendVersionService = () =>
  ({
    fetchBackendInfo: vi.fn().mockResolvedValue({ version: BE_VERSION }),
  }) satisfies Partial<BackendInfoService>;

describe('AgridataStateService', () => {
  let service: AgridataStateService;
  let mockRouter: Partial<Router>;
  let userService: MockUserService;
  let authService: MockAuthService;
  let backendVersionService: ReturnType<typeof createMockBackendVersionService>;

  beforeEach(() => {
    mockRouter = {
      url: '/initial',
      events: of(new NavigationEnd(1, '/initial', '/initial')),
    };
    backendVersionService = createMockBackendVersionService();

    userService = createMockUserService();
    authService = createMockAuthService();

    TestBed.configureTestingModule({
      providers: [
        AgridataStateService,
        { provide: Router, useValue: mockRouter },
        { provide: UserService, useValue: userService },
        { provide: AuthService, useValue: authService },
        { provide: BackendInfoService, useValue: backendVersionService },
      ],
    });

    service = TestBed.inject(AgridataStateService);
  });

  it('initializes user preferences when auth userInfo is available', () => {
    authService.__testSignals.userInfo.set(mockUserInfo);

    TestBed.tick();

    expect(service.userPreferences()?.mainMenuOpened).toBe(false);
    expect(service.userPreferences()?.dismissedMigratedIds).toEqual([]);
  });

  it('resolves the producer acting role on the my farm page', () => {
    const route = `/${ROUTE_PATHS.MY_FARM_PATH}`;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        AgridataStateService,
        {
          provide: Router,
          useValue: { url: route, events: of(new NavigationEnd(1, route, route)) },
        },
        { provide: UserService, useValue: userService },
        { provide: AuthService, useValue: authService },
        { provide: BackendInfoService, useValue: backendVersionService },
      ],
    });
    authService.__testSignals.isProducer.set(true);

    expect(TestBed.inject(AgridataStateService).actingRole()).toBe('PRODUCER');
  });

  it('resolves the support acting role on the my farm page while impersonating', () => {
    const route = `/${ROUTE_PATHS.MY_FARM_PATH}`;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        AgridataStateService,
        {
          provide: Router,
          useValue: { url: route, events: of(new NavigationEnd(1, route, route)) },
        },
        { provide: UserService, useValue: userService },
        { provide: AuthService, useValue: authService },
        { provide: BackendInfoService, useValue: backendVersionService },
      ],
    });
    authService.__testSignals.isProducer.set(true);
    authService.__testSignals.isSupporter.set(true);
    sessionStorage.setItem(AGATE_LOGIN_ID_IMPERSONATION_HEADER, 'fakeAgateLoginId');

    expect(TestBed.inject(AgridataStateService).actingRole()).toBe('SUPPORT');
    sessionStorage.removeItem(AGATE_LOGIN_ID_IMPERSONATION_HEADER);
  });

  it('setActiveUid updates preferences and calls userService.updateUserPreferences', async () => {
    userService.updateUserPreferences = vi.fn().mockReturnValue(Promise.resolve());

    await service.setActiveUid('ABC');

    expect(service.activeUid()).toBe('ABC');
    expect(userService.updateUserPreferences).toHaveBeenCalled();
  });

  it('getDefaultUid returns stored active uid when present otherwise first uid', () => {
    // set active via public API
    service.setActiveUid('stored-uid');

    const uids = [{ uid: 'stored-uid' }, { uid: 'other' }] as any;
    expect(service.getDefaultUid(uids)).toBe('stored-uid');

    // when stored not in list
    service.setActiveUid('missing');
    expect(service.getDefaultUid(uids)).toBe('stored-uid');

    // empty list -> null
    expect(service.getDefaultUid([])).toBeNull();
  });

  it('isImpersonating reads sessionStorage', () => {
    sessionStorage.setItem(AGATE_LOGIN_ID_IMPERSONATION_HEADER, '1');
    expect(service.isImpersonating()).toBe(true);

    sessionStorage.removeItem(AGATE_LOGIN_ID_IMPERSONATION_HEADER);
    expect(service.isImpersonating()).toBe(false);
  });

  it('agbConsentEnforced defaults to false and reflects setAgbConsentEnforced', () => {
    expect(service.agbConsentEnforced()).toBe(false);

    service.setAgbConsentEnforced(true);
    expect(service.agbConsentEnforced()).toBe(true);

    service.setAgbConsentEnforced(false);
    expect(service.agbConsentEnforced()).toBe(false);
  });

  it('addConfirmedMiratedUids appends ids and calls updateUserPreferences', async () => {
    userService.updateUserPreferences = vi.fn().mockReturnValue(Promise.resolve());

    // ensure initial prefs empty
    authService.__testSignals.userInfo.set(mockUserInfo);

    service.addConfirmedMigratedUids(['a', 'b']);

    expect(service.userPreferences()?.dismissedMigratedIds).toEqual(['a', 'b']);
    expect(userService.updateUserPreferences).toHaveBeenCalled();
  });
});
