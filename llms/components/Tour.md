# Tour

Tour walks users through an interface step by step, dimming the screen around a highlighted `Tour.Target` and showing a card next to it.

Targets are matched to steps by id, per tour: a `Tour.Target` rendered inside `<Tour>…</Tour>`, or given a `tour` prop (a `useTour` controller or a tour `id`), belongs to that tour alone, and any other target is shared. A tour uses its own target when it has one under the id and a shared one otherwise; it never uses another tour's, so two tours can reuse the same ids.

`onClose(reason, step, index)` runs for every close with what caused it: `finish`, `skip`, `close-button`, `escape-key`, `backdrop-press`, `back-button` or `programmatic`. `onFinish` runs only when the last step is completed and `onSkip` only for the Skip button or `skip()`.

The cut-out follows its target as it moves: layout changes everywhere, plus scrolling and resizing on web. Native scroll containers report nothing by themselves, so when a target can scroll while the tour is open, call `tour.remeasure()` (or `Tour.remeasure()`) from the container's `onScroll`. Steps with `allowTargetInteraction` are followed frame by frame on native without it.

Built-in labels are translated through the i18n keys `plocks.back`, `plocks.next`, `plocks.finish`, `plocks.skip`, `plocks.close` and `plocks.step_of`; the `labels` prop overrides them.

## Metadata

- Import: `import { Tour } from '@plocks/ui';`
- Since: 0.5.0
- Tags: tour, onboarding, walkthrough, spotlight, coachmark, guide
- Docs: https://plocks.dev/components/Tour
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Tour

## Props

- `controller`: TourController — Controller from `useTour`. When set, `id` and the state props and callbacks below are ignored: pass them to `useTour`.
- `id`: string = a generated id — Identifies the tour to its targets: `<Tour.Target tour="…">` belongs to the tour with that id. @default a generated id
- `children`: React.ReactNode — Content that belongs to this tour. Every `Tour.Target` inside is this tour's own, so its ids cannot collide with another tour's. Optional: targets outside (with no `tour` prop) are shared by all tours.
- `steps`: TourStep[] — Steps of the tour (when no `controller` is passed).
- `opened`: boolean — Whether the tour is opened (controlled).
- `defaultOpened`: boolean = false — Whether the tour starts opened (uncontrolled). @default false
- `onOpenChange`: (opened: boolean) => void — Called when the tour opens or closes.
- `step`: number — Index of the active step (controlled).
- `defaultStep`: number = 0 — Index of the initial step (uncontrolled). @default 0
- `onStepChange`: (index: number, step: TourStep) => void — Called when the active step changes.
- `onFinish`: () => void — Called when the tour is completed from its last step.
- `onSkip`: (step: TourStep | undefined, index: number) => void — Called when the user skips the tour with the Skip button; not for Escape, the close button or the scrim (see `onClose`).
- `onClose`: (reason: TourCloseReason, step: TourStep | undefined, index: number) => void — Called whenever the tour closes itself, with what closed it and the step it was on. Runs before `onFinish` / `onSkip`.
- `renderCard`: (context: TourCardContext) => React.ReactNode — Replace the step card. The returned element is placed and focus-trapped like the default card.
- `labels`: Partial<TourLabels> — Button and counter text. Defaults are translated through `useI18n` (`plocks.back`, `plocks.next`, `plocks.finish`, `plocks.skip`, `plocks.close`, `plocks.step_of`).
- `withProgress`: boolean = false — Show a progress bar in the card. @default false
- `withCounter`: boolean = true — Show the "2 of 5" step counter. @default true
- `withSkip`: boolean = true — Show the Skip button. @default true
- `withCloseButton`: boolean = true — Show the close button. @default true
- `scrimOpacity`: number — Opacity of the scrim, 0–1. Defaults to the theme scrim token's own alpha.
- `scrimColor`: string = theme.backgrounds.scrim — Scrim color. @default theme.backgrounds.scrim
- `closeOnScrimPress`: boolean = false — Close the tour when the scrim is pressed (reason `backdrop-press`). @default false
- `closeOnEscape`: boolean = true — Close the tour on Escape (web, reason `escape-key`) / hardware back (Android, reason `back-button`). @default true
- `withKeyboardNavigation`: boolean = true — Left / Right arrow keys move between steps (web). @default true
- `spotlightPadding`: number = 6 — Default space between a target and the edge of the cut-out, px. @default 6
- `spotlightRadius`: number = 8 — Default corner radius of the cut-out, px. @default 8
- `offset`: number = 12 — Gap between the cut-out and the card, px. @default 12
- `cardWidth`: number = 320 — Width of the card, px; capped to the viewport. @default 320
- `targetTimeout`: number = 600 — How long to wait for a step's target to mount before centering the card, ms. @default 600
- `onTargetMissing`: (step: TourStep, index: number) => void — Called when a step's target was not found within `targetTimeout`.
- `transitionDuration`: number = 250 — Duration of the cut-out's travel from one step's target to the next, ms. 0 under reduced motion. Following a target that moves (scrolling, layout) is never animated. @default 250
- `withinPortal`: boolean = true — Render at the app root through the OverlayProvider. @default true
- `zIndex`: number = theme modal layer — Stacking order. @default theme modal layer

