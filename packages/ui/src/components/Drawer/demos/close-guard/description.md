---
title: Close guard
category: behavior
order: 50
tags: [drawer, guard, unsaved]
highlightLines: []
status: stable
hidden: false
---

A drawer runs the same close guard as Dialog: `onBeforeClose` on the drawer, or `useDialogCloseGuard` from anything inside it, can refuse the close button, Escape, a backdrop press, a swipe or Android back.
