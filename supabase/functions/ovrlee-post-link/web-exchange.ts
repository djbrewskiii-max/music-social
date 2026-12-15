export const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[1-8][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]!));
export function validExchange(value: unknown): value is Exchange {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<Exchange>;
  return typeof data.postId === 'string' && UUID.test(data.postId)
    && !!data.post && typeof data.post === 'object'
    && Array.isArray(data.replies) && data.replies.length <= 12
    && data.replies.every(reply => !!reply && typeof reply === 'object');
}

const clean = (value: unknown, length = 200) => typeof value === 'string' ? value.trim().slice(0, length) : '';

type Song = { title?: unknown; artist?: unknown; note?: unknown; url?: unknown; appleId?: unknown; kind?: unknown };
export type Exchange = { postId: string; post: Song; replies: Song[] };

export function trackDestination(song: Song): string | null {
  const input = clean(song.url, 2048);
  if (input) {
    try {
      const url = new URL(input);
      if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
      if (url.hostname === 'open.spotify.com' && /^\/(?:intl-[a-z-]+\/)?track\/[A-Za-z0-9]{22}\/?$/.test(url.pathname)) {
        return `https://open.spotify.com/track/${url.pathname.split('/').filter(Boolean).at(-1)}`;
      }
      if (url.hostname === 'music.apple.com') {
        const match = url.pathname.match(/^\/([a-z]{2})\/(song|album)\/(?:[^/]+\/)?(\d+)\/?$/);
        if (!match) return null;
        const [, store, kind, id] = match;
        const selected = url.searchParams.get('i');
        if (kind === 'song') return `https://music.apple.com/${store}/song/${id}`;
        if (selected && /^\d{1,20}$/.test(selected)) return `https://music.apple.com/${store}/album/${id}?i=${selected}`;
      }
    } catch { /* No valid original destination. */ }
    return null;
  }
  const id = clean(song.appleId);
  return song.kind !== 'album' && /^\d{1,20}$/.test(id) ? `https://music.apple.com/us/song/${id}` : null;
}

const styles = `
:root{color-scheme:dark;--paper:#eeeae0;--ink:#161616;--highlight:#ddff39;--muted:#b9b9b1}
*{box-sizing:border-box} body{margin:0;background:var(--ink);color:var(--paper);font:1rem/1.5 system-ui,-apple-system,sans-serif}
main{max-width:620px;margin:auto;padding:20px clamp(16px,6vw,38px) 36px}
header{display:flex;align-items:baseline;justify-content:space-between;gap:10px;border-bottom:1px solid #4d4d48;padding-bottom:12px}
.brand,.label{text-transform:uppercase;font-weight:900;letter-spacing:.14em}.brand{color:var(--highlight);font-size:1.3rem}
.label{font-size:.72rem}.edition,footer,.muted{color:var(--muted)}
h1{font-size:clamp(2.1rem,8vw,4rem);line-height:1.02;letter-spacing:-.05em;margin:14px 0 24px;font-weight:900;overflow-wrap:anywhere}
.lead{margin:26px 0 0}.song{background:var(--paper);color:var(--ink);padding:16px;border-left:5px solid var(--highlight);margin:0 0 9px;overflow-wrap:anywhere}
.song h2{font-size:1.32rem;line-height:1.15;margin:5px 0 2px}.song p{margin:6px 0;white-space:pre-wrap}.song a{color:#161616}
.replies{list-style:none;margin:0;padding:0}.replies .song{border-left-color:#9b97aa}.reply-heading{margin:24px 0 8px}
.target{display:block;background:var(--highlight);color:#161616;padding:14px;margin-top:24px;text-align:center;font-weight:850;text-decoration:none}
a:focus-visible{outline:3px solid #83adff;outline-offset:3px} footer{font-size:.82rem;margin-top:12px}
`;

function songCard(song: Song, label: string, includeNote = false) {
  const title = clean(song.title);
  const artist = clean(song.artist);
  if (!title || !artist) return '';
  const url = trackDestination(song);
  const provider = url?.includes('spotify.com') ? 'Spotify' : 'Apple Music';
  const note = includeNote ? clean(song.note, 600) : '';
  return `<article class="song"><div class="label">${label}</div><h2>${escapeHtml(title)}</h2><p>${escapeHtml(artist)}</p>${note ? `<p>${escapeHtml(note)}</p>` : ''}${url ? `<a href="${escapeHtml(url)}" rel="noreferrer">Open in ${provider} ↗</a>` : ''}</article>`;
}

export function exchangePage(exchange?: Exchange, temporarilyUnavailable = false): string {
  const valid = exchange && UUID.test(exchange.postId) && exchange.post;
  const body = !valid
    ? (temporarilyUnavailable
      ? '<h1>Can’t load this conversation right now.</h1><p class="muted">Try refreshing in a moment.</p>'
      : '<h1>This link is no longer available.</h1><p class="muted">Ask the sender for a fresh link to the conversation.</p>')
    : `<p class="lead label">Shared conversation</p><h1>${escapeHtml(clean(exchange.post.note, 600) || 'A song worth sharing.')}</h1>${
      songCard(exchange.post, 'Original track')
    }${
      exchange.replies.length ? `<h2 class="label reply-heading">Song Replies</h2><ol class="replies">${exchange.replies.map(reply => {
        const entry = songCard(reply, 'Song reply', true);
        return entry ? `<li>${entry}</li>` : '';
      }).join('')}</ol>` : ''
    }<a class="target" href="ovrlee://post?postId=${encodeURIComponent(exchange.postId)}&amp;songReply=1">Reply with a song ↗</a><footer>Reply in the OVRLEE app. Open a track above to listen in your music app.</footer>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><meta property="og:title" content="A music conversation on OVRLEE"><title>OVRLEE · Shared conversation</title><style>${styles}</style></head><body><main><header><span class="brand">OVRLEE</span><span class="label edition">Song Replies</span></header>${body}</main></body></html>`;
}

export function webExchangeResponse(request: Request, exchange?: Exchange, status?: number): Response {
  return new Response(request.method === 'HEAD' ? null : exchangePage(exchange, status === 503), {
    status: status ?? (exchange ? 200 : 404),
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    },
  });
}
