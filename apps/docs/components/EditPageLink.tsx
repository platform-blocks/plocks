import React from 'react';
import { Flex, Icon, Link, useTheme } from '@plocks/ui';
import { githubEditUrl } from '../utils/sourceLinks';

export interface EditPageLinkProps {
  /** Path of the page's source file from the repo root, e.g. `changelog/0.5.0.md`. */
  path: string;
  /** Visible text. @default 'Edit this page' */
  label?: string;
}

/**
 * "Edit this page" — opens the file a page is written in, in GitHub's editor.
 *
 * `Link` with `target="_blank"` sets `rel="noopener noreferrer"` and appends
 * "(opens in a new tab)" to the accessible name, so the label here only has to
 * say where the link goes.
 */
export function EditPageLink({ path, label = 'Edit this page' }: EditPageLinkProps) {
  const theme = useTheme();
  return (
    <Flex direction="row" align="center" gap="xs" mt="xl">
      <Icon name="edit" size="sm" color={theme.text.secondary} />
      <Link
        href={githubEditUrl(path)}
        target="_blank"
        variant="hover-underline"
        size="sm"
        c={theme.text.secondary}
        accessibilityLabel={`${label} on GitHub`}
      >
        {label}
      </Link>
    </Flex>
  );
}

export default EditPageLink;
