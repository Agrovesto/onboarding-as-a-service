import axios from 'axios';
import { describe, expect, it } from 'vitest';

import { getApiErrorMessage } from './getApiErrorMessage';

describe('getApiErrorMessage', () => {
  it('prefers the backend message field when present', () => {
    const error = new axios.AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { headers: {} } as never,
        data: { message: 'Unable to create package.' },
      },
    );

    expect(getApiErrorMessage(error, 'Fallback')).toBe('Unable to create package.');
  });

  it('flattens ASP.NET ValidationProblemDetails errors', () => {
    const error = new axios.AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { headers: {} } as never,
        data: {
          type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1',
          title: 'One or more validation errors occurred.',
          status: 400,
          errors: {
            InputTarget: ['Package Target is required'],
          },
          traceId: '00-abc-def-00',
        },
      },
    );

    expect(getApiErrorMessage(error, 'Fallback')).toBe('Package Target is required');
  });

  it('joins multiple validation messages', () => {
    const error = new axios.AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { headers: {} } as never,
        data: {
          title: 'One or more validation errors occurred.',
          errors: {
            Name: ['Name is required'],
            InputTarget: ['Package Target is required'],
          },
        },
      },
    );

    expect(getApiErrorMessage(error, 'Fallback')).toBe(
      'Name is required Package Target is required',
    );
  });

  it('falls back to title when errors are empty', () => {
    const error = new axios.AxiosError(
      'Request failed with status code 400',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 400,
        statusText: 'Bad Request',
        headers: {},
        config: { headers: {} } as never,
        data: {
          title: 'One or more validation errors occurred.',
          errors: {},
        },
      },
    );

    expect(getApiErrorMessage(error, 'Fallback')).toBe(
      'One or more validation errors occurred.',
    );
  });
});
