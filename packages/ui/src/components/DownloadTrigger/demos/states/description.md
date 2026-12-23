---
title: Error state
category: features
order: 30
tags: [error, onError, states]
highlightLines: []
status: stable
hidden: false
---

A failed export never throws from `download`: it lands in `error` and `onError`, and is cleared by the next attempt.
