import { describe, it, expect, vi } from 'vitest';
import { getAnywayCredentials } from './anywayCredentials';

const PROD_API = 'https://www.dfc2.anyway.co.il';

describe('getAnywayCredentials', () => {
  it('sends the login cookie from our sites', () => {
    expect(getAnywayCredentials('https://safety-data.dfc2.anyway.co.il/map', PROD_API)).toBe('include');
    expect(getAnywayCredentials('https://www.safety-data.anyway.co.il/', PROD_API)).toBe('include');
    expect(getAnywayCredentials('https://anyway.co.il/', PROD_API)).toBe('include');
  });

  it('sends the login cookie from a local page to a local API', () => {
    expect(getAnywayCredentials('http://127.0.0.1:3000/', 'http://127.0.0.1:8080')).toBe('include');
    expect(getAnywayCredentials('http://localhost:3000/', 'http://localhost:8080')).toBe('include');
    expect(getAnywayCredentials('http://[::1]:3000/', 'http://[::1]:8080')).toBe('include');
    // a relative API url is the page itself
    expect(getAnywayCredentials('http://127.0.0.1:3000/', '/api')).toBe('include');
  });

  it('does not send credentials from anywhere else to production', () => {
    expect(getAnywayCredentials('http://localhost:3000/', PROD_API)).toBe('omit');
    expect(getAnywayCredentials('http://127.0.0.1:3000/', PROD_API)).toBe('omit');
    expect(getAnywayCredentials('http://192.168.1.5:3000/', PROD_API)).toBe('omit');
    expect(getAnywayCredentials('https://abc.ngrok.io/', PROD_API)).toBe('omit');
    // look-alike domains are not ours
    expect(getAnywayCredentials('https://evil-anyway.co.il/', PROD_API)).toBe('omit');
    expect(getAnywayCredentials('https://anyway.co.il.evil.com/', PROD_API)).toBe('omit');
  });

  it('omits for an invalid page url', () => {
    expect(getAnywayCredentials('not a url', PROD_API)).toBe('omit');
  });
});

describe('AccidentService /involved requests', () => {
  it('pass the credentials mode and return [] when the request is blocked', async () => {
    const { default: AccidentService } = await import('../services/AccidentService');
    const fetchMock = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'));
    vi.stubGlobal('fetch', fetchMock);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(await AccidentService.fetchInvolvedList('?sy=2023', null)).toEqual([]);
      expect(await AccidentService.fetchGroupBy('?sy=2023', null)).toEqual([]);
      const { API_ANYWAY_URL } = await import('./globalEnvs');
      const expected = getAnywayCredentials(window.location.href, API_ANYWAY_URL);
      expect(fetchMock.mock.calls[0][1].credentials).toBe(expected);
      expect(fetchMock.mock.calls[1][1].credentials).toBe(expected);
    } finally {
      vi.unstubAllGlobals();
      errorSpy.mockRestore();
    }
  });
});
