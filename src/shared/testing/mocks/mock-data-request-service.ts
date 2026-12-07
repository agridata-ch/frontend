import { DataRequestService } from '@/entities/api';
import {
  ConsentRequestFundamentalViewDto,
  ConsentRequestStatusSummaryDto,
  DataRequestDto,
  DataRequestStateEnum,
} from '@/entities/openapi';
import { PageResponseDto } from '@/shared/lib/api.helper';
import { Mockify } from '@/shared/testing/mocks';

export const mockDataRequests: DataRequestDto[] = [
  {
    burPresent: false,
    id: '1',
    stateCode: DataRequestStateEnum.Draft,
    submissionDate: '2025-01-01',
    humanFriendlyId: 'REQ-001',
    title: { de: 'Request A' },
    advantages: [],
    dataSourceSystem: {
      dataProvider: {
        name: { de: 'Provider A' },
      },
      name: { de: 'System A' },
    },
  } as DataRequestDto,
  {
    burPresent: false,
    id: '2',
    stateCode: DataRequestStateEnum.InReview,
    submissionDate: '2025-01-02',
    humanFriendlyId: 'REQ-002',
    title: { de: 'Request B' },
    advantages: [],
    dataSourceSystem: {
      dataProvider: {
        name: { de: 'Provider B' },
      },
      name: {
        de: 'System B',
      },
    },
  } as DataRequestDto,
  {
    burPresent: false,
    id: '3',
    stateCode: DataRequestStateEnum.ToBeSignedByConsumer,
    submissionDate: '2025-01-03',
    humanFriendlyId: 'REQ-003',
    title: { de: 'Request C' },
    advantages: [],
  } as DataRequestDto,
];

export const mockConsentRequestsPage: PageResponseDto<ConsentRequestFundamentalViewDto> = {
  items: [
    {
      id: 'cr-1',
      dataRequestId: '1',
      dataProducerUid: 'CHE-111.111.111',
      dataProducerBur: '11111',
      stateCode: 'OPENED',
      lastModifiedDateTime: '2025-01-01T00:00:00Z',
    },
    {
      id: 'cr-2',
      dataRequestId: '1',
      dataProducerUid: 'CHE-222.222.222',
      dataProducerBur: '22222',
      stateCode: 'GRANTED',
      lastModifiedDateTime: '2025-01-02T00:00:00Z',
    },
  ],
  totalItems: 2,
  totalPages: 1,
  currentPage: 0,
  pageSize: 10,
};

export const mockConsentRequestStatusSummary: ConsentRequestStatusSummaryDto = {
  uid: { total: 1562, open: 86, granted: 978, declined: 498 },
  bur: { total: 2536, open: 244, granted: 2006, declined: 286 },
};

export type MockDataRequestService = Mockify<DataRequestService>;

/**
 * Factory that creates a strict mock implementation of DataRequestService for tests.
 * All methods are vi.fn mocks returning the same default values as the standalone mock above.
 *
 * CommentLastReviewed: 2025-11-04
 */
export function createMockDataRequestService(): MockDataRequestService {
  return {
    approveDataRequest: vi.fn().mockResolvedValue(mockDataRequests[0]),
    createDataRequest: vi.fn().mockResolvedValue(mockDataRequests[0]),
    deleteDataRequest: vi.fn().mockResolvedValue(undefined),
    fetchDataRequest: vi.fn(),
    fetchDataRequests: vi.fn().mockResolvedValue(mockDataRequests),
    exportConsentRequests: vi.fn().mockResolvedValue(new Blob(['uid;bur'], { type: 'text/csv' })),
    fetchProducersMetadata: vi.fn().mockResolvedValue(mockConsentRequestStatusSummary),
    getConsentRequestsOfDataRequest: vi.fn().mockResolvedValue(mockConsentRequestsPage),
    getConsentRequestsOfDataRequestAndUid: vi.fn().mockResolvedValue(mockConsentRequestsPage.items),
    openConsentRequestsForUid: vi.fn().mockResolvedValue([]),
    openConsentRequestsForUids: vi.fn().mockResolvedValue([]),
    retreatDataRequest: vi.fn().mockResolvedValue(mockDataRequests[0]),
    activateDataRequest: vi.fn().mockResolvedValue(mockDataRequests[0]),
    pauseDataRequest: vi.fn().mockResolvedValue(mockDataRequests[0]),
    terminateDataRequest: vi.fn().mockResolvedValue(mockDataRequests[0]),
    submitDataRequest: vi.fn().mockResolvedValue(undefined),
    updateDataRequestDetails: vi.fn().mockResolvedValue(undefined),
    updateDataRequestValidRedirectUriRegex: vi.fn().mockResolvedValue(undefined),
    uploadLogo: vi.fn().mockResolvedValue(undefined),
    releaseDataRequestToBeActivated: vi.fn().mockResolvedValue(mockDataRequests[0]),
    releaseDataRequestToProvider: vi.fn().mockResolvedValue(mockDataRequests[0]),
    setSignatureType: vi.fn().mockResolvedValue(mockDataRequests[0]),
  } satisfies MockDataRequestService;
}
