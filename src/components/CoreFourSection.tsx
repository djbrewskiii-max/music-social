import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Linking, Modal, Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { supabase } from '../supabase';

type Album = { apple_music_id: string; album_title: string; artist_name: string; artwork_url: string | null; position: number };
type Story = { album_key: string; prompt: string | null; answer: string };
const GREEN = '#345847';
const PROMPTS = [
  'What does this album mean to you?',
  'What memory does this album bring back?',
  'When did this album find you?',
  'Why will you always defend this album?',
];
const normalize = (value: string) => (value || '')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/&/g, 'and')
  .replace(/\([^)]*(deluxe|expanded|remaster|anniversary|edition|explicit|clean)[^)]*\)/g, '')
  .replace(/\s*[-–—:]\s*(deluxe|expanded|remaster(?:ed)?|anniversary|edition|explicit|clean).*$/g, '')
  .replace(/[^a-z0-9]+/g, ' ').trim();
const albumKey = (album: Album) => `${normalize(album.album_title)}::${normalize(album.artist_name)}`;

export default function CoreFourSection({ userId, owner = false }: { userId?: string | null; owner?: boolean }) {
  const { width, fontScale } = useWindowDimensions();
  const compact = width >= 360 && fontScale <= 1.25;
  const [albums, setAlbums] = useState<Album[]>([]);
  const [stories, setStories] = useState<Record<string, Story>>({});
  const [resolvedId, setResolvedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sharedAlbums, setSharedAlbums] = useState<Album[]>([]);
  const [sharedLoading, setSharedLoading] = useState(false);
  const [selected, setSelected] = useState<Album | null>(null);
  const [editing, setEditing] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [answer, setAnswer] = useState('');
  const [saving, setSaving] = useState(false);
  const [musicProvider, setMusicProvider] = useState<'spotify' | 'apple'>('apple');
  useEffect(() => {
    let active = true;
    void import('../music-provider').then(({ getMusicProvider }) => getMusicProvider()).then(provider => {
      if (active) setMusicProvider(provider === 'spotify' ? 'spotify' : 'apple');
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  useFocusEffect(useCallback(() => {
    let alive = true;
    setLoading(true);
    (async () => {
      let id = userId;
      if (owner && !id) { const { data } = await supabase.auth.getUser(); id = data.user?.id; }
      if (!id) { if (alive) { setLoading(false); setResolvedId(null); } return; }
      const [albumsResult, storiesResult] = await Promise.all([
        supabase.from('core_four_albums').select('apple_music_id,album_title,artist_name,artwork_url,position').eq('user_id', id).order('position', { ascending: true }),
        supabase.from('core_four_album_stories').select('album_key,prompt,answer').eq('user_id', id),
      ]);
      if (!alive) return;
      setResolvedId(id);
      setAlbums((albumsResult.data || []) as Album[]);
      setError(albumsResult.error?.message || '');
      if (storiesResult.error) console.warn('Core Four stories:', storiesResult.error.message);
      const next: Record<string, Story> = {};
      ((storiesResult.data || []) as Story[]).forEach(story => { next[story.album_key] = story; });
      setStories(next);
      setLoading(false);
    })().catch(e => { if (alive) { setError(String(e?.message || e)); setLoading(false); } });
    return () => { alive = false; };
  }, [userId, owner]));

  useFocusEffect(useCallback(() => {
    let alive = true;
    if (owner || !userId) { setSharedAlbums([]); return () => { alive = false; }; }
    setSharedLoading(true);
    (async () => {
      try {
        const { data: auth } = await supabase.auth.getUser();
        const viewerId = auth.user?.id;
        if (!viewerId || viewerId === userId) { if (alive) setSharedAlbums([]); return; }
        const [theirs, mine] = await Promise.all([
          supabase.from('core_four_albums').select('apple_music_id,album_title,artist_name,artwork_url,position').eq('user_id', userId),
          supabase.from('core_four_albums').select('apple_music_id,album_title,artist_name,artwork_url,position').eq('user_id', viewerId),
        ]);
        if (theirs.error || mine.error) throw theirs.error || mine.error;
        const myAlbums = (mine.data || []) as Album[];
        const ids = new Set(myAlbums.map(a => String(a.apple_music_id)));
        const keys = new Set(myAlbums.map(albumKey));
        const shared = ((theirs.data || []) as Album[]).filter(a => ids.has(String(a.apple_music_id)) || keys.has(albumKey(a)));
        if (alive) setSharedAlbums(shared);
      } catch (e) { console.warn('Core Four shared albums:', e); if (alive) setSharedAlbums([]); }
      finally { if (alive) setSharedLoading(false); }
    })();
    return () => { alive = false; };
  }, [userId, owner]));

  const openAlbum = (album: Album) => {
    const existing = stories[albumKey(album)];
    setSelected(album);
    setPrompt(existing?.prompt || '');
    setAnswer(existing?.answer || '');
    setEditing(false);
  };
  const saveStory = async () => {
    if (!selected || !resolvedId || !owner || saving) return;
    const trimmed = answer.trim();
    if (!trimmed) { Alert.alert('Add your story', 'Write a short note, or choose Remove story to leave this album without one.'); return; }
    setSaving(true);
    const key = albumKey(selected);
    try {
      const { error: saveError } = await supabase.from('core_four_album_stories').upsert({
        user_id: resolvedId, album_key: key, prompt: prompt || null, answer: trimmed, updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id,album_key' });
      if (saveError) throw saveError;
      setStories(prev => ({ ...prev, [key]: { album_key: key, prompt: prompt || null, answer: trimmed } }));
      setEditing(false);
    } catch (e: any) { Alert.alert('Could not save story', e?.message || 'Please try again.'); }
    finally { setSaving(false); }
  };
  const removeStory = async () => {
    if (!selected || !resolvedId || !owner || saving) return;
    const key = albumKey(selected);
    setSaving(true);
    try {
      const { error: deleteError } = await supabase.from('core_four_album_stories').delete().eq('user_id', resolvedId).eq('album_key', key);
      if (deleteError) throw deleteError;
      setStories(prev => { const next = { ...prev }; delete next[key]; return next; });
      setAnswer(''); setEditing(false);
    } catch (e: any) { Alert.alert('Could not remove story', e?.message || 'Please try again.'); }
    finally { setSaving(false); }
  };
  const openInMusic = async (album: Album | null = selected) => {
    if (!album) return;
    // Search the viewer's own music service rather than assuming Apple Music.
    // A catalog ID from one service cannot be used as a Spotify album ID.
    const terms = encodeURIComponent(`${album.album_title} ${album.artist_name}`);
    const url = musicProvider === 'spotify'
      ? `https://open.spotify.com/search/${terms}`
      : album.apple_music_id
        ? `https://music.apple.com/us/album/${encodeURIComponent(album.apple_music_id)}`
        : `https://music.apple.com/us/search?term=${terms}`;
    try { await Linking.openURL(url); }
    catch { Alert.alert('Unable to open album', 'Please try opening the album in your music service.'); }
  };

  const handleAlbumTap = (album: Album) => openAlbum(album);

  const shareCoreFour = async () => {
    if (!albums.length) return;
    const lines = [...albums].sort((a, b) => a.position - b.position)
      .map((album, index) => `${index + 1}. ${album.album_title} — ${album.artist_name}`);
    try {
      await Share.share({ message: ['My Core Four on OVRLEE', ...lines, 'Four albums that define my taste.'].join('\n\n') });
    } catch {
      Alert.alert('Unable to share', 'Please try again.');
    }
  };
  if (!owner && !loading && albums.length === 0) return null;
  const existingStory = selected ? stories[albumKey(selected)] : undefined;
  return <View style={s.section}>
    <View style={s.heading}><View style={{ flex: 1 }}><Text style={s.eyebrow}>The albums that define {owner ? 'you' : 'them'}</Text><Text style={s.title}>Core Four</Text></View>
      {owner && <Pressable style={s.edit} onPress={() => router.push('/core-four' as any)}><Text style={s.editText}>{albums.length ? 'Edit' : 'Add four'} →</Text></Pressable>}
    </View>
    {owner && !loading && !error && albums.length > 0 && <Pressable accessibilityRole="button" accessibilityLabel="Share your Core Four" style={s.share} onPress={() => void shareCoreFour()}><Text style={s.shareText}>Share my Core Four ↗</Text></Pressable>}
    {loading ? <ActivityIndicator color={GREEN} style={{ marginVertical: 30 }} /> : error ? <Text style={s.empty}>Couldn't load Core Four: {error}</Text> : albums.length === 0 ? <Pressable onPress={() => router.push('/core-four' as any)} style={s.emptyBox}><Text style={s.emptyTitle}>Your taste, your story.</Text><Text style={s.empty}>Choose four albums that mean something to you.</Text><Text style={s.cta}>Choose your four →</Text></Pressable> : <>
      <View style={[s.grid, compact && s.compactGrid]}>{albums.map(album => <Pressable key={`${album.position}-${albumKey(album)}`} accessibilityRole="button" accessibilityLabel={`${album.album_title}, ${album.artist_name}`} style={[s.item, compact && s.compactItem]} onPress={() => handleAlbumTap(album)} onLongPress={owner ? () => openAlbum(album) : undefined}>
        <View>{album.artwork_url ? <Image style={s.art} source={{ uri: album.artwork_url }} /> : <View style={[s.art, { backgroundColor: '#E4DED3' }]} />}
          {!!stories[albumKey(album)] && <View style={s.storyDot}><Text style={s.storyDotText}>✦</Text></View>}
        </View>
        <Text numberOfLines={1} style={s.album}>{album.album_title}</Text><Text numberOfLines={1} style={s.artist}>{album.artist_name}</Text>
        {owner && !stories[albumKey(album)] && <Pressable onPress={() => openAlbum(album)} style={s.addStoryLink}><Text style={s.addStoryText}>+ Add story</Text></Pressable>}
      </Pressable>)}</View>
      {!owner && !sharedLoading && sharedAlbums.length > 0 && <View style={s.sharedBox}>
        <Text style={s.sharedEyebrow}>Shared taste</Text><Text style={s.sharedTitle}>{sharedAlbums.length === 1 ? '1 album in common' : `${sharedAlbums.length} albums in common`}</Text>
        <View style={s.sharedRow}>{sharedAlbums.map(a => <View key={`${a.position}-${albumKey(a)}`} style={s.sharedItem}>
          {a.artwork_url ? <Image source={{ uri: a.artwork_url }} style={s.sharedArt} /> : <View style={[s.sharedArt, { backgroundColor: '#E4DED3' }]} />}
          <View style={s.sharedText}><Text style={s.sharedAlbum} numberOfLines={2}>{a.album_title}</Text><Text style={s.sharedArtist} numberOfLines={1}>{a.artist_name}</Text></View>
        </View>)}</View>
      </View>}
      {owner && <Text style={s.note}>Tap an album to explore its story or open it in your music service. Stories are always optional.</Text>}
    </>}
    <Modal visible={!!selected} animationType="slide" transparent onRequestClose={() => { setSelected(null); setEditing(false); }}>
      <View style={s.modalBackdrop}><View style={s.sheet}>
        <View style={s.sheetTop}><Text style={s.eyebrow}>The story behind the album</Text><Pressable onPress={() => { setSelected(null); setEditing(false); }} hitSlop={16}><Text style={s.close}>✕</Text></Pressable></View>
        <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {selected && <>
            <View style={s.selectedAlbum}>{selected.artwork_url ? <Image source={{ uri: selected.artwork_url }} style={s.selectedArt} /> : <View style={[s.selectedArt, { backgroundColor: '#E4DED3' }]} />}
              <View style={{ flex: 1 }}><Text style={s.selectedTitle}>{selected.album_title}</Text><Text style={s.selectedArtist}>{selected.artist_name}</Text></View>
            </View>
            {editing && owner ? <>
              <Text style={s.editLabel}>OPTIONAL PROMPT</Text>
              <View style={s.promptList}><Pressable onPress={() => setPrompt('')} style={[s.promptChip, !prompt && s.promptChipActive]}><Text style={[s.promptText, !prompt && s.promptTextActive]}>No prompt</Text></Pressable>{PROMPTS.map(p => <Pressable key={p} onPress={() => setPrompt(p)} style={[s.promptChip, prompt === p && s.promptChipActive]}><Text style={[s.promptText, prompt === p && s.promptTextActive]}>{p}</Text></Pressable>)}</View>
              <TextInput multiline value={answer} onChangeText={setAnswer} placeholder="Share anything you want about this album (optional)…" placeholderTextColor="#645F55" style={s.input} textAlignVertical="top" />
              <Pressable disabled={saving || !answer.trim()} onPress={saveStory} style={[s.primaryButton, (saving || !answer.trim()) && s.disabled]}><Text style={s.primaryText}>{saving ? 'SAVING…' : 'SAVE STORY'}</Text></Pressable>
              {!!existingStory && <Pressable disabled={saving} onPress={removeStory} style={s.secondaryButton}><Text style={s.removeText}>REMOVE STORY</Text></Pressable>}
              <Pressable onPress={() => setEditing(false)} style={s.secondaryButton}><Text style={s.secondaryText}>CANCEL</Text></Pressable>
            </> : <>
              {existingStory ? <View style={s.storyPanel}>{!!existingStory.prompt && <Text style={s.storyPrompt}>{existingStory.prompt}</Text>}<Text style={s.storyAnswer}>“{existingStory.answer}”</Text></View> : <Text style={s.noStory}>{owner ? 'No story added. Albums can speak for themselves, too.' : 'No personal story for this album yet.'}</Text>}
              {owner && <Pressable onPress={() => setEditing(true)} style={s.primaryButton}><Text style={s.primaryText}>{existingStory ? 'EDIT STORY' : 'ADD A STORY'}</Text></Pressable>}
              <Pressable onPress={() => void openInMusic()} style={s.secondaryButton}><Text style={s.secondaryText}>OPEN IN {musicProvider === 'spotify' ? 'SPOTIFY' : 'APPLE MUSIC'} ↗</Text></Pressable>
            </>}
          </>}
        </ScrollView>
      </View></View>
    </Modal>
  </View>;
}
const s = StyleSheet.create({
  compactGrid: { gap: 8, justifyContent: 'flex-start' },
  compactItem: { width: '23%', marginBottom: 4 },
  share: { alignSelf: 'flex-start', borderBottomWidth: 1, borderBottomColor: '#345847', paddingVertical: 8, marginBottom: 18 },
  shareText: { color: '#345847', fontSize: 13, fontWeight: '600' },
  sharedBox: { borderTopWidth: 1, borderTopColor: '#D8D1C5', marginTop: 26, paddingTop: 23 }, sharedEyebrow: { color: GREEN, fontSize: 10, fontWeight: '600', letterSpacing: 0.2 }, sharedTitle: { color: '#25241F', fontSize: 18, fontWeight: '600', marginTop: 9, marginBottom: 14 }, sharedRow: { gap: 12 }, sharedItem: { flexDirection: 'row', alignItems: 'center', gap: 12 }, sharedArt: { width: 50, height: 50, borderRadius: 7 }, sharedText: { flex: 1 }, sharedAlbum: { color: '#25241F', fontSize: 14, fontWeight: '600' }, sharedArtist: { color: '#645F55', fontSize: 12, marginTop: 4 },
  section: { borderTopWidth: 1, borderTopColor: '#D8D1C5', paddingTop: 18, paddingBottom: 24, marginTop: 0 }, heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }, eyebrow: { color: '#645F55', fontSize: 10, fontWeight: '600', letterSpacing: 0.2 }, title: { color: '#25241F', fontSize: 25, fontWeight: '600', marginTop: 5 }, edit: { borderWidth: 1, borderColor: '#C8C1B5', borderRadius: 30, paddingHorizontal: 15, paddingVertical: 11 }, editText: { color: '#25241F', fontSize: 11, fontWeight: '600', letterSpacing: 0.2 }, grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }, item: { width: '48%', marginBottom: 12 }, art: { width: '100%', aspectRatio: 1, borderRadius: 12 }, album: { color: '#25241F', fontWeight: '600', fontSize: 13, marginTop: 9 }, artist: { color: '#645F55', fontSize: 12, marginTop: 3 }, note: { color: '#645F55', marginTop: 12, fontSize: 12 }, emptyBox: { borderWidth: 1, borderColor: '#C8C1B5', borderStyle: 'dashed', borderRadius: 16, padding: 25 }, emptyTitle: { color: '#25241F', fontWeight: '600', fontSize: 20 }, empty: { color: '#645F55', marginTop: 9, lineHeight: 21 }, cta: { color: GREEN, fontWeight: '600', letterSpacing: 0.2, marginTop: 20 },
  addStoryLink: { paddingVertical: 9, alignSelf: 'flex-start' }, addStoryText: { color: GREEN, fontSize: 10, fontWeight: '600', letterSpacing: 0.7 },
  storyDot: { position: 'absolute', right: 8, bottom: 8, backgroundColor: '#F4F1EBDD', width: 25, height: 25, borderRadius: 13, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: GREEN }, storyDotText: { color: GREEN, fontSize: 14 },
  modalBackdrop: { flex: 1, backgroundColor: '#000B', justifyContent: 'flex-end' }, sheet: { backgroundColor: '#F4F1EB', borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '88%', paddingHorizontal: 24, paddingTop: 24, paddingBottom: 38, borderColor: '#C8C1B5', borderTopWidth: 1 }, sheetTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 22 }, close: { color: '#25241F', fontSize: 21, paddingLeft: 12 }, selectedAlbum: { flexDirection: 'row', alignItems: 'center', gap: 17, marginBottom: 22 }, selectedArt: { height: 94, width: 94, borderRadius: 10 }, selectedTitle: { fontSize: 19, fontWeight: '600', color: '#25241F' }, selectedArtist: { color: '#645F55', fontSize: 14, marginTop: 6 }, storyPanel: { backgroundColor: '#EAE5DB', padding: 19, borderRadius: 14, marginBottom: 20 }, storyPrompt: { color: GREEN, fontSize: 12, fontWeight: '600', marginBottom: 10 }, storyAnswer: { color: '#25241F', fontSize: 17, lineHeight: 25 }, noStory: { color: '#645F55', marginBottom: 22, lineHeight: 21 }, editLabel: { color: '#645F55', fontWeight: '600', fontSize: 11, letterSpacing: 0.2, marginBottom: 10 }, promptList: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 19 }, promptChip: { borderWidth: 1, borderColor: '#C8C1B5', paddingHorizontal: 12, paddingVertical: 10, borderRadius: 18 }, promptChipActive: { borderColor: GREEN, backgroundColor: '#34584714' }, promptText: { color: '#38352F', fontSize: 12 }, promptTextActive: { color: GREEN }, input: { borderWidth: 1, borderColor: '#C8C1B5', backgroundColor: '#FFFFFF', borderRadius: 12, color: '#25241F', padding: 15, minHeight: 100, fontSize: 15 }, counter: { color: '#645F55', textAlign: 'right', marginTop: 7, marginBottom: 14, fontSize: 12 }, primaryButton: { backgroundColor: GREEN, paddingVertical: 15, borderRadius: 25, alignItems: 'center', marginTop: 6 }, primaryText: { color: '#FFFFFF', fontWeight: '600', letterSpacing: 0.2, fontSize: 12 }, disabled: { opacity: 0.4 }, secondaryButton: { paddingVertical: 15, alignItems: 'center' }, secondaryText: { color: '#25241F', fontWeight: '600', fontSize: 12 }, removeText: { color: '#A23E35', fontWeight: '600', fontSize: 12 },
});
