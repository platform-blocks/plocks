---
playground: true
title: PhoneInput
since: 0.1.0
description: A phone number input with masking, raw and formatted value handling, and international support.
category: input
tags: [phone, input, mask, formatting, international]
---

The `PhoneInput` component provides a flexible way to capture telephone numbers with built-in masking and formatting. Set `withExtension` to show a separate extension field. `onChange` includes `meta.extension`, while `meta.e164` continues to contain only the base number. Use `extension` and `onExtensionChange` for controlled extension digits.
