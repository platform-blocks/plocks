---
title: Map of quantities
category: basics
order: 10
tags: [map, collection]
status: stable
hidden: false
---

`useMap()` returns a real `Map` whose `set`, `delete` and `clear` trigger a render. The same object is returned every render, so depend on `map.size` or a derived value rather than the map itself.
