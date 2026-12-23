import React from 'react';
import { View } from 'react-native';
import { Checkbox, RangeSlider } from '@plocks/ui';

import {
  chooseMenuItem,
  chooseOption,
  drag,
  dragSlider,
  expectA11yState,
  fillAutoComplete,
  fireIntersection,
  fireLayout,
  getA11yState,
  isChecked,
  isDisabled,
  isExpanded,
  isSelected,
  openMenu,
  openSelect,
  queryMenu,
  renderWithPlocks,
  screen,
  selectMenuItem,
  selectOption,
  setElementRect,
} from '@plocks/test-utils/web';
import { ActionsMenu, CityAutoComplete, SportSelect, VolumeSlider } from '../__fixtures__/components';

describe('Select (web)', () => {
  it('opens, chooses, and reports the value', async () => {
    const onChange = jest.fn();
    renderWithPlocks(<SportSelect onChange={onChange} />);

    const combobox = await openSelect('Sport');
    expect(isExpanded(combobox)).toBe(true);
    expect(screen.getByRole('listbox', { name: 'Sport' })).toBeTruthy();
    expectA11yState(screen.getByRole('option', { name: 'Basketball' }), { disabled: true, selected: false });

    await chooseOption('Tennis');
    expect(onChange).toHaveBeenCalledWith('tennis');
    expect(isExpanded(combobox)).toBe(false);
    expect(combobox.textContent).toContain('Tennis');
  });

  it('selectOption does both, by element or by label', async () => {
    const onChange = jest.fn();
    renderWithPlocks(<SportSelect onChange={onChange} />);
    await selectOption(screen.getByRole('combobox', { name: 'Sport' }), /^Soc/);
    expect(onChange).toHaveBeenCalledWith('soccer');

    await openSelect('Sport');
    expect(isSelected(screen.getByRole('option', { name: 'Soccer' }))).toBe(true);
  });

  it('names what it could not find', async () => {
    renderWithPlocks(<SportSelect />);
    await expect(openSelect('Colour')).rejects.toThrow('Unable to find a select named Colour');
    await openSelect('Sport');
    await expect(chooseOption('Golf')).rejects.toThrow('Unable to find an option named Golf');
  });
});

describe('AutoComplete (web)', () => {
  it('types, then chooses a suggestion', async () => {
    const onSelect = jest.fn();
    renderWithPlocks(<CityAutoComplete onSelect={onSelect} />);
    await fillAutoComplete('City', 'Pr');
    expect(screen.getAllByRole('option')).toHaveLength(1);
    await chooseOption('Prague');
    expect(onSelect).toHaveBeenCalledWith('prague');
  });

  it('does both in one call', async () => {
    const onSelect = jest.fn();
    renderWithPlocks(<CityAutoComplete onSelect={onSelect} />);
    await fillAutoComplete(screen.getByRole('combobox', { name: 'City' }), 'Os', 'Oslo');
    expect(onSelect).toHaveBeenCalledWith('oslo');
  });
});

describe('Menu (web)', () => {
  it('opens and runs an item', async () => {
    const onRename = jest.fn();
    renderWithPlocks(<ActionsMenu onRename={onRename} />);
    const trigger = await openMenu('Actions');
    expect(isExpanded(trigger)).toBe(true);
    expect(isDisabled(screen.getByRole('menuitem', { name: 'Archive' }))).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Rename' }));

    await chooseMenuItem('Rename');
    expect(onRename).toHaveBeenCalledTimes(1);
    expect(queryMenu()).toBeNull();
  });

  it('selectMenuItem does both', async () => {
    const onRename = jest.fn();
    renderWithPlocks(<ActionsMenu onRename={onRename} />);
    await selectMenuItem(screen.getByRole('button', { name: 'Actions' }), 'Rename');
    expect(onRename).toHaveBeenCalledTimes(1);
  });
});

