import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo } from 'react-native';
import { ChartAccessibility } from '../../src/core/ChartAccessibility';
import { chartDataRows } from '../../src/core/accessibilityData';

it('exposes original series values, categorical data, matrices, and graph links', () => {
  const rows = chartDataRows({ series: [{ name: 'Revenue', data: [{ x: 1, y: 12 }, { x: 2, y: 42 }] }] });
  expect(rows).toHaveLength(2);
  expect(rows[1].values).toEqual({ x: 2, y: 42 });
  expect(rows[1].label).toContain('Revenue');
  expect(chartDataRows({ data: [{ label: 'A', value: 3, color: '#fff' }] })[0]).toEqual({ label: '1: A', values: { value: 3 } });
  expect(chartDataRows({ data: [[1, 2], [3, 4]] })).toHaveLength(4);
  expect(chartDataRows({ nodes: [{ id: 'A', value: 3 }], links: [{ source: 'A', target: 'B', value: 2 }] })).toHaveLength(2);
});
it('handles recursive hierarchies without cycles', () => {
  const root: any = { name: 'Root', value: 10, children: [{ name: 'Child', value: 5 }] };
  root.parent = root;
  expect(chartDataRows({ data: root }).map(row => row.values.value)).toEqual([10, 5]);
});
it('provides bounded navigation, localized labels, announcements and selection callbacks', () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  const onSelect = jest.fn();
  render(<ChartAccessibility title="Revenue" rows={[{ label: 'January', values: { total: 5 } }, { label: 'February', values: { total: 8 } }]} labels={{ show: 'Données' }} onSelect={onSelect} />);
  fireEvent.press(screen.getByText('Données'));
  fireEvent.press(screen.getByLabelText('Next data point'));
  expect(screen.getByText('February: total 8')).toBeTruthy();
  expect(onSelect).toHaveBeenCalledWith({ label: 'February', values: { total: 8 } }, 1);
  expect(announce).toHaveBeenCalledWith('February: total 8');
  fireEvent.press(screen.getByLabelText('Next data point'));
  expect(onSelect).toHaveBeenCalledTimes(1);
  announce.mockRestore();
});
