import { screen } from '@testing-library/react-native';
import type { ReactTestInstance } from 'react-test-renderer';

/** Matches text exactly (string) or by pattern (RegExp). */
export type TextMatch = string | RegExp;

export function matchesText(value: string | undefined, match: TextMatch | undefined): boolean {
  if (match === undefined) return true;
  if (value === undefined) return false;
  return typeof match === 'string' ? value.trim() === match : match.test(value);
}

export const isHost = (node: ReactTestInstance): boolean => typeof node.type === 'string';

/** Every host element on screen that passes `predicate`, in document order. */
export function findHosts(predicate: (node: ReactTestInstance) => boolean): ReactTestInstance[] {
  return screen.UNSAFE_root.findAll((node) => isHost(node) && predicate(node), { deep: true });
}

export function roleOf(node: ReactTestInstance): string | undefined {
  return node.props.role ?? node.props.accessibilityRole;
}

/** The text an element renders, with nested `Text` joined in order. */
export function textOf(node: ReactTestInstance | string): string {
  if (typeof node === 'string') return node;
  return node.children.map((child) => textOf(child)).join('');
}

/** The nearest host ancestor. */
export function hostParent(node: ReactTestInstance): ReactTestInstance | null {
  let current = node.parent;
  while (current && !isHost(current)) current = current.parent;
  return current;
}

/** The nearest host descendants of a node (its children in the native view tree). */
export function hostChildren(node: ReactTestInstance): ReactTestInstance[] {
  const found: ReactTestInstance[] = [];
  for (const child of node.children) {
    if (typeof child === 'string') continue;
    if (isHost(child)) found.push(child);
    else found.push(...hostChildren(child));
  }
  return found;
}

/** The accessible name of an element: its label, the element that labels it, or its text. */
export function nameOf(node: ReactTestInstance): string {
  const label = node.props.accessibilityLabel ?? node.props['aria-label'];
  if (typeof label === 'string' && label) return label;
  const labelledBy = node.props['aria-labelledby'] ?? node.props.accessibilityLabelledBy;
  if (typeof labelledBy === 'string' && labelledBy) {
    const [labelNode] = findHosts((candidate) => candidate.props.nativeID === labelledBy || candidate.props.id === labelledBy);
    if (labelNode) return textOf(labelNode);
  }
  return textOf(node);
}

export const describeElement = (node: ReactTestInstance): string => {
  const role = roleOf(node);
  const name = nameOf(node);
  return `<${String(node.type)}${role ? ` role="${role}"` : ''}${name ? ` name="${name}"` : ''}>`;
};
