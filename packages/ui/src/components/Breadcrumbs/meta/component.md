---
name: Breadcrumbs
title: Breadcrumbs
since: 0.1.0
category: navigation
tags: [navigation, breadcrumb, path, hierarchy]
playground: true
props:
  items: Array of `{ label, href?, icon?, onPress?, disabled? }` objects
  separator: Custom separator (string or React node) — defaults to '/'
  maxItems: Collapse middle items when total exceeds this number
  collapse: Move links that do not fit on one line into an overflow menu (`true` or `{ minVisible }`)
  overflowLabel: Accessible name of the overflow menu trigger
  size: Size token controlling fontSize + icon size + height
  showIcons: Render the per-item icon
  textStyle: Raw TextStyle escape hatch applied to each item label
  separatorStyle: Style applied to the separator wrapper
  labelProps: Override props applied to each item's label `<Text>` (style, fw, ff, size, c)
  separatorProps: Override props applied to string-separator `<Text>` elements
examples:
  - basic
  - separators
  - sizes
  - collapse
---

Breadcrumbs displays the path to the current page as navigation links.
