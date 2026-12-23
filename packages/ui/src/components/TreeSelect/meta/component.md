---
title: TreeSelect
description: Form field for choosing values from a nested tree.
source: "@plocks/ui"
status: stable
since: 0.3.0
category: input
accessibility: "The trigger announces a tree popup; the popup uses Tree's keyboard navigation and selection semantics."
related:
  - "Tree"
  - "Select"
props:
  - name: "data"
    type: "TreeNode[]"
    description: "Nested options keyed by id."
  - name: "mode"
    type: "'single' | 'multiple' | 'checkbox'"
    description: "Selection behavior."
    default: "single"
  - name: "searchable"
    type: boolean
    description: "Filters nodes by label."
    default: false
  - name: "renderPill"
    type: "(node: TreeNode, helpers: { remove: () => void; disabled: boolean }) => React.ReactNode"
    description: "Custom rendering of one selected-value pill in multiple and checkbox modes; remove deselects that value and disabled mirrors the field state. maxDisplayedValues overflow still applies."
  - name: "styles"
    type: "StylesProp<TreeSelectStylesNames>"
    description: "Style overrides per named part (root, label, description, error, helperText, frame, input, startSection, endSection, pills, pill, dropdown) — an object, or a function of the theme and props; also settable for every instance through `theme.components.TreeSelect.styles`"
examples:
  - basic
---

Branches open within the dropdown; in single and multiple mode, leaves are selectable.
