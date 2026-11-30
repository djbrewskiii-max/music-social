import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  COLLECTION_IDEAS, MOTION_STYLES, buildMotionScenes,
} from '../src/collection-creative.ts';

assert.equal(COLLECTION_IDEAS.length, 5, 'All five expression concepts should remain available');
assert.equal(new Set(COLLECTION_IDEAS.map(idea => idea.key)).size, 5);
assert.ok(COLLECTION_IDEAS.every(idea => idea.example && idea.template));
assert.deepEqual(MOTION_STYLES.map(style => style.key), ['film', 'editorial', 'archive', 'cinema']);
assert.ok(MOTION_STYLES.every(style => style.durationMs >= 3500));

const items = [
  { id: '1', song: 'First', artist: 'Artist 1', artworkUrl: 'art1.jpg', note: 'the moment' },
  { id: '2', song: 'Second', artist: 'Artist 2', artworkUrl: 'art2.jpg' },
  { id: '3', song: 'Third', artist: 'Artist 3', artworkUrl: 'art3.jpg' },
];
const scenes = buildMotionScenes(items, ['my-photo.jpg', 'my-photo-2.jpg']);
assert.equal(scenes.length, 3);
assert.deepEqual(scenes.map(scene => scene.image), ['my-photo.jpg', 'my-photo-2.jpg', 'art3.jpg']);
assert.deepEqual(scenes.map(scene => scene.photoIndex), [0, 1, null],
  'Photo-specific crop info must not be applied to fallback album art');
assert.deepEqual(scenes.map(scene => scene.song), ['First', 'Second', 'Third']);
assert.equal(scenes[0].note, 'the moment');
assert.deepEqual(buildMotionScenes([], ['photo.jpg']), [], 'No Collection without music');
const extraPhoto = buildMotionScenes(items.slice(0, 1), ['a.jpg', 'b.jpg']);
assert.deepEqual(extraPhoto.map(scene => scene.image), ['a.jpg', 'b.jpg']);
assert.deepEqual(extraPhoto.map(scene => scene.song), ['First', 'First']);
assert.equal(buildMotionScenes(Array.from({length: 15}, (_, i) => ({song: ''+i, artist: 'x'})), []).length, 10);

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const studio = read('src/app/studio.tsx');
const post = read('src/app/post.tsx');
const meta = read('src/collection.ts');
const motion = read('src/components/CollectionMotion.tsx');
const feed = read('src/components/CollectionPreview.tsx');
assert.match(studio, /COLLECTION_IDEAS\.map/);
assert.doesNotMatch(studio, /CollectionMotion|WATCH|motionOpen/,
  'The unfinished animation viewer must not be accessible from Studio');
assert.doesNotMatch(post, /CollectionMotion|WATCH IN MOTION|motionOpen|params\.motion/,
  'Neither the post detail nor legacy motion deep links may open the viewer');
assert.doesNotMatch(feed, /Watch this Collection in motion|motion: '1'/,
  'Collection cards in the feed/profile should show music rather than the silent viewer');
assert.match(feed, /<SongPreviewButton/,
  'Keep the existing per-song listening option');
assert.match(post, /Reply with a song/,
  'The Song Replies interaction must remain available');
assert.match(studio, /saveDraft\(draftId, \{ template, theme, titleFont, motionStyle/);
assert.match(studio, /setCaption\(''\); \/\/ never post somebody else's question/,
  "Remixing a question should not publish the question as the creator\'s own caption");
assert.doesNotMatch(studio, /setPhotos\(\(prev\) => prev\.slice\(0, t\.key ===/,
  'Switching a layout should preserve photos in drafts for a later Moodboard');
assert.match(studio, /setSheet\('photos'\)/,
  'Photos toolbar must open the multi-photo manager');
assert.match(studio, /const movePhoto = /,
  'Members can rearrange photo order without reuploading');
assert.match(studio, /const removePhoto = /,
  'Members can remove or reorder photos from existing drafts');
assert.match(studio, /const maxPhotos = template === 'moodboard' \? 5 : template === 'tracklist' \? 0 : 1/,
  'Do not invite members to add photos that cannot appear in their static layout');
assert.match(studio, /10 - items\.length - usedPhotoCount/,
  'Only publishable photos should count toward the media limit');
assert.match(meta, /motionStyle: input\.motionStyle \|\| 'film'/);
assert.match(meta, /const usable = input\.template === 'moodboard' \? 5/,
  'Only visible static-layout photos may be published');
assert.match(meta, /inspirationText: input\.inspirationText\?/,
  'Drafts retain their original question without copying it to public captions');
assert.match(post, /MAKE YOURS/);
assert.match(post, /Create your own Collection inspired by this post/,
  'Member-generated Collections may inspire each other');
assert.match(post, /promptSourcePostId/);
// The animation implementation is retained for possible future licensed use,
 // but deliberately has no route, button, or callback in the beta.
assert.match(motion, /Visual preview/);
assert.match(motion, /PhotoFrame uri=\{scene\.image\}/,
  'Motion must honor the same photo crop settings as static Collections');
assert.match(motion, /useWindowDimensions/,
  'Motion viewer should respond to the actual screen size');
assert.doesNotMatch(motion, /Audio\.Sound|playAsync\(|setAudioSource\(/,
  'Do not silently auto-mix commercial recordings without rights approval');
console.log('Creative Collections stay available; unfinished montage hidden from beta');
