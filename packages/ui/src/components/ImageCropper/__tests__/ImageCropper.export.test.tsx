import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { resetOptionalModuleCache } from '../../../utils/optionalModule';
import { toManipulatorActions } from '../exportImage';
import { ImageCropper } from '../ImageCropper';
import type { ImageCropperRef } from '../types';

const mockManipulateAsync = jest.fn(async () => ({ uri: 'file:///cache/cropped.jpg', width: 100, height: 100 }));

jest.mock('expo-image-manipulator', () => ({ manipulateAsync: (...args: unknown[]) => mockManipulateAsync(...(args as [])) }), {
  virtual: true,
});

describe('toManipulatorActions', () => {
  const crop = { x: 10, y: 20, width: 300, height: 200, rotation: 0, flipHorizontal: false, flipVertical: false };

  it('is just the crop for an unrotated, unflipped image', () => {
    expect(toManipulatorActions(crop)).toEqual([{ crop: { originX: 10, originY: 20, width: 300, height: 200 } }]);
  });

  it('flips, then rotates, then crops, then resizes', () => {
    expect(
      toManipulatorActions({ ...crop, rotation: 90, flipHorizontal: true, flipVertical: true }, { width: 150 })
    ).toEqual([
      { flip: 'horizontal' },
      { flip: 'vertical' },
      { rotate: 90 },
      { crop: { originX: 10, originY: 20, width: 300, height: 200 } },
      { resize: { width: 150 } },
    ]);
  });

  it('skips a resize to the size the crop already has', () => {
    expect(toManipulatorActions(crop, { width: 300 })).toHaveLength(1);
  });
});

describe('ImageCropper.toFile (expo-image-manipulator installed)', () => {
  beforeEach(() => {
    resetOptionalModuleCache();
    mockManipulateAsync.mockClear();
  });

  it('writes the crop through expo-image-manipulator and resolves its file', async () => {
    const ref = React.createRef<ImageCropperRef>();
    render(
      <ImageCropper ref={ref} testID="cropper" src="file:///photos/in.jpg" imageSize={{ width: 400, height: 200 }} defaultRotation={90} withControls />
    );
    act(() => {
      screen.getByTestId('cropper-stage').props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 100, height: 100 } } });
    });
    fireEvent.press(screen.getByLabelText('Flip horizontally'));

    let file: unknown;
    await act(async () => {
      file = await ref.current!.toFile({ type: 'image/jpeg', quality: 0.8, width: 100 });
    });
    expect(file).toEqual({ uri: 'file:///cache/cropped.jpg', width: 100, height: 100 });
    expect(mockManipulateAsync).toHaveBeenCalledWith(
      'file:///photos/in.jpg',
      [
        { flip: 'horizontal' },
        { rotate: 90 },
        { crop: { originX: 0, originY: 100, width: 200, height: 200 } },
        { resize: { width: 100 } },
      ],
      { format: 'jpeg', compress: 0.8 }
    );
  });

  it('still rejects the canvas exports', async () => {
    const ref = React.createRef<ImageCropperRef>();
    render(<ImageCropper ref={ref} src="file:///photos/in.jpg" imageSize={{ width: 400, height: 200 }} />);
    await expect(ref.current!.toDataURL()).rejects.toThrow(/only work on web/);
  });
});
