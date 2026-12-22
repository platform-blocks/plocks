---
title: Virtualized Tree
category: performance
order: 80
tags: [tree, performance, virtualization]
highlightLines: []
status: stable
hidden: false
---

Pass `virtualized` with an `h` to mount the visible rows and a buffer around them. Tree uses FlashList when installed and React Native’s FlatList otherwise. Branches expand immediately. Filtering, selection and web keyboard navigation operate on the full row list.
