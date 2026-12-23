---
title: Close guard
category: behavior
order: 60
tags: [dialog, guard, confirm, unsaved]
highlightLines: []
status: stable
hidden: false
---

`onBeforeClose` runs before the close button, Escape, a backdrop press, a swipe or Android back closes the dialog; return or resolve `false` to keep it open. Descendants can register their own guard with `useDialogCloseGuard`.
