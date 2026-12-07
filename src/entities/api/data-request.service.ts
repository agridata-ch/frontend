import { inject, Service } from '@angular/core';
import { firstValueFrom, map } from 'rxjs';

import { DataRequestsService } from '@/entities/openapi/api/dataRequests.service';
import { ActingRole } from '@/shared/constants/constants';
import { asPageResponse, PageResponseDto } from '@/shared/lib/api.helper';

import {
  ConsentRequestFundamentalViewDto,
  ConsentRequestOpenedDto,
  DataRequestDto,
  DataRequestStateEnum,
  DataRequestUpdateDto,
  DataRequestValidRedirectUriRegexUpdateDto,
  ResourceQueryDto,
  SignatureTypeEnum,
} from '../openapi';

/**
 * Service for managing data requests through the API. Provides methods to create, update, submit,
 * and retreat data requests, as well as upload logos. It integrates with the backend service to
 * maintain the lifecycle and details of data requests.
 *
 * CommentLastReviewed: 2026-12-14
 */
@Service()
export class DataRequestService {
  private readonly apiService = inject(DataRequestsService);

  fetchDataRequests(actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.getDataRequests(actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined),
    );
  }

  fetchDataRequest(id: string, actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.getDataRequest(
        id,
        actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined,
      ),
    );
  }

  // The backend sends a UTF-8 BOM so Excel detects the encoding; text decoding strips it, so re-add it.
  exportConsentRequests(dataRequestId: string, actingRole?: ActingRole): Promise<Blob> {
    return firstValueFrom(
      this.apiService
        .exportConsentRequestsOfDataRequest(
          dataRequestId,
          actingRole as 'CONSUMER' | 'ADMIN' | undefined,
          undefined,
          undefined,
          { httpHeaderAccept: 'text/csv' },
        )
        .pipe(map((csv: string) => new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }))),
    );
  }

  fetchProducersMetadata(dataRequestId: string) {
    return firstValueFrom(
      this.apiService.getConsentRequestStatusSummaryOfDataRequest(dataRequestId),
    );
  }

  getConsentRequestsOfDataRequest = (
    dataRequestId: string,
    queryDto: ResourceQueryDto,
    actingRole?: ActingRole,
  ): Promise<PageResponseDto<ConsentRequestFundamentalViewDto>> => {
    return firstValueFrom(
      this.apiService
        .getConsentRequestsOfDataRequest(
          dataRequestId,
          undefined, // lastModifiedFrom
          queryDto.page,
          queryDto.searchTerm,
          queryDto.size,
          queryDto.sortParams,
          actingRole as 'CONSUMER' | 'PROVIDER' | undefined,
        )
        .pipe(map((response) => asPageResponse(response))),
    );
  };

  getConsentRequestsOfDataRequestAndUid(
    id: string,
    uid: string,
  ): Promise<ConsentRequestFundamentalViewDto[]> {
    return firstValueFrom(this.apiService.getConsentRequestsOfDataRequestAndUid(id, uid));
  }

  openConsentRequestsForUid(
    dataRequestId: string,
    uid: string,
    burs: string[],
  ): Promise<ConsentRequestOpenedDto[]> {
    return firstValueFrom(this.apiService.openConsentRequestsForUid(dataRequestId, uid, { burs }));
  }

  openConsentRequestsForUids(
    dataRequestId: string,
    uids: string[],
  ): Promise<ConsentRequestOpenedDto[]> {
    return firstValueFrom(this.apiService.openConsentRequestsForUids(dataRequestId, { uids }));
  }

  async createDataRequest(dataRequest: DataRequestUpdateDto): Promise<DataRequestDto> {
    return firstValueFrom(this.apiService.createDataRequestDraft(dataRequest));
  }

  async updateDataRequestDetails(dataRequestId: string, dataRequest: DataRequestUpdateDto) {
    return firstValueFrom(this.apiService.updateDataRequestDetails(dataRequestId, dataRequest));
  }

  async updateDataRequestValidRedirectUriRegex(
    dataRequestId: string,
    validRedirectUriRegex: DataRequestValidRedirectUriRegexUpdateDto,
  ): Promise<DataRequestDto> {
    return firstValueFrom(
      this.apiService.updateDataRequestValidRedirectUriRegex(dataRequestId, validRedirectUriRegex),
    );
  }

  async deleteDataRequest(dataRequestId: string) {
    return firstValueFrom(this.apiService.deleteDataRequest(dataRequestId));
  }

  async uploadLogo(dataRequestId: string, logo: File) {
    const logoBlob = new Blob([logo], { type: logo.type });
    return firstValueFrom(this.apiService.updateDataRequestLogo(dataRequestId, logoBlob));
  }

  async submitDataRequest(dataRequestId: string, actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.setDataRequestStatus(
        dataRequestId,
        JSON.stringify(DataRequestStateEnum.InReview),
        actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined,
      ),
    );
  }

  async retreatDataRequest(dataRequestId: string, actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.setDataRequestStatus(
        dataRequestId,
        JSON.stringify(DataRequestStateEnum.Draft),
        actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined,
      ),
    );
  }

  async approveDataRequest(dataRequestId: string, actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.setDataRequestStatus(
        dataRequestId,
        JSON.stringify(DataRequestStateEnum.ToBeSignedByConsumer),
        actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined,
      ),
    );
  }

  async activateDataRequest(dataRequestId: string, actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.setDataRequestStatus(
        dataRequestId,
        JSON.stringify(DataRequestStateEnum.Active),
        actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined,
      ),
    );
  }

  async pauseDataRequest(dataRequestId: string, actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.setDataRequestStatus(
        dataRequestId,
        JSON.stringify(DataRequestStateEnum.Paused),
        actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined,
      ),
    );
  }

  async terminateDataRequest(dataRequestId: string, actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.setDataRequestStatus(
        dataRequestId,
        JSON.stringify(DataRequestStateEnum.TerminationPending),
        actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined,
      ),
    );
  }

  async releaseDataRequestToProvider(dataRequestId: string, actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.setDataRequestStatus(
        dataRequestId,
        JSON.stringify(DataRequestStateEnum.ToBeSignedByProvider),
        actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined,
      ),
    );
  }

  async releaseDataRequestToBeActivated(dataRequestId: string, actingRole?: ActingRole) {
    return firstValueFrom(
      this.apiService.setDataRequestStatus(
        dataRequestId,
        JSON.stringify(DataRequestStateEnum.ToBeActivated),
        actingRole as 'CONSUMER' | 'PROVIDER' | 'ADMIN' | undefined,
      ),
    );
  }

  async setSignatureType(
    dataRequestId: string,
    signatureType: SignatureTypeEnum,
    actingRole?: ActingRole,
  ) {
    return firstValueFrom(
      this.apiService.setSignatureType(
        dataRequestId,
        JSON.stringify(signatureType),
        actingRole as 'CONSUMER' | 'PROVIDER' | undefined,
      ),
    );
  }
}
