import React from 'react';
import { CopyButton, type CopyButtonProps } from '@plocks/ui';

export interface CopyPromptButtonProps extends Omit<CopyButtonProps, 'value' | 'iconOnly'> {
  /** The prompt copied to the clipboard — plain text an AI coding agent can follow as written. */
  prompt: string;
}

/**
 * "Copy prompt": the site's CopyButton with the wording for handing a task to
 * an AI coding agent. It keeps CopyButton's own feedback — the check mark, the
 * toast on web and the screen-reader announcement elsewhere — so copying a
 * prompt confirms itself the same way copying a code block does.
 */
export function CopyPromptButton({
  prompt,
  label = 'Copy prompt',
  copiedLabel = 'Prompt copied',
  toastTitle = 'Prompt copied',
  toastMessage = 'Paste it into your AI coding agent.',
  iconName = 'sparkles',
  size = 'sm',
  ...rest
}: CopyPromptButtonProps) {
  return (
    <CopyButton
      {...rest}
      value={prompt}
      iconOnly={false}
      label={label}
      copiedLabel={copiedLabel}
      toastTitle={toastTitle}
      toastMessage={toastMessage}
      iconName={iconName}
      size={size}
    />
  );
}

export default CopyPromptButton;
