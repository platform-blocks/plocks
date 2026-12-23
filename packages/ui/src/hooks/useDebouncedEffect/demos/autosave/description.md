---
title: Debounced autosave
category: basics
order: 10
tags: [debounce, effect, autosave]
status: stable
hidden: false
---

The effect runs once the dependencies have been still for the wait, here 600 ms after the last keystroke. It may return a cleanup, which runs when the dependencies change again and on unmount.
