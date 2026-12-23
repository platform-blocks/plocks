---
title: Debounced state
category: basics
order: 10
tags: [debounce, state, input]
status: stable
hidden: false
---

The setter applies the last value 300 ms after calls stop, so the component re-renders once per pause instead of once per keystroke. Pass `{ leading: true }` to apply the first call immediately.
