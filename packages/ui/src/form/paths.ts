/**
 * Dotted-path helpers for form values (`user.address.city`, `users.1.name`).
 * Writes copy only the objects/arrays along the path (structural sharing), so
 * untouched branches keep their identity and subscribers to them do not re-render.
 */

type Primitive = string | number | boolean | bigint | symbol | null | undefined | Date | RegExp | ((...args: never[]) => unknown);

/** Depth counter for the recursive path types (keeps the type checker fast). */
type Prev = [never, 0, 1, 2, 3, 4];

/**
 * Every dotted path into `T`, to a depth of 5 levels. Array items are addressed
 * by index (`users.0.name`).
 */
export type Path<T, D extends number = 5> = [D] extends [never]
  ? never
  : T extends Primitive
    ? never
    : T extends readonly (infer U)[]
      ? `${number}` | (U extends Primitive ? never : `${number}.${Path<U, Prev[D]>}`)
      : {
          [K in keyof T & string]: NonNullable<T[K]> extends Primitive
            ? K
            : K | `${K}.${Path<NonNullable<T[K]>, Prev[D]>}`;
        }[keyof T & string];

/**
 * A path argument: autocompletes the known paths of `T` and still accepts any
 * string (paths deeper than the typed depth, or built at runtime).
 */
export type FormPath<T> = Path<T> | (string & {});

/** The type of the value at path `P` of `T` (`unknown` when the path is not statically known). */
export type PathValue<T, P extends string> = T extends Primitive
  ? unknown
  : P extends `${infer Head}.${infer Rest}`
    ? T extends readonly (infer U)[]
      ? Head extends `${number}`
        ? PathValue<U, Rest>
        : unknown
      : Head extends keyof T
        ? PathValue<NonNullable<T[Head]>, Rest>
        : unknown
    : T extends readonly (infer U)[]
      ? P extends `${number}`
        ? U
        : unknown
      : P extends keyof T
        ? T[P]
        : unknown;

const isIndex = (segment: string) => /^\d+$/.test(segment);

/** Splits `a.0.b` into `['a', '0', 'b']`; the empty path is the root (`[]`). */
export function splitPath(path: string): string[] {
  return path === '' ? [] : path.split('.');
}

/** Joins path segments (strings, numbers) into a dotted path, skipping empty ones. */
export function joinPath(...segments: (string | number)[]): string {
  return segments.filter((segment) => segment !== '').join('.');
}

/** Reads the value at `path`; `undefined` when any step is missing. The empty path returns `source`. */
export function getPath(source: unknown, path: string): unknown {
  let current = source;
  for (const segment of splitPath(path)) {
    if (current === null || current === undefined || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[segment];
  }
  return current;
}

/**
 * Returns a copy of `source` with `value` at `path`. Only the containers along
 * the path are copied; missing containers are created (an array when the next
 * segment is an index, an object otherwise). Returns `source` itself when the
 * value is already there.
 */
export function setPath<T>(source: T, path: string, value: unknown): T {
  const segments = splitPath(path);
  if (segments.length === 0) return value as T;
  return setSegments(source, segments, 0, value) as T;
}

function setSegments(source: unknown, segments: string[], depth: number, value: unknown): unknown {
  const segment = segments[depth];
  const container: unknown =
    source !== null && typeof source === 'object' ? source : isIndex(segment) ? [] : {};
  const current = (container as Record<string, unknown>)[segment];
  const next = depth === segments.length - 1 ? value : setSegments(current, segments, depth + 1, value);
  if (container === source && Object.is(current, next) && segment in (container as object)) return source;
  if (Array.isArray(container)) {
    const copy = container.slice();
    copy[Number(segment)] = next;
    return copy;
  }
  return { ...(container as Record<string, unknown>), [segment]: next };
}

/** True when one path is the other or contains it (`a` and `a.b`); the root path relates to every path. */
export function pathsRelate(a: string, b: string): boolean {
  if (a === b || a === '' || b === '') return true;
  return a.startsWith(`${b}.`) || b.startsWith(`${a}.`);
}

/** True when `path` is `parent` or lies under it. */
export function isPathUnder(path: string, parent: string): boolean {
  return parent === '' || path === parent || path.startsWith(`${parent}.`);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object') return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** Deep equality for form values: plain objects, arrays, dates and primitives (`Object.is`). */
export function isEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a instanceof Date && b instanceof Date) return a.getTime() === b.getTime();
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => isEqual(item, b[index]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => key in b && isEqual(a[key], b[key]));
  }
  return false;
}

/**
 * Re-keys a flat `path -> state` record (errors, touched, dirty) after the list
 * at `listPath` changed: `mapIndex` receives each item's old index and returns
 * its new one, or `null` to drop the item's entries. Returns the same record
 * when nothing moved.
 */
export function remapListKeys<T>(
  record: Record<string, T>,
  listPath: string,
  mapIndex: (index: number) => number | null
): Record<string, T> {
  const prefix = listPath === '' ? '' : `${listPath}.`;
  let changed = false;
  const next: Record<string, T> = {};
  // Unrelated keys first, so a moved key can never be overwritten by a stale one.
  const moved: [string, T][] = [];
  for (const key of Object.keys(record)) {
    if (!key.startsWith(prefix)) {
      next[key] = record[key];
      continue;
    }
    const rest = key.slice(prefix.length);
    const dot = rest.indexOf('.');
    const head = dot === -1 ? rest : rest.slice(0, dot);
    if (!isIndex(head)) {
      next[key] = record[key];
      continue;
    }
    const index = mapIndex(Number(head));
    if (index === null) {
      changed = true;
      continue;
    }
    if (index !== Number(head)) changed = true;
    moved.push([`${prefix}${index}${dot === -1 ? '' : rest.slice(dot)}`, record[key]]);
  }
  if (!changed) return record;
  for (const [key, value] of moved) next[key] = value;
  return next;
}

/** Removes `path` and every key under it from a flat record. Returns the same record when nothing matched. */
export function omitPath<T>(record: Record<string, T>, path: string): Record<string, T> {
  let changed = false;
  const next: Record<string, T> = {};
  for (const key of Object.keys(record)) {
    if (isPathUnder(key, path)) changed = true;
    else next[key] = record[key];
  }
  return changed ? next : record;
}
