import type { GestureResponderEvent, GestureResponderHandlers } from 'react-native';

import { isWeb } from '../platform';

/**
 * Ends a responder negotiation at the view that calls it: returns false (the
 * view does not want the touch) and keeps the question from views further out.
 *
 * On native, RN `Modal` becomes the responder of any touch its content does not
 * claim on touch start, so no gesture bubbles out to the page. Once it is the
 * responder, only views above it are asked about the moves that follow, so a drag
 * recognised by movement (swiping a sheet or drawer away) never starts. Called
 * from the modal's card, this stops the question before it gets to RN `Modal`:
 * gestures still stay in the window, and the touch stays free for the card, or
 * anything in it, to claim once it moves.
 *
 * Put it on a view that is already mounted natively, not on a wrapper added for
 * it: handlers keep React Native from flattening a view, and an extra native
 * view around a tall sheet hides the sheet from iOS accessibility.
 */
export function declineTouch(event: GestureResponderEvent): false {
  if (!isWeb) event.stopPropagation();
  return false;
}

/** `declineTouch` for a modal card that recognises no gesture of its own. */
export const modalCardTouchProps: GestureResponderHandlers = isWeb
  ? {}
  : { onStartShouldSetResponder: declineTouch, onMoveShouldSetResponder: declineTouch };
