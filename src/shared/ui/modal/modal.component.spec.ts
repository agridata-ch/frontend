import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { createTranslocoTestingModule } from '@/shared/testing/transloco-testing.module';
import { ButtonComponent } from '@/shared/ui/button';

import { ModalComponent } from './modal.component';
import { ModalSize } from './modal.model';

describe('ModalComponent', () => {
  let fixture: ComponentFixture<ModalComponent>;
  let component: ModalComponent;
  let componentRef: ComponentRef<ModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalComponent, createTranslocoTestingModule()],
    }).compileComponents();

    fixture = TestBed.createComponent(ModalComponent);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not display modal when open is false', () => {
    componentRef.setInput('open', false);
    fixture.detectChanges();

    const dialog = fixture.debugElement.query(By.css('dialog')).nativeElement;
    expect(dialog.open).toBe(false);
  });

  it('should display modal when open is true', () => {
    componentRef.setInput('open', true);
    fixture.detectChanges();

    const dialog = fixture.debugElement.query(By.css('dialog')).nativeElement;
    expect(dialog.open).toBe(true);
  });

  it('should display custom title', () => {
    const testTitle = 'test.modal.title';
    componentRef.setInput('open', true);
    componentRef.setInput('title', testTitle);
    fixture.detectChanges();

    const titleElement = fixture.debugElement.query(By.css('h2'));
    expect(titleElement.nativeElement.textContent).toContain(testTitle);
  });

  it('should not render a heading when the title is empty', () => {
    componentRef.setInput('open', true);
    componentRef.setInput('title', '');
    fixture.detectChanges();

    expect(fixture.debugElement.query(By.css('h2'))).toBeNull();
  });

  it('should label the dialog with its title', () => {
    componentRef.setInput('open', true);
    componentRef.setInput('title', 'test.modal.title');
    fixture.detectChanges();

    const dialog = fixture.debugElement.query(By.css('dialog')).nativeElement;
    expect(dialog.getAttribute('aria-label')).toBe('test.modal.title');
  });

  it('should not set an empty label when the title is empty', () => {
    componentRef.setInput('open', true);
    componentRef.setInput('title', '');
    fixture.detectChanges();

    const dialog = fixture.debugElement.query(By.css('dialog')).nativeElement;
    expect(dialog.hasAttribute('aria-label')).toBe(false);
  });

  it('should open the dialog as a modal so focus is trapped inside', async () => {
    const dialog = fixture.debugElement.query(By.css('dialog')).nativeElement;
    const showModalSpy = vi.spyOn(dialog, 'showModal');

    componentRef.setInput('open', true);
    await fixture.whenStable();

    expect(showModalSpy).toHaveBeenCalledTimes(1);
  });

  it('should focus the dialog itself, not the close button, when it opens', async () => {
    componentRef.setInput('open', true);
    await fixture.whenStable();

    const dialog = fixture.debugElement.query(By.css('dialog')).nativeElement;
    expect(document.activeElement).toBe(dialog);
  });

  it('should close the dialog when open becomes false', async () => {
    componentRef.setInput('open', true);
    await fixture.whenStable();
    const dialog = fixture.debugElement.query(By.css('dialog')).nativeElement;
    const closeSpy = vi.spyOn(dialog, 'close');

    componentRef.setInput('open', false);
    await fixture.whenStable();

    expect(closeSpy).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(false);
  });

  it('should sync open and emit closed when the browser closes the dialog itself', async () => {
    componentRef.setInput('open', true);
    await fixture.whenStable();
    const closedSpy = vi.fn();
    component.closed.subscribe(closedSpy);
    const dialog = fixture.debugElement.query(By.css('dialog')).nativeElement;

    // e.g. the Android back gesture: the dialog closes without going through the component
    dialog.open = false;
    dialog.dispatchEvent(new Event('close'));

    expect(component.open()).toBe(false);
    expect(closedSpy).toHaveBeenCalledWith(true);
  });

  it('should focus the closest remaining element when the opener was removed', async () => {
    const container = document.createElement('div');
    const menuTrigger = document.createElement('button');
    const menu = document.createElement('div');
    const menuItem = document.createElement('button');
    menu.appendChild(menuItem);
    container.append(menuTrigger, menu);
    document.body.appendChild(container);
    menuItem.focus();
    // The row menu closes in the same render pass that opens the modal, so the opener is gone
    // before the modal renders.
    menu.remove();

    componentRef.setInput('open', true);
    await fixture.whenStable();
    componentRef.setInput('open', false);
    await fixture.whenStable();

    expect(document.activeElement).toBe(menuTrigger);
    container.remove();
  });

  it('should default to the action size with min-height', () => {
    expect(component['containerClass']()).toBe('sm:w-xl sm:min-h-100');
  });

  it.each([
    [ModalSize.Action, true, 'sm:w-xl sm:min-h-100'],
    [ModalSize.View, true, 'sm:w-3xl sm:min-h-100'],
    [ModalSize.Action, false, 'sm:w-xl'],
    [ModalSize.View, false, 'sm:w-3xl'],
  ])(
    'should map size %s with close button %s to container class %s',
    (size, showCloseButton, expected) => {
      componentRef.setInput('size', size);
      componentRef.setInput('showCloseButton', showCloseButton);

      expect(component['containerClass']()).toBe(expected);
    },
  );

  it('should display close button by default', () => {
    componentRef.setInput('open', true);
    fixture.detectChanges();

    const buttons = fixture.debugElement.queryAll(By.directive(ButtonComponent));
    expect(buttons).toHaveLength(1);
  });

  it('should hide close button when showCloseButton is false', () => {
    componentRef.setInput('open', true);
    componentRef.setInput('showCloseButton', false);
    fixture.detectChanges();

    const buttons = fixture.debugElement.queryAll(By.directive(ButtonComponent));
    expect(buttons).toHaveLength(0);
  });

  it('should close modal and emit closed event when close button is clicked', () => {
    componentRef.setInput('open', true);
    fixture.detectChanges();

    const closedSpy = vi.fn();
    component.closed.subscribe(closedSpy);

    const buttons = fixture.debugElement.queryAll(By.directive(ButtonComponent));
    const closeButton = buttons[0];
    closeButton.triggerEventHandler('handleClick', null);
    fixture.detectChanges();

    expect(component.open()).toBe(false);
    expect(closedSpy).toHaveBeenCalledWith(true);
  });

  it('should close modal when close method is called', () => {
    componentRef.setInput('open', true);
    fixture.detectChanges();

    const closedSpy = vi.fn();
    component.closed.subscribe(closedSpy);

    component.close();
    fixture.detectChanges();

    expect(component.open()).toBe(false);
    expect(closedSpy).toHaveBeenCalledWith(true);
  });

  // Focus is inside the modal dialog while it is open, so keys reach the dialog first.
  const pressEscape = (): void => {
    fixture.debugElement
      .query(By.css('dialog'))
      .nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  };

  it('should close modal and emit closed event when Escape is pressed while open', () => {
    componentRef.setInput('open', true);
    fixture.detectChanges();

    const closedSpy = vi.fn();
    component.closed.subscribe(closedSpy);

    pressEscape();
    fixture.detectChanges();

    expect(component.open()).toBe(false);
    expect(closedSpy).toHaveBeenCalledWith(true);
  });

  it('should not close on Escape when showCloseButton is false', () => {
    componentRef.setInput('open', true);
    componentRef.setInput('showCloseButton', false);
    fixture.detectChanges();

    const closedSpy = vi.fn();
    component.closed.subscribe(closedSpy);

    pressEscape();
    fixture.detectChanges();

    expect(component.open()).toBe(true);
    expect(closedSpy).not.toHaveBeenCalled();
  });

  it('should stop Escape from reaching document listeners behind the modal', () => {
    componentRef.setInput('open', true);
    fixture.detectChanges();

    const bubbleListener = vi.fn();
    document.addEventListener('keydown', bubbleListener);

    pressEscape();

    expect(bubbleListener).not.toHaveBeenCalled();
    document.removeEventListener('keydown', bubbleListener);
  });

  it('should project content into modal body', () => {
    const testContent = 'Test modal content';
    const fixtureWithContent = TestBed.createComponent(ModalComponent);
    const componentRefWithContent = fixtureWithContent.componentRef;

    componentRefWithContent.setInput('open', true);
    fixtureWithContent.nativeElement.innerHTML = testContent;
    fixtureWithContent.detectChanges();

    const modalBody = fixtureWithContent.debugElement.query(By.css('.overflow-y-auto'));
    expect(modalBody).not.toBeNull();
  });
});
