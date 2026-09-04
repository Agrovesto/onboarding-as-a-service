import { describe, expect, it } from 'vitest';

import {
  isFrontFacingCameraLabel,
  orderVideoDeviceIds,
} from './webcamFacing';

const device = (deviceId: string, label: string): MediaDeviceInfo =>
  ({
    deviceId,
    groupId: '',
    kind: 'videoinput',
    label,
    toJSON: () => ({}),
  }) as MediaDeviceInfo;

describe('orderVideoDeviceIds', () => {
  it('puts front cameras first when preferred is user', () => {
    const ids = orderVideoDeviceIds(
      [device('back', 'Back Camera'), device('front', 'Front Camera')],
      'user',
    );
    expect(ids[0]).toBe('front');
    expect(ids[1]).toBe('back');
  });

  it('puts rear cameras first when preferred is environment', () => {
    const ids = orderVideoDeviceIds(
      [device('front', 'Front Camera'), device('rear', 'Rear Camera')],
      'environment',
    );
    expect(ids[0]).toBe('rear');
    expect(ids[1]).toBe('front');
  });

  it('deduplicates device ids', () => {
    const ids = orderVideoDeviceIds(
      [device('a', 'Front Camera'), device('a', 'Front Camera')],
      'user',
    );
    expect(ids).toEqual(['a']);
  });

  it('recognizes environment labels as rear when preferring environment', () => {
    const ids = orderVideoDeviceIds(
      [device('f', 'user'), device('e', 'environment')],
      'environment',
    );
    expect(ids[0]).toBe('e');
  });
});

describe('isFrontFacingCameraLabel', () => {
  it('detects common front labels', () => {
    expect(isFrontFacingCameraLabel('Front Camera')).toBe(true);
    expect(isFrontFacingCameraLabel('selfie cam')).toBe(true);
  });

  it('rejects rear labels', () => {
    expect(isFrontFacingCameraLabel('Back Camera')).toBe(false);
    expect(isFrontFacingCameraLabel('environment')).toBe(false);
  });
});