describe('Slider (web)', () => {
  it('drags the thumb to a value', async () => {
    const onChange = jest.fn();
    const onChangeEnd = jest.fn();
    renderWithPlocks(<VolumeSlider onChange={onChange} onChangeEnd={onChangeEnd} />);
    await dragSlider(screen.getByRole('slider'), 60);
    expect(onChange).toHaveBeenLastCalledWith(60);
    expect(onChangeEnd).toHaveBeenCalledWith(60);
    expect(screen.getByRole('slider').getAttribute('aria-valuenow')).toBe('60');

    await dragSlider(screen.getByRole('slider'), 0);
    expect(onChange).toHaveBeenLastCalledWith(0);
    await dragSlider(screen.getByRole('slider'), 100);
    expect(onChange).toHaveBeenLastCalledWith(100);
  });

  it('uses the box the track was given', async () => {
    const onChange = jest.fn();
    renderWithPlocks(<VolumeSlider onChange={onChange} />);
    const thumb = screen.getByRole('slider');
    setElementRect(thumb.parentElement!, { x: 40, y: 200, width: 500, height: 24 });
    await dragSlider(thumb, 75);
    expect(onChange).toHaveBeenLastCalledWith(75);
  });

  it('mirrors under RTL and honours inverted', async () => {
    const onChange = jest.fn();
    renderWithPlocks(<VolumeSlider onChange={onChange} inverted />, { direction: 'rtl' });
    await dragSlider(screen.getByRole('slider'), 30, { inverted: true });
    expect(onChange).toHaveBeenLastCalledWith(30);
  });

  it('drags one thumb of a RangeSlider', async () => {
    const onChange = jest.fn();
    renderWithPlocks(<RangeSlider defaultValue={[20, 80]} min={0} max={100} onChange={onChange} />);
    const [low] = screen.getAllByRole('slider');
    await dragSlider(low, 40);
    expect(onChange).toHaveBeenLastCalledWith([40, 80]);
  });

  it('drag() moves across an element by points', async () => {
    const onChange = jest.fn();
    renderWithPlocks(<VolumeSlider onChange={onChange} />);
    // 320 wide, 20px thumb: x = 10 is the minimum, x = 310 the maximum.
    await drag(screen.getByRole('slider').parentElement!, { x: 10, y: 20 }, { x: 310, y: 20 }, { steps: 2 });
    expect(onChange.mock.calls.map(([value]) => value)).toEqual([0, 50, 100]);
  });
});

describe('layout and accessibility state (web)', () => {
  it('elements have the default box, and one of their own when given', () => {
    renderWithPlocks(<View testID="box" />);
    const box = screen.getByTestId('box');
    expect(box.getBoundingClientRect()).toMatchObject({ left: 0, top: 0, width: 320, height: 40, right: 320, bottom: 40 });
    setElementRect(box, { x: 10, y: 20, width: 200 });
    expect(box.getBoundingClientRect()).toMatchObject({ left: 10, top: 20, width: 200, height: 40 });
    expect(box.offsetWidth).toBe(200);
    expect(box.clientHeight).toBe(40);
  });

  it('fireLayout reports a box to onLayout', async () => {
    const onLayout = jest.fn();
    renderWithPlocks(<View testID="box" onLayout={onLayout} />);
    onLayout.mockClear();
    await fireLayout(screen.getByTestId('box'), { width: 200, height: 80 });
    expect(onLayout).toHaveBeenCalledTimes(1);
    expect(onLayout.mock.calls[0][0].nativeEvent.layout).toMatchObject({ x: 0, y: 0, width: 200, height: 80 });
  });

  it('fireIntersection reaches IntersectionObserver callbacks', () => {
    const seen = jest.fn();
    renderWithPlocks(<View testID="sentinel" />);
    const sentinel = screen.getByTestId('sentinel');
    const observer = new IntersectionObserver((entries) => seen(entries[0].isIntersecting, entries[0].target));
    observer.observe(sentinel);
    fireIntersection(sentinel, true);
    expect(seen).toHaveBeenLastCalledWith(true, sentinel);
    observer.unobserve(sentinel);
    fireIntersection(sentinel, false);
    expect(seen).toHaveBeenCalledTimes(1);
  });

  it('reads checked, disabled and busy', () => {
    renderWithPlocks(
      <>
        <Checkbox label="Terms" defaultChecked />
        <Checkbox label="News" disabled />
      </>
    );
    const terms = screen.getByRole('checkbox', { name: 'Terms' });
    expect(isChecked(terms)).toBe(true);
    expect(getA11yState(terms)).toEqual({ disabled: false, selected: undefined, expanded: undefined, checked: true, busy: false });
    const news = screen.getByRole('checkbox', { name: 'News' });
    expectA11yState(news, { checked: false, disabled: true });
    expect(() => expectA11yState(news, { checked: true, disabled: false })).toThrow(/checked: expected true, received false/);
  });
});
