import type { TextAreaProps } from '../TextArea/types';

export interface MentionOption {
  id: string;
  display: string;
}
export interface MentionRange extends MentionOption {
  trigger: string;
  /** UTF-16 offsets into text, including the trigger and excluding trailing whitespace. */
  start: number;
  end: number;
}
export interface MentionsValue {
  text: string;
  mentions: MentionRange[];
}
export interface MentionsProps extends Omit<TextAreaProps, 'value' | 'defaultValue' | 'onChangeText'> {
  value?: MentionsValue;
  defaultValue?: MentionsValue;
  onChange?: (value: MentionsValue) => void;
  /** Suggestions indexed by trigger, e.g. { '@': people, '#': channels }. */
  suggestions: Readonly<Record<string, readonly MentionOption[]>>;
  suggestionsPosition?: 'above' | 'below';
  limit?: number;
}
