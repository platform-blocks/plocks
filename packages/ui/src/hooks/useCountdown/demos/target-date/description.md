---
title: Count down to a date
category: basics
order: 10
tags: [countdown, date]
status: stable
hidden: false
---

Pass `targetDate` and the countdown starts on mount, returning the time left split into `days`, `hours`, `minutes` and `seconds`. The time left is recomputed from the clock on every tick, so it stays correct after the tab or app was in the background.
