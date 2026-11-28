// Dual-context API access: prefer asUser (interactive path — verdicts
// inherit the user's permissions, spec v1), fall back to asApp when there
// is no usable user token. The platform rejects token-less asUser calls
// three ways, all observed live: an AUTH_TYPE error, a bare 401, and a
// NEEDS_AUTHENTICATION_ERR ("Authentication Required") — the last fires
// when a stored user consent exists on paper but the platform will not
// honour it for this installation context (seen 2026-11-28 in the
// production Jira context and the Confluence global-page context, where
// the consent banner loops). All three trigger the asApp fallback; the
// seeder/collectors are written to work asApp (remote links and
// user-attributed authorship degrade honestly, with warnings).
import api from '@forge/api';

async function attempt(kind, routeArg, options) {
  const call = (client) => (kind === 'jira' ? client.requestJira(routeArg, options) : client.requestConfluence(routeArg, options));
  try {
    const res = await call(api.asUser());
    if (res.status === 401) return call(api.asApp());
    return res;
  } catch (e) {
    if (/AUTH_TYPE|NEEDS_AUTHENTICATION|401/i.test(String(e?.message ?? e)) || e?.code === 'NEEDS_AUTHENTICATION_ERR' || /NEEDS_AUTHENTICATION/.test(String(e?.name ?? ''))) return call(api.asApp());
    throw e;
  }
}

export const requestJira = (routeArg, options) => attempt('jira', routeArg, options);
export const requestConfluence = (routeArg, options) => attempt('confluence', routeArg, options);
