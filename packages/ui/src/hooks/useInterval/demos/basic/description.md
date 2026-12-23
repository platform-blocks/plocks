---
title: Start and stop
category: basics
order: 10
tags: [interval, timer]
status: stable
hidden: false
---

`useInterval(fn, ms)` returns `start`, `stop`, `toggle` and `active`. The interval is stopped until you start it (or pass `{ autoInvoke: true }`) and is cleared on unmount.
