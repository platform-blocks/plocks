---
title: External toolbar
category: behavior
order: 90
tags: [datatable, store, toolbar, headless]
highlightLines: []
status: stable
hidden: false
---

`useDataTable` creates a store that holds the table's state. Pass it to `store` and to the `DataTable.GlobalFilter`, `DataTable.ColumnVisibilityToggle`, `DataTable.ExportButton` and `DataTable.SelectionBar` blocks, which can then sit anywhere; `withToolbar={false}` hides the built-in toolbar.
