import { useEffect, useEffectEvent, type RefObject } from 'react';

const focusable = 'a[href], button, input, select, textarea, summary, [tabindex]';

/** Keep keyboard focus in the open dialog and restore it when the dialog closes. */
export function useDialogFocus(
  dialog: RefObject<HTMLElement | null>,
  open: boolean,
  onEscape: () => void,
  opener?: RefObject<HTMLElement | null>,
) {
  const close = useEffectEvent(onEscape);
  useEffect(() => {
    const container = dialog.current;
    if (!open || !container) return;
    const previousFocus = opener?.current ?? document.activeElement;
    container.focus({ preventScroll: true });

    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab') return;
      const controls = Array.from(container.querySelectorAll<HTMLElement>(focusable)).filter((control) =>
        control.tabIndex >= 0 && !control.matches(':disabled') && control.getClientRects().length > 0
        && !control.closest('[aria-hidden="true"], [inert]') && getComputedStyle(control).visibility === 'visible',
      );
      const index = controls.indexOf(document.activeElement as HTMLElement);
      if (!controls.length || index < 0 || (event.shiftKey ? index === 0 : index === controls.length - 1)) {
        event.preventDefault();
        (event.shiftKey ? controls.at(-1) : controls[0])?.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, [dialog, open, opener]);
}
