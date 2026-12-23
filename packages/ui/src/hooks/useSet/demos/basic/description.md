---
title: Set of tags
category: basics
order: 10
tags: [set, collection]
status: stable
hidden: false
---

`useSet()` returns a real `Set` whose `add`, `delete` and `clear` trigger a render. The same object is returned every render, so depend on `set.size` rather than the set itself.
