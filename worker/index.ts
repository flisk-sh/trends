// The Worker of this portal. The kit does sign-in and the checks; "api" is what this portal adds for signed-in people.
import { createWorker, type PortalEnv } from '../kit/server/portal.ts';
import { fromBrowser } from '../kit/server/trace.js';

const portal = createWorker({ slug: 'trends' });

export default {
  ...portal,
  // A script of a page that failed (flisk-sh/gel ADR 0098).
  fetch: async (request: Request, env: PortalEnv, ctx?: Parameters<typeof portal.fetch>[2]) => await fromBrowser(request, env, ctx) ?? portal.fetch(request, env, ctx),
};
