---
title: Tour
since: 0.5.0
category: overlay
tags: [tour, onboarding, walkthrough, spotlight, coachmark, guide]
playground: false
---

Tour walks users through an interface step by step, dimming the screen around a highlighted `Tour.Target` and showing a card next to it.

Targets are matched to steps by id, per tour: a `Tour.Target` rendered inside `<Tour>…</Tour>`, or given a `tour` prop (a `useTour` controller or a tour `id`), belongs to that tour alone, and any other target is shared. A tour uses its own target when it has one under the id and a shared one otherwise; it never uses another tour's, so two tours can reuse the same ids.

`onClose(reason, step, index)` runs for every close with what caused it: `finish`, `skip`, `close-button`, `escape-key`, `backdrop-press`, `back-button` or `programmatic`. `onFinish` runs only when the last step is completed and `onSkip` only for the Skip button or `skip()`.

The cut-out follows its target as it moves: layout changes everywhere, plus scrolling and resizing on web. Native scroll containers report nothing by themselves, so when a target can scroll while the tour is open, call `tour.remeasure()` (or `Tour.remeasure()`) from the container's `onScroll`. Steps with `allowTargetInteraction` are followed frame by frame on native without it.

Built-in labels are translated through the i18n keys `plocks.back`, `plocks.next`, `plocks.finish`, `plocks.skip`, `plocks.close` and `plocks.step_of`; the `labels` prop overrides them.
