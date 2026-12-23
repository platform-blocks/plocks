---
title: Idle after 3 seconds
category: basics
order: 10
tags: [idle, activity]
status: stable
hidden: false
---

`useIdle(timeout)` returns `{ idle, reset }`. On the web any key, pointer, touch, scroll or wheel event on the document counts as activity. iOS and Android have no global input stream, so only returning to the foreground and keyboard changes are detected: call `reset()` from your own handlers, such as `onTouchStart` on a root view, as this demo does.
