---
title: Count down a duration
category: basics
order: 20
tags: [countdown, duration, resend]
status: stable
hidden: false
---

Pass `countStart` (in ms) to count through a duration instead. It waits for `start()`, `stop()` pauses with the time left kept, and `onComplete` fires once at zero; starting again after that runs a new countdown.
