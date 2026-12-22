import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Splitter } from '..';
it('disables the chosen divider for keyboard and double click and keeps its neighbor available', () => {
 const change = jest.fn();
 render(<PlocksProvider><Splitter handles={[{ disabled: true, label: 'Fixed' }, { label: 'Adjustable' }]} resetOnDoubleClick onSizeChange={change}>
   <Splitter.Pane collapsible /><Splitter.Pane /><Splitter.Pane />
 </Splitter></PlocksProvider>);
 const fixed = screen.getByRole('separator', { name: 'Fixed' });
 expect(fixed.getAttribute('tabindex')).toBe('-1');
 expect(fixed.getAttribute('aria-disabled')).toBe('true');
 fireEvent.keyDown(fixed, { key: 'Enter' }); fireEvent.click(fixed, { detail: 2 });
 expect(change).not.toHaveBeenCalled();
 expect(screen.getByRole('separator', { name: 'Adjustable' }).getAttribute('tabindex')).toBe('0');
});