Also accepts the shared props — base (`testID`): https://plocks.dev/llms/guides/shared-props.md

## Sub-components

`import { TourTarget } from '@plocks/ui';`

### TourTarget

- `id` (required): string — Id steps refer to in `target`.
- `tour`: TourController | string | null — The tour this target belongs to: a controller from `useTour`, or a tour's `id`. Only that tour resolves it. Defaults to the enclosing `<Tour>` when the target is rendered inside one; otherwise the target is shared, and any tour without a target of its own under this id may use it. Pass `null` to share a target that sits inside a `<Tour>`.
- `children`: React.ReactNode — The element to highlight.
- `scrollRef`: TourScrollRef — Scroll container holding the target, so the tour can scroll it into view on native.
- `disabled`: boolean = false — Skip registration, e.g. while the element is hidden. @default false
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Tour.Target

- `id` (required): string — Id steps refer to in `target`.
- `tour`: TourController | string | null — The tour this target belongs to: a controller from `useTour`, or a tour's `id`. Only that tour resolves it. Defaults to the enclosing `<Tour>` when the target is rendered inside one; otherwise the target is shared, and any tour without a target of its own under this id may use it. Pass `null` to share a target that sits inside a `<Tour>`.
- `children`: React.ReactNode — The element to highlight.
- `scrollRef`: TourScrollRef — Scroll container holding the target, so the tour can scroll it into view on native.
- `disabled`: boolean = false — Skip registration, e.g. while the element is hidden. @default false
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Related hooks

- `useTour(options: UseTourOptions): TourController` — Headless state for a guided tour: which step is active and whether the tour is showing.

## Types

