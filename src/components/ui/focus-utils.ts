const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function isElementRenderedAndFocusable(
  element: HTMLElement,
  container: HTMLElement
): boolean {
  if (
    element.hasAttribute('disabled') ||
    (typeof element.matches === 'function' && element.matches(':disabled'))
  ) {
    return false;
  }

  const view =
    element.ownerDocument?.defaultView ??
    (typeof window !== 'undefined' ? window : null);

  let current: HTMLElement | null = element;
  let insideContainer = true;
  while (current) {
    if (
      current.hidden ||
      current.hasAttribute('hidden') ||
      current.hasAttribute('inert') ||
      ('inert' in current &&
        Boolean((current as HTMLElement & { inert?: boolean }).inert))
    ) {
      return false;
    }

    if (insideContainer && current.getAttribute('aria-hidden') === 'true') {
      return false;
    }

    if (view) {
      const style = view.getComputedStyle(current);
      if (
        style.display === 'none' ||
        style.visibility === 'hidden' ||
        style.visibility === 'collapse'
      ) {
        return false;
      }
    }

    if (current === container) {
      insideContainer = false;
    }
    current = current.parentElement;
  }

  if (
    typeof element.getClientRects === 'function' &&
    element.getClientRects().length === 0
  ) {
    return false;
  }

  return true;
}

export function getFocusableElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => isElementRenderedAndFocusable(element, container)
  );
}

export function handleFocusTrapKeyDown(event: KeyboardEvent, container: HTMLElement | null) {
  if (event.key !== 'Tab' || !container) return;
  const focusable = getFocusableElements(container);
  if (focusable.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement as HTMLElement | null;

  if (event.shiftKey) {
    if (
      !active ||
      active === first ||
      active === container ||
      !container.contains(active)
    ) {
      event.preventDefault();
      last.focus();
    }
  } else if (
    !active ||
    active === last ||
    active === container ||
    !container.contains(active)
  ) {
    event.preventDefault();
    first.focus();
  }
}
