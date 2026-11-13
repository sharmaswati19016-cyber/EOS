export type LikelyLogin = { site: string }

// Cookie names that usually mean "this browser is logged in"
// Strong login cookie names only. Tracking cookies like SIDCC, 1PSIDTS and
// ROLLOUT_TOKEN are deliberately NOT matched.
const SESSION_NAME =
  /^(__Secure-|__Host-)?(1P|3P)?(SID|HSID|SSID|APISID|SAPISID|LSID|PAPISID)$|^(sid|sessionid|session|sess|phpsessid|jsessionid|user_session|logged_in|connect\.sid)$|session[_.-]?token|auth[_.-]?token|access[_.-]?token/i

// Two-part endings like .co.in or .ac.in need three labels
const SECOND_LEVEL = new Set(['co', 'com', 'ac', 'org', 'gov', 'net', 'edu', 'nic'])

export function siteOf(domain: string): string {
  const parts = domain.replace(/^\./, '').split('.')
  if (parts.length <= 2) return parts.join('.')
  const last = parts[parts.length - 1]
  const second = parts[parts.length - 2]
  const keep = last.length === 2 && SECOND_LEVEL.has(second) ? 3 : 2
  return parts.slice(-keep).join('.')
}

export async function scanLogins(): Promise<LikelyLogin[]> {
  const cookies = await chrome.cookies.getAll({})
  const sites = new Set<string>()

  for (const c of cookies) {
    
    // Only the cookie NAME and DOMAIN are used. Values are never read or stored.
    const looksLikeSession = SESSION_NAME.test(c.name)
    const looksProtected = c.httpOnly || c.secure
    if (looksLikeSession && looksProtected) {
      sites.add(siteOf(c.domain))
    }
  }

  return [...sites].sort().map((site) => ({ site }))
}