---
playground: true
title: Calendar
since: 0.1.0
category: dates
description: A versatile calendar component for selecting dates, months, and years with customizable styles and behaviors.
slug: /components/Calendar
props:
  withNativeLevelSelect: "Replace the header's level button with selects — month + year on the month level, year on the year level (the decade level keeps its title). Changing a select moves the view and calls onDateChange, like the arrows. Web renders native <select> elements; native platforms have no select element and keep the level button"
  consistentWeeks: "Always render six week rows so the grid keeps its height from month to month (default true); false renders only the weeks the month touches (four to six rows)"
  yearsSelectRange: "Inclusive [from, to] years offered by the year select, cut to minDate / maxDate (default: the displayed year ±50)"
---

Calendar displays a month grid for choosing dates.
