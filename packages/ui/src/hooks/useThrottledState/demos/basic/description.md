---
title: Throttled state
category: basics
order: 10
tags: [throttle, state]
status: stable
hidden: false
---

The setter applies the first update immediately and then at most one per 500 ms, ending on the last value passed. The slider is uncontrolled, so only the throttled value re-renders the demo.
