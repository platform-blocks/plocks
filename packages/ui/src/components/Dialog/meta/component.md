---
title: Dialog
description: Accessible modal dialog / sheet for interruptive content, confirmations, and forms.
source: ui/src/components/Dialog
status: stable
since: 0.1.0
category: overlay
tags: [modal, dialog, overlay, sheet]
playground: true
accessibility: "role=dialog with aria-modal, named by its title (aria-labelledby) or accessibilityLabel. A modal layer: focus moves in on open, Tab is trapped, Escape / Android back close only the topmost overlay, and focus returns to the opener. The close button is labelled 'Close dialog'. Popovers, selects and menus opened inside render in the dialog's own overlay host, above it."
props:
  opened: Whether the dialog is shown
  variant: 'modal' | 'bottomsheet' | 'fullscreen'
  title: Optional title rendered in the header
  closable: Show the close button + handle escape/back gestures
  accessibilityLabel: Accessible name for an untitled dialog
  closeButtonLabel: Accessible label of the close button (default 'Close dialog')
  backdrop: Render the dimming backdrop
  backdropClosable: Whether tapping the backdrop closes the dialog
  onClose: Called when the dialog requests close
  showHeader: Show the styled header bar
  p: Body padding in every variant (default 20, 8 on top below a title or handle, 0 for fullscreen); `p={0}` for edge-to-edge content, `px` / `py` / `pt` / … for single edges
  titleProps: Override props applied to the title `<Text>` (style, fw, ff, size, c)
  autoFocus: Where focus lands on open (it always moves in) — the dialog itself by default, `true` for the first focusable field (web), or a ref to focus that element on any platform
  trapFocus: Keep Tab focus inside the dialog (web, default true); focus is always restored on close
  footer: Content pinned to the bottom edge while the body scrolls (or a `Dialog.Footer` child); clears the bottom safe-area inset and the keyboard
  stickyHeader: Keep the title bar pinned while the body scrolls (default true)
  stickyFooter: Keep the footer pinned while the body scrolls (default true)
  scrollable: Put a modal or fullscreen body in the scroll view from the start, so a footer added while open does not remount it (default false)
  onBeforeClose: Close guard run before every user-initiated close with the reason; return or resolve false to keep the dialog open
  fullScreenBelow: Render as the fullscreen variant below a theme breakpoint or px width
  snapPoints: Bottom-sheet resting heights (fractions, px, '50%', 'content')
  activeSnapPoint: Controlled index into `snapPoints`
  defaultActiveSnapPoint: Index into `snapPoints` the sheet opens at (default 0)
  onActiveSnapPointChange: Called with the index when the sheet settles on another snap point
  withHandle: Show the bottom-sheet drag handle (default whenever the sheet can be dragged)
  handlePosition: "'inside' | 'outside' — handle in the sheet's top edge or floating above it"
  withStackTransform: Keep the dialog visible, scaled and offset, behind dialogs opened on top of it (default false)
examples:
  - basic
  - confirmation
  - form
  - bottomsheet
  - bottomsheet-scroll
  - title-customization
  - padding
  - close-guard
  - footer
  - snap-points
  - stacking
  - fullscreen-below
---

The Dialog component presents content above the app, supporting focus trapping, scroll locking, and multiple presentation styles (modal, confirmation, bottom sheet).