```ts
export interface TourController {
  /** Id of the tour; pass it (or the controller) to `Tour.Target`'s `tour` prop. */
  id: string;
  /** Whether the tour is showing. */
  opened: boolean;
  /** The active step, or `undefined` when there are no steps. */
  step: TourStep | undefined;
  /** Zero-based index of the active step. */
  index: number;
  /** Number of steps. */
  total: number;
  /** All steps of the tour. */
  steps: TourStep[];
  /** Open the tour, at `index` when given, else at the current step. */
  start: (index?: number) => void;
  /** Go to the next step; finishes the tour on the last step. */
  next: () => void;
  /** Go to the previous step. No-op on the first step. */
  back: () => void;
  /** Jump to a step by index or id. Unknown ids and out-of-range indexes are ignored. */
  goTo: (step: number | string) => void;
  /** Close the tour as completed and call `onFinish`. */
  finish: () => void;
  /** Close the tour as skipped and call `onSkip`. */
  skip: () => void;
  /**
   * Close the tour and call `onClose` with `reason`; `'finish'` and `'skip'`
   * also call `onFinish` / `onSkip`. @default 'programmatic'
   */
  close: (reason?: TourCloseReason) => void;
  /**
   * Re-read the active target's position on the next frame. The tour follows
   * layout changes (and, on web, scrolling) by itself; call this from a native
   * scroll container's `onScroll` when the target can scroll while the tour is
   * open, or after moving the target with a transform.
   */
  remeasure: () => void;
  /** Whether the active step is the first. */
  isFirst: boolean;
  /** Whether the active step is the last. */
  isLast: boolean;
}

export interface TourStep {
  /** Unique id of the step. */
  id: string;
  /** Heading of the step card; also labels the dialog. */
  title?: React.ReactNode;
  /** Body of the step card. A function receives the step context. */
  content: React.ReactNode | ((context: TourStepContext) => React.ReactNode);
  /**
   * What to highlight: the `id` of a mounted `Tour.Target`. The tour looks
   * among its own targets first (those inside `<Tour>…</Tour>` or with a
   * matching `tour` prop), then among targets that name no tour; a target that
   * belongs to another tour is never used. On web it may also be a CSS selector
   * or a function returning an element. Without a target the card is centered
   * like a modal.
   */
  target?: string | (() => Element | null);
  /** Side of the target the card prefers; flips and shifts to stay on screen. @default 'bottom' */
  placement?: PlacementType;
  /** Space between the target and the edge of the cut-out, px. */
  spotlightPadding?: number;
  /** Corner radius of the cut-out, px. */
  spotlightRadius?: number;
  /** Let presses inside the cut-out reach the target. @default false */
  allowTargetInteraction?: boolean;
  /** Called when the step becomes the active step. */
  onEnter?: (step: TourStep, index: number) => void;
  /** Called when the step stops being the active step. */
  onLeave?: (step: TourStep, index: number) => void;
  /** Scroll the target into view before highlighting it. @default true */
  scrollIntoView?: boolean;
  /** Scroll container holding the target (native); overrides the `scrollRef` of its `Tour.Target`. */
  scrollRef?: TourScrollRef;
}

export type TourCloseReason =
  | 'finish'
  | 'skip'
  | 'close-button'
  | 'escape-key'
  | 'backdrop-press'
  | 'back-button'
  | 'programmatic';

export interface TourCardContext extends TourStepContext {
  /** The step title. */
  title: React.ReactNode;
  /** The step content, already resolved when it was a function. */
  content: React.ReactNode;
  /** Resolved labels. */
  labels: TourLabels;
  /** Put this id on the element that titles the step so the dialog is labelled by it. */
  titleId: string;
  /** Whether the step's target could not be found and the card is centered instead. */
  targetMissing: boolean;
}

export interface TourLabels {
  /** @default 'Back' (`plocks.back`) */
  back: string;
  /** @default 'Next' (`plocks.next`) */
  next: string;
  /** @default 'Finish' (`plocks.finish`) */
  finish: string;
  /** @default 'Skip' (`plocks.skip`) */
  skip: string;
  /** Accessible name of the close button. @default 'Close' (`plocks.close`) */
  close: string;
  /** Step counter text. @default (current, total) => `${current} of ${total}` (`plocks.step_of`) */
  counter: (current: number, total: number) => string;
}

export type TourScrollRef = React.RefObject<unknown>;

export interface TourStepContext {
  /** The step being shown. */
  step: TourStep;
  /** Zero-based index of the step. */
  index: number;
  /** Number of steps in the tour. */
  total: number;
  /** Whether this is the first step. */
  isFirst: boolean;
  /** Whether this is the last step. */
  isLast: boolean;
  /** Go to the next step; finishes the tour on the last step. */
  next: () => void;
  /** Go to the previous step. */
  back: () => void;
  /** Jump to a step by index or id. */
  goTo: (step: number | string) => void;
  /** Close the tour as completed. */
  finish: () => void;
  /** Close the tour as skipped. */
  skip: () => void;
  /** Close the tour for another reason; neither `onFinish` nor `onSkip` is called. @default 'programmatic' */
  close: (reason?: TourCloseReason) => void;
}
```

## Examples

### Basics

Wrap each element in `Tour.Target` and refer to its `id` from a step. A step without a target is centered.

```tsx
import { useState } from 'react';
import { Button, Row, Tour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps: TourStep[] = [
  { id: 'welcome', title: 'Welcome', content: 'A quick look at the essentials.' },
  { id: 'create', target: 'tour-basic-create', title: 'Create', content: 'Start a new project here.' },
  { id: 'share', target: 'tour-basic-share', title: 'Share', content: 'Invite your team when you are ready.', placement: 'top' },
];

export function Demo() {
  const [opened, setOpened] = useState(false);
  return (
    <Row gap="md">
      <Button onPress={() => setOpened(true)}>Start tour</Button>
      <Tour.Target id="tour-basic-create">
        <Button variant="outline">Create</Button>
      </Tour.Target>
      <Tour.Target id="tour-basic-share">
        <Button variant="outline">Share</Button>
      </Tour.Target>
      <Tour steps={steps} opened={opened} onOpenChange={setOpened} withProgress />
    </Row>
  );
}
```

### Controlled with useTour

`useTour` returns a controller you can drive from anywhere; pass it to `Tour` with `controller`.

