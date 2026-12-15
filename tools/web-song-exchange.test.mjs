import assert from 'node:assert/strict';
import { test } from 'node:test';
import worker from '../web/song-reply-share/worker.ts';
import { exchangePage, trackDestination } from '../supabase/functions/ovrlee-post-link/web-exchange.ts';

const token = '9d8832c9-9775-4a75-85ec-52444508ad92';
const postId = '4ae8f095-8390-466c-9c66-ba284ef9b119';
const exchange = {
  postId,
  post: { note: 'What song sounds different after you’ve lived a little?', title: 'Cranes in the Sky', artist: 'Solange', url: 'https://open.spotify.com/track/48EjSdYh8wz2gBxxqzrsLe?si=ignore' },
  replies: [{ title: 'Know That You Are Loved', artist: 'Cleo Sol', note: 'Plays differently on the way home.' }],
};
const env = { OVRLEE_SHARE_API: 'https://staging.example.com/functions/v1/ovrlee-post-link' };
const request = (suffix, init) => new Request(`https://example.com/s/${suffix}`, init);

test('signed-out exchange has readable content, an exact provider link and a native reply handoff', async () => {
  const html = exchangePage(exchange);
  assert.match(html, /Cranes in the Sky/);
  assert.match(html, /Know That You Are Loved/);
  assert.match(html, /open.spotify.com\/track\/48EjSdYh8wz2gBxxqzrsLe"/);
  assert.match(html, /ovrlee:\/\/post\?postId=4ae8f095-8390-466c-9c66-ba284ef9b119&amp;songReply=1/);
  assert.doesNotMatch(html, /<audio|<iframe|<script|si=ignore/);
});

test('missing previews need no substitute recording; markup is rendered as text', () => {
  const html = exchangePage({ ...exchange, post: { note: 'R&B < live', title: 'No preview', artist: 'Artist' }, replies: [] });
  assert.match(html, /R&amp;B &lt; live/);
  assert.doesNotMatch(html, /Open in (Apple Music|Spotify)/);
  assert.equal(trackDestination({ url: 'https://example.com/song', appleId: '123' }), null);
  assert.equal(trackDestination({ url: 'https://music.apple.com/us/album/example/123?i=456' }), 'https://music.apple.com/us/album/123?i=456');
  assert.equal(trackDestination({ url: 'https://music.apple.com/us/album/example/123' }), null);
});

test('Worker handles valid, unknown, revoked and temporarily unavailable share links', async (t) => {
  const upstream = t.mock.method(globalThis, 'fetch', async input => {
    assert.equal(input.searchParams.get('share'), token);
    return Response.json(exchange);
  });
  const good = await worker.fetch(request(token), env);
  assert.equal(good.status, 200);
  assert.match(good.headers.get('cache-control'), /no-store/);
  assert.equal(good.headers.get('referrer-policy'), 'no-referrer');
  assert.match(await good.text(), /Cleo Sol/);
  assert.equal(await (await worker.fetch(request(token, { method: 'HEAD' }), env)).text(), '');
  assert.equal((await worker.fetch(request('bad'), env)).status, 404);
  assert.equal((await worker.fetch(request(token, { method: 'POST' }), env)).status, 405);
  assert.equal(upstream.mock.callCount(), 2);
  upstream.mock.mockImplementation(async () => new Response(null, {status:404}));
  const revoked = await worker.fetch(request(token), env);
  assert.equal(revoked.status, 404);
  assert.doesNotMatch(await revoked.text(), /Cleo Sol|Cranes in the Sky/);
  upstream.mock.mockImplementation(async () => { throw new Error('Network is down'); });
  assert.equal((await worker.fetch(request(token), env)).status, 503);
});
