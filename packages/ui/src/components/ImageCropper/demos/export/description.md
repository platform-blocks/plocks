---
title: Reading and exporting the crop
category: basics
order: 50
tags: [image, crop, export, ref]
highlightLines: []
status: stable
hidden: false
---

`onCropChange` and the ref's `getCrop()` report the crop in source-image pixels. `toFile()` writes it (a data URL on web, `expo-image-manipulator` on iOS and Android); `toDataURL()` and `toBlob()` are web only.
