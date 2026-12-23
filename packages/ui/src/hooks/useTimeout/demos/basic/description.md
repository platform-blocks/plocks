---
title: Delayed call
category: basics
order: 10
tags: [timeout, delay]
status: stable
hidden: false
---

`start()` schedules the function once after the delay, and calling it again restarts the wait. `clear()` cancels it; a pending call is also cancelled on unmount.
