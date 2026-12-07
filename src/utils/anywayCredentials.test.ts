import { describe, it, expect } from 'vitest';
import { getAnywayCredentials } from './anywayCredentials';

const PROD_API = 'https://www.dfc2.anyway.co.il';

describe('getAnywayCredentials', () => {
  it('sends the login cookie from our site to production', () => {
    expect(getAnywayCredentials('safety-data.dfc2.anyway.co.il', PROD_API)).toBe('include');
  });
  it('sends the login cookie from localhost to a local API', () => {
    expect(getAnywayCredentials('127.0.0.1', 'http://127.0.0.1:8080')).toBe('include');
    expect(getAnywayCredentials('localhost', 'http://localhost:8080')).toBe('include');
  });
  it('does not send credentials from localhost to production', () => {
    expect(getAnywayCredentials('localhost', PROD_API)).toBe('omit');
    expect(getAnywayCredentials('127.0.0.1', PROD_API)).toBe('omit');
  });
  it('omits from localhost when the API url is missing or invalid', () => {
    expect(getAnywayCredentials('localhost', '')).toBe('omit');
  });
});
