import { provideHttpClient } from '@angular/common/http';
import { ComponentRef, ResourceRef, Signal, inputBinding, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { Mocked } from 'vitest';

import { DataRequestService } from '@/entities/api';
import { DataRequestDto } from '@/entities/openapi';
import { I18nService } from '@/shared/i18n';
import {
  MockResources,
  mockDataRequests,
  createMockDataRequestService,
  MockDataRequestService,
} from '@/shared/testing/mocks';

import { AdminDataRequestTableComponent } from './admin-data-request-table.component';

describe('DataRequestTableComponent', () => {
  let fixture: ComponentFixture<AdminDataRequestTableComponent>;
  let component: AdminDataRequestTableComponent;
  let componentRef: ComponentRef<AdminDataRequestTableComponent>;
  let mockI18nService: Mocked<I18nService>;
  let dataRequestService: MockDataRequestService;
  let dataRequestsResource: Signal<ResourceRef<DataRequestDto[] | undefined>>;
  beforeEach(async () => {
    mockI18nService = {
      translate: vi.fn(),
      useObjectTranslation: vi.fn(),
      lang: signal('de'),
    } as unknown as Mocked<I18nService>;
    dataRequestService = createMockDataRequestService();
    dataRequestsResource = signal(MockResources.createMockResourceRef(mockDataRequests));
    await TestBed.configureTestingModule({
      imports: [AdminDataRequestTableComponent],
      providers: [
        { provide: I18nService, useValue: mockI18nService },
        { provide: DataRequestService, useValue: dataRequestService },
        provideHttpClient(),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(AdminDataRequestTableComponent, {
      bindings: [
        inputBinding('dataRequestsResource', dataRequestsResource),
        inputBinding('dataRequests', signal(mockDataRequests)),
      ],
    });
    componentRef = fixture.componentRef;
    component = componentRef.instance;

    fixture.detectChanges();
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should emit action when row action is triggered', () => {
    const emitSpy = vi.spyOn(component.tableRowAction, 'emit');
    const request = mockDataRequests[0];

    const metadata = component['dataRequestsTableMetaData']();
    metadata.rowAction!(request);

    expect(emitSpy).toHaveBeenCalledWith(request);
  });

  it('dataRequestsTableMetaData should have correct structure', () => {
    const metadata = component['dataRequestsTableMetaData']();

    expect(metadata.idColumn).toBe('id');
    expect(metadata.columns).toHaveLength(6);
    expect(metadata.columns[0].sortable).toBe(true);
    expect(metadata.columns[0].renderer.type).toBe('template');
  });

  it('should sort by sortValueFn for title column', () => {
    const metadata = component['dataRequestsTableMetaData']();
    const titleColumn = metadata.columns[1];
    const item = mockDataRequests[0];

    mockI18nService.useObjectTranslation.mockReturnValue('Translated Title');

    expect(titleColumn.sortValueFn).toBeDefined();
    if (titleColumn.sortValueFn) {
      const result = titleColumn.sortValueFn(item);
      expect(result).toBe('Translated Title');
      expect(mockI18nService.useObjectTranslation).toHaveBeenCalledWith(item.title);
    }
  });

  it('should sort by sortValueFn for state column', () => {
    const metadata = component['dataRequestsTableMetaData']();
    const stateColumn = metadata.columns[5];
    const item = mockDataRequests[0];

    mockI18nService.translate.mockReturnValue('Translated State');

    expect(stateColumn.sortValueFn).toBeDefined();
    if (stateColumn.sortValueFn) {
      const result = stateColumn.sortValueFn(item);
      expect(result).toBe('Translated State');
      expect(mockI18nService.translate).toHaveBeenCalledWith(
        expect.stringContaining('data-request.stateCode.'),
        { date: undefined },
      );
    }
  });

  it.each([
    ['the contract template version', '2.1', '2.1'],
    ['a dash when there is no contract revision yet', undefined, '-'],
  ])('should render %s in the version column', (_label, version, expected) => {
    const versionColumn = component['dataRequestsTableMetaData']().columns[4];
    const item: DataRequestDto = { ...mockDataRequests[0], contractTemplateVersion: version };

    if (versionColumn.renderer.type === 'function') {
      expect(versionColumn.renderer.cellRenderFn(item)).toBe(expected);
    }
  });

  it('should sort the version column numerically', () => {
    const versionColumn = component['dataRequestsTableMetaData']().columns[4];
    const requests = ['1.10', '1.2', undefined, '1.9'].map((version): DataRequestDto => ({
      ...mockDataRequests[0],
      contractTemplateVersion: version,
    }));

    expect(versionColumn.sortable).toBe(true);
    const sorted = [...requests].sort(versionColumn.sortFn);

    expect(sorted.map((request) => request.contractTemplateVersion)).toEqual([
      undefined,
      '1.2',
      '1.9',
      '1.10',
    ]);
  });

  it('should have correct initial sort direction for submission date', () => {
    const metadata = component['dataRequestsTableMetaData']();
    const submissionDateColumn = metadata.columns[2];

    expect(submissionDateColumn.initialSortDirection).toBe('desc');
  });

  it('should render submission date correctly', () => {
    const metadata = component['dataRequestsTableMetaData']();
    const submissionDateColumn = metadata.columns[2];
    const item = mockDataRequests[0];

    if (submissionDateColumn.renderer.type === 'function') {
      const result = submissionDateColumn.renderer.cellRenderFn(item);
      expect(result).toBe(item.submissionDate);
    }
  });

  it('should render provider column correctly', () => {
    const metadata = component['dataRequestsTableMetaData']();
    const providerColumn = metadata.columns[3];
    const row = component['dataRequests']()[0];
    // The client table sorts the data in place, so mockDataRequests is reordered by the time
    // this runs. Pick a request that actually carries a provider name instead of a fixed index.
    const item = mockDataRequests.find((request) => request.dataSourceSystem?.name)!;
    expect(row).toBeTruthy();

    mockI18nService.useObjectTranslation.mockReturnValue('Translated Provider Name');

    expect(providerColumn.sortValueFn).toBeDefined();
    if (providerColumn.sortValueFn) {
      const result = providerColumn.sortValueFn(item);
      expect(result).toBe('Translated Provider Name');
      expect(mockI18nService.useObjectTranslation).toHaveBeenCalledWith(
        item.dataSourceSystem?.name,
      );
    }
  });
});