```tsx
import { Button, Row, Text, Tour, useTour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps: TourStep[] = [
  { id: 'inbox', target: 'tour-controlled-inbox', title: 'Inbox', content: 'New messages land here.' },
  { id: 'archive', target: 'tour-controlled-archive', title: 'Archive', content: 'Done with a thread? Archive it.' },
  { id: 'settings', target: 'tour-controlled-settings', title: 'Settings', content: 'Tune notifications any time.' },
];

export function Demo() {
  const tour = useTour({ steps });
  return (
    <Row gap="md" align="center">
      {steps.map((step, index) => (
        <Tour.Target key={step.id} id={`tour-controlled-${step.id}`}>
          <Button variant="outline" onPress={() => tour.start(index)}>{step.id}</Button>
        </Tour.Target>
      ))}
      <Text c="dimmed">{tour.opened ? `${tour.index + 1} / ${tour.total}` : 'Closed'}</Text>
      <Tour controller={tour} />
    </Row>
  );
}
```

### Custom Card

`renderCard` replaces the step card; the tour still positions it and traps focus inside it.

```tsx
import { useState } from 'react';
import { Button, Column, Row, Text, Tour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps: TourStep[] = [
  { id: 'search', target: 'tour-card-search', title: 'Search', content: 'Find anything in seconds.' },
  { id: 'filter', target: 'tour-card-filter', title: 'Filter', content: 'Narrow results by status.' },
];

export function Demo() {
  const [opened, setOpened] = useState(false);
  return (
    <Row gap="md">
      <Button onPress={() => setOpened(true)}>Start tour</Button>
      <Tour.Target id="tour-card-search"><Button variant="outline">Search</Button></Tour.Target>
      <Tour.Target id="tour-card-filter"><Button variant="outline">Filter</Button></Tour.Target>
      <Tour
        steps={steps}
        opened={opened}
        onOpenChange={setOpened}
        cardWidth={260}
        renderCard={({ title, content, titleId, isLast, next, labels, index, total }) => (
          <Column gap="xs" p="md" bg="primary">
            <Text id={titleId} fw="700" c="white">{title}</Text>
            <Text c="white">{content}</Text>
            <Button variant="default" size="sm" onPress={next}>
              {isLast ? labels.finish : `${labels.next} (${labels.counter(index + 1, total)})`}
            </Button>
          </Column>
        )}
      />
    </Row>
  );
}
```

### Target Interaction

With `allowTargetInteraction`, presses inside the cut-out reach the highlighted element, so a step can wait for the user to act.

```tsx
import { useState } from 'react';
import { Button, Row, Switch, Tour, useTour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps: TourStep[] = [
  { id: 'enable', target: 'tour-interaction-switch', title: 'Turn it on', content: 'Flip the switch to continue.', allowTargetInteraction: true },
  { id: 'done', target: 'tour-interaction-save', title: 'Save', content: 'Then save your changes.' },
];

export function Demo() {
  const [enabled, setEnabled] = useState(false);
  const tour = useTour({ steps });
  const toggle = (value: boolean) => {
    setEnabled(value);
    if (value && tour.opened) tour.goTo('done');
  };
  return (
    <Row gap="md" align="center">
      <Button onPress={() => tour.start(0)}>Start tour</Button>
      <Tour.Target id="tour-interaction-switch">
        <Switch checked={enabled} onChange={toggle} label="Notifications" />
      </Tour.Target>
      <Tour.Target id="tour-interaction-save">
        <Button variant="outline">Save</Button>
      </Tour.Target>
      <Tour controller={tour} />
    </Row>
  );
}
```

### Two tours, same target ids

Targets inside `<Tour>…</Tour>` belong to that tour, and the `tour` prop binds a target rendered elsewhere, so both tours can call their target `save`.

```tsx
import { Button, Column, Row, Tour, useTour } from '@plocks/ui';
import type { TourStep } from '@plocks/ui';

const steps = (content: string): TourStep[] => [{ id: 'save', target: 'save', title: 'Save', content }];

export function Demo() {
  const editor = useTour({ steps: steps('Saves the draft.') });
  const settings = useTour({ steps: steps('Saves your preferences.') });
  return (
    <Column gap="md">
      <Tour controller={editor}>
        <Row gap="md">
          <Button onPress={() => editor.start(0)}>Editor tour</Button>
          <Tour.Target id="save"><Button variant="outline">Save draft</Button></Tour.Target>
        </Row>
      </Tour>
      <Row gap="md">
        <Button onPress={() => settings.start(0)}>Settings tour</Button>
        <Tour.Target id="save" tour={settings}><Button variant="outline">Save settings</Button></Tour.Target>
      </Row>
      <Tour controller={settings} />
    </Column>
  );
}
```
