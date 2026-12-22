import { useSyncExternalStore } from 'react';
import { hasDOM } from '../../core/platform';

function subscribe(update: () => void) {
  if (!hasDOM) return () => {};
  let subscribed = true;
  // During blur the browser may still report the old element. Read again after focus settles.
  const afterBlur = () =>
    Promise.resolve().then(() => {
      if (subscribed) update();
    });
  document.addEventListener('focusin', update);
  document.addEventListener('focusout', afterBlur);
  return () => {
    subscribed = false;
    document.removeEventListener('focusin', update);
    document.removeEventListener('focusout', afterBlur);
  };
}

const read = () => (hasDOM ? document.activeElement : null);
const serverSnapshot = () => null;

/** The currently focused DOM element. Native and server renders return null. */
export function useActiveElement(): Element | null {
  return useSyncExternalStore(subscribe, read, serverSnapshot);
}
