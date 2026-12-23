---
title: Hold to repeat
category: basics
order: 10
tags: [press, hold, repeat, stepper]
status: stable
hidden: false
---

Spread `onPressIn` and `onPressOut` onto a `Button` or `Pressable`. A tap fires once; holding repeats after `delay` every `interval` ms, and `accelerate` speeds the repeats up the longer the press lasts. `disabled` stops a hold in progress, here at the limits.
