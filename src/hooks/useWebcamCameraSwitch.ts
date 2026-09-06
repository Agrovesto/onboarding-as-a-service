import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  isFrontFacingCameraLabel,
  isLikelyMobileHandset,
  orderVideoDeviceIds,
  type WebcamFacingMode,
} from '@/utils/webcamFacing';

export type UseWebcamCameraSwitchOptions = {
  /** Preferred initial facing mode when deviceId switching is unavailable */
  defaultFacingMode: WebcamFacingMode;
  /** When true, enumerate devices and reset on close */
  isActive: boolean;
};

export type WebcamVideoConstraints =
  | { deviceId: { exact: string } }
  | { facingMode: WebcamFacingMode };

export type UseWebcamCameraSwitchResult = {
  facingMode: WebcamFacingMode;
  videoConstraints: WebcamVideoConstraints;
  webcamKey: string;
  mirrored: boolean;
  showCameraSwitch: boolean;
  switchCamera: () => void;
  onUserMedia: () => void;
  reset: () => void;
};

/**
 * Manages front/rear webcam switching via facingMode or deviceId enumeration.
 *
 * @param options - Default facing and active lifecycle flag
 * @returns Constraints, mirror flag, switch helpers
 */
export const useWebcamCameraSwitch = ({
  defaultFacingMode,
  isActive,
}: UseWebcamCameraSwitchOptions): UseWebcamCameraSwitchResult => {
  const [facingMode, setFacingMode] = useState<WebcamFacingMode>(defaultFacingMode);
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [videoDeviceIds, setVideoDeviceIds] = useState<string[]>([]);
  const [activeDeviceIndex, setActiveDeviceIndex] = useState<number>(0);
  const [useDeviceIdMode, setUseDeviceIdMode] = useState<boolean>(false);

  const reset = useCallback((): void => {
    setFacingMode(defaultFacingMode);
    setAvailableCameras([]);
    setVideoDeviceIds([]);
    setActiveDeviceIndex(0);
    setUseDeviceIdMode(false);
  }, [defaultFacingMode]);

  const refreshVideoDevices = useCallback(async (): Promise<void> => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((device) => device.kind === 'videoinput');
      setAvailableCameras(videoInputs);
      const orderedIds = orderVideoDeviceIds(videoInputs, defaultFacingMode);
      setVideoDeviceIds(orderedIds);
      if (orderedIds.length >= 2) {
        setUseDeviceIdMode(true);
        setActiveDeviceIndex((previous) => Math.min(previous, orderedIds.length - 1));
      } else {
        setUseDeviceIdMode(false);
        setActiveDeviceIndex(0);
      }
    } catch (error) {
      console.error('Error detecting cameras:', error);
    }
  }, [defaultFacingMode]);

  useEffect(() => {
    if (!isActive) {
      reset();
      return;
    }
    void refreshVideoDevices();
  }, [isActive, refreshVideoDevices, reset]);

  const showCameraSwitch = useMemo((): boolean => {
    if (videoDeviceIds.length > 1) return true;
    if (availableCameras.length > 1) return true;
    return isLikelyMobileHandset();
  }, [videoDeviceIds.length, availableCameras.length]);

  const videoConstraints = useMemo((): WebcamVideoConstraints => {
    if (useDeviceIdMode && videoDeviceIds.length >= 2 && videoDeviceIds[activeDeviceIndex]) {
      return { deviceId: { exact: videoDeviceIds[activeDeviceIndex] } };
    }
    return { facingMode };
  }, [useDeviceIdMode, videoDeviceIds, activeDeviceIndex, facingMode]);

  const webcamKey = useMemo((): string => {
    if (useDeviceIdMode && videoDeviceIds[activeDeviceIndex]) {
      return `device-${videoDeviceIds[activeDeviceIndex]}`;
    }
    return `facing-${facingMode}`;
  }, [useDeviceIdMode, videoDeviceIds, activeDeviceIndex, facingMode]);

  const mirrored = useMemo((): boolean => {
    if (useDeviceIdMode && videoDeviceIds[activeDeviceIndex]) {
      const label =
        availableCameras.find((device) => device.deviceId === videoDeviceIds[activeDeviceIndex])
          ?.label ?? '';
      return isFrontFacingCameraLabel(label);
    }
    return facingMode === 'user';
  }, [useDeviceIdMode, videoDeviceIds, activeDeviceIndex, availableCameras, facingMode]);

  const switchCamera = useCallback((): void => {
    if (useDeviceIdMode && videoDeviceIds.length >= 2) {
      setActiveDeviceIndex((index) => (index + 1) % videoDeviceIds.length);
      return;
    }
    setFacingMode((previous) => (previous === 'user' ? 'environment' : 'user'));
  }, [useDeviceIdMode, videoDeviceIds.length]);

  const onUserMedia = useCallback((): void => {
    void refreshVideoDevices();
  }, [refreshVideoDevices]);

  return {
    facingMode,
    videoConstraints,
    webcamKey,
    mirrored,
    showCameraSwitch,
    switchCamera,
    onUserMedia,
    reset,
  };
};
