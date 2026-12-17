import { TestBed } from '@angular/core/testing';

import { ACTING_ROLES } from '@/shared/constants/constants';
import {
  createMockAgridataStateService,
  createMockDataProductDocumentService,
  createMockDataProductService,
  MockAgridataStateService,
  MockDataProductDocumentService,
  MockDataProductService,
} from '@/shared/testing/mocks';

import { AgridataStateService } from './agridata-state.service';
import { DataProductDocumentService } from './data-product-document.service';
import { DataProductSourcesService } from './data-product-sources.service';
import { DataProductService } from './data-product.service';

describe('DataProductSourcesService', () => {
  let service: DataProductSourcesService;
  let dataProductService: MockDataProductService;
  let documentService: MockDataProductDocumentService;
  let stateService: MockAgridataStateService;

  beforeEach(() => {
    dataProductService = createMockDataProductService();
    documentService = createMockDataProductDocumentService();
    stateService = createMockAgridataStateService();
    TestBed.configureTestingModule({
      providers: [
        { provide: DataProductService, useValue: dataProductService },
        { provide: AgridataStateService, useValue: stateService },
        { provide: DataProductDocumentService, useValue: documentService },
      ],
    });
    service = TestBed.inject(DataProductSourcesService);
  });

  describe('publicSource', () => {
    it('reads through the public endpoints', async () => {
      await service.publicSource.getProduct('p1');
      await service.publicSource.listDocuments('p1');
      await service.publicSource.downloadDocument('p1', 'd1');

      expect(dataProductService.getPublicProductById).toHaveBeenCalledWith('p1');
      expect(documentService.listDocumentsPublic).toHaveBeenCalledWith('p1');
      expect(documentService.downloadDocumentPublic).toHaveBeenCalledWith('p1', 'd1');
      expect(dataProductService.getDataProductById).not.toHaveBeenCalled();
    });
  });

  describe('internalSource', () => {
    it('reads through the authenticated endpoints', async () => {
      stateService.__testSignals.actingRole.set(ACTING_ROLES.PRODUCER);

      await service.internalSource.getProduct('p1');
      await service.internalSource.listDocuments('p1');
      await service.internalSource.downloadDocument('p1', 'd1');

      expect(dataProductService.getDataProductById).toHaveBeenCalledWith(
        'p1',
        ACTING_ROLES.PRODUCER,
      );
      expect(documentService.listDocuments).toHaveBeenCalledWith('p1', ACTING_ROLES.PRODUCER);
      expect(documentService.downloadDocument).toHaveBeenCalledWith(
        'p1',
        'd1',
        ACTING_ROLES.PRODUCER,
      );
      expect(dataProductService.getPublicProductById).not.toHaveBeenCalled();
    });
  });
});
