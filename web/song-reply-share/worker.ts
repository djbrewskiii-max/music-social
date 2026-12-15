import { UUID, validExchange, webExchangeResponse } from '../../supabase/functions/ovrlee-post-link/web-exchange.ts';

type Env = { OVRLEE_SHARE_API: string };

// Route only /s/* on the OVRLEE domain. This Worker serves the HTML because
// Supabase's shared project domains serve function HTML as plain text.
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    }
    const path = new URL(request.url).pathname.split('/');
    const token = path.length === 3 && path[1] === 's' ? path[2] : '';
    if (!UUID.test(token)) return webExchangeResponse(request);
    try {
      const api = new URL(env.OVRLEE_SHARE_API);
      if (api.protocol !== 'https:' || api.username || api.password || api.search || api.hash) {
        return webExchangeResponse(request, undefined, 503);
      }
      api.searchParams.set('share', token);
      const result = await fetch(api, {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        redirect: 'error',
      });
      if (result.status === 404) return webExchangeResponse(request);
      if (!result.ok) return webExchangeResponse(request, undefined, 503);
      const value: unknown = await result.json();
      return validExchange(value) ? webExchangeResponse(request, value) : webExchangeResponse(request, undefined, 503);
    } catch {
      return webExchangeResponse(request, undefined, 503);
    }
  },
};
