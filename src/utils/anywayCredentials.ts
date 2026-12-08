const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];
const OWN_DOMAIN = 'anyway.co.il';

const isLocal = (hostname: string) => LOCAL_HOSTS.includes(hostname);
const isOwnSite = (hostname: string) => hostname === OWN_DOMAIN || hostname.endsWith(`.${OWN_DOMAIN}`);

/**
 * credentials mode for /involved requests to the anyway API.
 * 'include' sends the login cookie, so the user's grants (e.g. polygon filtering) apply.
 * The API allows that only from our own sites, or from localhost when the API itself runs
 * locally (SERVER_ENV=dev). Everywhere else (e.g. localhost or a LAN IP against production)
 * use 'omit': anonymous requests still work there, credentialed ones would be blocked.
 * @param pageUrl the page's URL (window.location.href)
 * @param apiUrl the API base URL; a relative URL is resolved against the page
 */
export const getAnywayCredentials = (pageUrl: string, apiUrl: string): RequestCredentials => {
  let page: URL;
  let api: URL;
  try {
    page = new URL(pageUrl);
    api = new URL(apiUrl, page);
  } catch {
    return 'omit';
  }
  if (isOwnSite(page.hostname)) return 'include';
  if (isLocal(page.hostname) && isLocal(api.hostname)) return 'include';
  return 'omit';
};
