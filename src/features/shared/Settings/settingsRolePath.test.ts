import { describe, expect, it } from 'vitest';

import {
  getSettingsRolePathSegment,
  isCredentialChangePromptRole,
} from './settingsRolePath';

import { UserType } from '@/utils/functions/Enums';

describe('settingsRolePath', () => {
  it('maps farmer, agent, and membership roles to path segments', () => {
    expect(getSettingsRolePathSegment(UserType.AGENT)).toBe('agent');
    expect(getSettingsRolePathSegment(UserType.FARMER)).toBe('farmer');
    expect(getSettingsRolePathSegment(UserType.MEMBERSHIP)).toBe('membership');
  });

  it('returns null for unsupported roles', () => {
    expect(getSettingsRolePathSegment(UserType.ORGANIZATION)).toBeNull();
    expect(getSettingsRolePathSegment(null)).toBeNull();
  });

  it('enables the credential prompt only for settings-supported roles', () => {
    expect(isCredentialChangePromptRole(UserType.AGENT)).toBe(true);
    expect(isCredentialChangePromptRole(UserType.ORGANIZATION)).toBe(false);
  });
});
