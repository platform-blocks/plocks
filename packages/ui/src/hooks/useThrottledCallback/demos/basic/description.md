---
title: Throttled handler
category: basics
order: 10
tags: [throttle, callback]
status: stable
hidden: false
---

The wrapped function runs on the first call, then at most once per second; calls in between collapse into one trailing call with the latest arguments. The wrapper keeps its identity and exposes `.cancel()` and `.flush()`.
