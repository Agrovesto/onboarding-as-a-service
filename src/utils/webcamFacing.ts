export type WebcamFacingMode = 'user' | 'environment';

/**
 * Heuristic for whether the client is likely a phone/tablet with a rear camera.
 *
 * @returns True when the user agent looks like a mobile handset
 */
export const isLikelyMobileHandset = (): boolean => {
  if (typeof navigator === 'undefined') {
    return false;
  }
  return /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

/**
 * Scores a camera label for front vs rear preference.
 *
 * @param label - MediaDeviceInfo label
 * @param preferred - Which facing to sort toward the front of the list
 * @returns Higher score = earlier in the preferred order
 */
const facingScore = (label: string, preferred: WebcamFacingMode): number => {
  const normalized = label.toLowerCase();
  const isFront = /front|user|selfie|face|inward|前置|前/i.test(normalized);
  const isRear = /back|rear|environment|outward|world|后置|后/i.test(normalized);
  if (preferred === 'user') {
    if (isFront) return 2;
    if (isRear) return 0;
    return 1;
  }
  if (isRear) return 2;
  if (isFront) return 0;
  return 1;
};

/**
 * Deduplicates video inputs and orders device IDs with the preferred facing first.
 *
 * @param videoInputs - Enumerated videoinput devices
 * @param preferred - Preferred starting camera facing
 * @returns Ordered deviceId list
 */
export const orderVideoDeviceIds = (
  videoInputs: MediaDeviceInfo[],
  preferred: WebcamFacingMode,
): string[] => {
  const withIds = videoInputs.filter((device) => Boolean(device.deviceId));
  const seen = new Set<string>();
  const ordered: MediaDeviceInfo[] = [];
  for (const device of withIds) {
    if (seen.has(device.deviceId)) continue;
    seen.add(device.deviceId);
    ordered.push(device);
  }
  ordered.sort(
    (left, right) => facingScore(right.label, preferred) - facingScore(left.label, preferred),
  );
  return ordered.map((device) => device.deviceId);
};

/**
 * Whether a camera label looks like a front/selfie camera (for mirroring).
 *
 * @param label - Device label
 * @returns True when the label indicates a front-facing camera
 */
export const isFrontFacingCameraLabel = (label: string): boolean =>
  /front|user|selfie|face|inward|前置|前/i.test(label.toLowerCase());
