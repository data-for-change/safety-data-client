const LOCAL_HOSTS = ['localhost', '127.0.0.1'];

const hostnameOf = (url: string): string | null => {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
};

/**
 * credentials mode for /involved requests to the anyway API.
 * 'include' sends the login cookie, so the user's grants (e.g. polygon filtering) apply.
 * The API allows that only from our own sites, or from localhost when the API itself
 * runs locally (SERVER_ENV=dev). A page on localhost calling a remote API (e.g.
 * production) gets 'omit': anonymous requests still work there, credentialed ones
 * would be blocked by the browser.
 */
export const getAnywayCredentials = (
  pageHostname: string,
  apiUrl: string,
): RequestCredentials => {
  const isLocalPage = LOCAL_HOSTS.includes(pageHostname);
  const apiHostname = hostnameOf(apiUrl);
  const isLocalApi = apiHostname !== null && LOCAL_HOSTS.includes(apiHostname);
  return (isLocalPage && !isLocalApi) ? 'omit' : 'include';
};
