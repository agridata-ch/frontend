import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { createMockDocument, MockLocation } from '@/shared/testing/mocks';
import { createTranslocoTestingModule } from '@/shared/testing/transloco-testing.module';
import { ButtonComponent } from '@/shared/ui/button';

import { ReturnToAppComponent } from './return-to-app.component';

describe('ReturnToAppComponent', () => {
  let fixture: ComponentFixture<ReturnToAppComponent>;
  let component: ReturnToAppComponent;
  let componentRef: ComponentRef<ReturnToAppComponent>;
  let mockLocation: MockLocation;

  beforeEach(async () => {
    const mockDocument = createMockDocument();
    mockLocation = mockDocument.location;

    await TestBed.configureTestingModule({
      imports: [
        ReturnToAppComponent,
        createTranslocoTestingModule({
          langs: {
            de: {
              producer: {
                returnToApp: {
                  button: 'Zurück zu',
                  unverified: 'Adresse ungeprüft',
                },
              },
            },
          },
        }),
      ],
      providers: [mockDocument.provider],
    }).compileComponents();

    fixture = TestBed.createComponent(ReturnToAppComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('verified', false);
  });

  it('shows the target host in the button without the unverified hint when verified', () => {
    componentRef.setInput('verified', true);
    componentRef.setInput('url', 'https://example.ch/path');
    fixture.detectChanges();

    const button: HTMLElement = fixture.debugElement.query(
      By.directive(ButtonComponent),
    ).nativeElement;
    const host: HTMLElement = fixture.nativeElement;

    expect(button.textContent?.replaceAll(/\s+/g, ' ').trim()).toBe('Zurück zu example.ch');
    expect(host.textContent).not.toContain('Adresse ungeprüft');
  });

  it('shows the unverified hint when not verified', () => {
    componentRef.setInput('url', 'https://example.ch/path');
    fixture.detectChanges();

    const host: HTMLElement = fixture.nativeElement;

    expect(host.textContent).toContain('Adresse ungeprüft');
  });

  it('renders nothing for an invalid url', () => {
    componentRef.setInput('url', 'javascript:alert(1)');
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.directive(ButtonComponent))).toBeNull();
  });

  it('exposes the host of an https url', () => {
    componentRef.setInput('url', 'https://example.ch/path?x=1');

    expect(component['target']()?.host).toBe('example.ch');
  });

  it.each(['javascript:alert(1)', 'data:text/html,hi', 'not a url', ''])(
    'rejects the unsafe or invalid url %s',
    (url) => {
      componentRef.setInput('url', url);

      expect(component['target']()).toBeNull();
    },
  );

  it('navigates to the url on button click', () => {
    componentRef.setInput('url', 'https://example.ch/path');
    fixture.detectChanges();

    fixture.debugElement
      .query(By.directive(ButtonComponent))
      .triggerEventHandler('handleClick', null);

    expect(mockLocation.href).toBe('https://example.ch/path');
  });
});
