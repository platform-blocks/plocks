---
title: Client-only content
category: basics
order: 10
tags: [mount, ssr, hydration]
status: stable
hidden: false
---

`useMounted()` is `false` for the first render, on the server and the client alike, and `true` after mount, so content that depends on the clock or the device can wait without a hydration mismatch.
