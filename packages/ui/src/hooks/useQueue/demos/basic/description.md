---
title: Limited queue
category: basics
order: 10
tags: [queue, limit]
status: stable
hidden: false
---

With `limit: 2` the first two items are in `state` and the rest wait in `queue`. Removing an active item through `update` moves the next waiting one up.
