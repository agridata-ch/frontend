import { inject, Service } from '@angular/core';

import { DataProductDocumentMetadataDto, PublicDataProductDto } from '@/entities/openapi';

import { AgridataStateService } from './agridata-state.service';
import { DataProductDocumentService } from './data-product-document.service';
import { DataProductService } from './data-product.service';

/** Where a data product and its documents are read from. */
export interface DataProductSource {
  downloadDocument: (productId: string, documentId: string) => Promise<Blob>;
  getProduct: (productId: string) => Promise<PublicDataProductDto>;
  /** Public catalog context (anonymous visitors) as opposed to authenticated producers. */
  isPublic: boolean;
  listDocuments: (productId: string) => Promise<DataProductDocumentMetadataDto[]>;
}

/**
 * Provides the read sources for displaying a single data product: the public endpoints (data
 * catalog) and the authenticated ones (producers may read all active products). Lets a view stay
 * agnostic of which API it is talking to.
 *
 * CommentLastReviewed: 2026-12-17
 */
@Service()
export class DataProductSourcesService {
  private readonly dataProductService = inject(DataProductService);
  private readonly documentService = inject(DataProductDocumentService);
  private readonly stateService = inject(AgridataStateService);

  readonly internalSource: DataProductSource = {
    downloadDocument: (productId, documentId) =>
      this.documentService.downloadDocument(productId, documentId, this.stateService.actingRole()),
    getProduct: (productId) =>
      this.dataProductService.getDataProductById(productId, this.stateService.actingRole()),
    isPublic: false,
    listDocuments: (productId) =>
      this.documentService.listDocuments(productId, this.stateService.actingRole()),
  };

  readonly publicSource: DataProductSource = {
    downloadDocument: (productId, documentId) =>
      this.documentService.downloadDocumentPublic(productId, documentId),
    getProduct: (productId) => this.dataProductService.getPublicProductById(productId),
    isPublic: true,
    listDocuments: (productId) => this.documentService.listDocumentsPublic(productId),
  };
}
