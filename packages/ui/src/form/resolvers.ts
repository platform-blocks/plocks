import type { ReactNode } from 'react';
import type { FormErrors } from './types';

/** One validation issue reported by a Standard Schema. */
export interface StandardSchemaIssue {
  /** Human-readable error message. */
  readonly message: string;
  /** Where the issue is: property keys / indices, or `{ key }` segments. */
  readonly path?: ReadonlyArray<PropertyKey | { readonly key: PropertyKey }>;
}

/** What a Standard Schema's `validate` resolves to: the parsed value, or the issues. */
export type StandardSchemaResult<Output = unknown> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: ReadonlyArray<StandardSchemaIssue> };

/**
 * The part of the Standard Schema v1 interface (https://standardschema.dev)
 * the form needs. Zod, Valibot, ArkType and others implement it, so their
 * schemas are accepted as they are; the library depends on none of them.
 */
export interface StandardSchemaV1<Input = unknown, Output = Input> {
  readonly '~standard': {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (value: unknown) => StandardSchemaResult<Output> | Promise<StandardSchemaResult<Output>>;
    readonly types?: { readonly input: Input; readonly output: Output };
  };
}

/** True for any object or function carrying the Standard Schema `~standard` property. */
export function isStandardSchema(value: unknown): value is StandardSchemaV1 {
  if (value === null || (typeof value !== 'object' && typeof value !== 'function')) return false;
  const standard = (value as { '~standard'?: { validate?: unknown } })['~standard'];
  return typeof standard === 'object' && standard !== null && typeof standard.validate === 'function';
}

/** Turns a Standard Schema issue path into a dotted form path (`['users', 1, 'name']` -> `users.1.name`). */
export function issuePathToFormPath(path: StandardSchemaIssue['path']): string {
  if (!path) return '';
  return path
    .map((segment) => String(typeof segment === 'object' && segment !== null ? segment.key : segment))
    .join('.');
}

function issuesToErrors(result: StandardSchemaResult): FormErrors {
  const errors: Record<string, ReactNode> = {};
  for (const issue of result.issues ?? []) {
    const path = issuePathToFormPath(issue.path);
    // The first issue of a path wins, like the first failing rule of a field.
    if (!(path in errors)) errors[path] = issue.message;
  }
  return errors;
}

/**
 * Adapts a Standard Schema to `useForm`'s `validate` option: each issue becomes
 * the error of its dotted path (the first issue per path wins; an issue without
 * a path is stored under the empty path `''`). The result is a Promise only
 * when the schema validates asynchronously.
 */
export function schemaResolver<Values>(
  schema: StandardSchemaV1<Values, unknown> | StandardSchemaV1
): (values: Values) => FormErrors | Promise<FormErrors> {
  return (values) => {
    const result = schema['~standard'].validate(values);
    return result instanceof Promise || isThenable(result) ? Promise.resolve(result).then(issuesToErrors) : issuesToErrors(result);
  };
}

function isThenable(value: unknown): value is PromiseLike<StandardSchemaResult> {
  return typeof value === 'object' && value !== null && typeof (value as { then?: unknown }).then === 'function';
}
