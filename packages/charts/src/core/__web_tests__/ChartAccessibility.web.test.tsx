import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { ChartAccessibility } from '../ChartAccessibility';
import { SparklineChart } from '../../components/SparklineChart';

it('defers data preparation, supports keyboard endpoints and renders table semantics', () => {
  const getRows = jest.fn(() => Array.from({ length: 20 }, (_, index) => ({ label: `Day ${index + 1}`, values: { value: index } })));
  const onSelect = jest.fn();
  render(<ChartAccessibility title="Visits" getRows={getRows} onSelect={onSelect} />);
  expect(getRows).not.toHaveBeenCalled();
  const toggle = screen.getByRole('button', { name: 'View data' });
  fireEvent.click(toggle);
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  fireEvent.keyDown(screen.getByRole('button', { name: 'Next data point' }), { key: 'End' });
  expect(screen.getByText('Day 20: value 19')).toBeTruthy();
  expect(screen.getByRole('table', { name: 'Visits Data' })).toBeTruthy();
  expect(onSelect).toHaveBeenLastCalledWith({ label: 'Day 20', values: { value: 19 } }, 19);
  fireEvent.keyDown(screen.getByRole('button', { name: 'Previous data point' }), { key: 'Home' });
  expect(screen.getByText('Day 1: value 0')).toBeTruthy();
});
it('wires the shared explorer into charts and allows an app-supplied alternative', () => {
  const { rerender } = render(<SparklineChart data={[2, 4, 8]} />);
  fireEvent.click(screen.getByRole('button', { name: 'View data' }));
  expect(screen.getByText('1: value 2')).toBeTruthy();
  rerender(<SparklineChart data={[2, 4, 8]} accessibility={false} />);
  expect(screen.queryByRole('button', { name: /data/i })).toBeNull();
});
