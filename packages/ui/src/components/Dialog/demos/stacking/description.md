---
title: Stacking
category: behavior
order: 90
tags: [dialog, stack, nested]
highlightLines: []
status: stable
hidden: false
---

With `withStackTransform` on the `DialogProvider`, dialogs opened on top of one another stay mounted and step back behind the newest one; `maxStackDepth` caps how many remain visible. Escape, back and backdrop presses only reach the top dialog.
