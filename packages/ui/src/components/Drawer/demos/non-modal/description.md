---
title: Non-modal
category: behavior
order: 40
tags: [drawer, non-modal, panel]
highlightLines: []
status: stable
hidden: false
---

`withOverlay={false}` drops the scrim and the focus trap, so the drawer works as a side panel next to a page that stays usable. Opened while a `Dialog` is open, it renders inside that dialog's window, above it.
