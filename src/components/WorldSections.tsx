import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export type WorldTab = 'World' | 'Posts' | 'Collections' | 'Eras' | 'Activity';
const tabs: WorldTab[] = ['World', 'Posts', 'Collections', 'Eras', 'Activity'];
type CollectionPost = { id: string; body: string | null; song_title: string; artwork_url: string | null; photo_url?: string | null; music_items?: { song: string; artist: string; artworkUrl?: string }[] | null };

export function WorldTabs({ active, onChange }: { active: WorldTab; onChange: (tab: WorldTab) => void }) {
  return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabRail} contentContainerStyle={s.tabs} accessibilityLabel="Profile sections">
    {tabs.map(tab => <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected: active === tab }} onPress={() => onChange(tab)} style={[s.tab, active === tab && s.activeTab]}><Text style={[s.tabText, active === tab && s.activeText]}>{tab}</Text></Pressable>)}
  </ScrollView>;
}

export function WorldCollections({ posts, owner = false, onOpen, onCreate, preview = false, onViewAll }: { posts: CollectionPost[]; owner?: boolean; onOpen: (id: string) => void; onCreate?: () => void; preview?: boolean; onViewAll?: () => void }) {
  const all = posts.filter(post => Array.isArray(post.music_items) && post.music_items.length > 1);
  const collections = preview ? all.slice(0, 2) : all;
  return <View style={s.section}>
    <View style={s.heading}><View style={{ flex: 1 }}><Text style={s.title}>Collections</Text><Text style={s.subtitle}>Music, moments and stories.</Text></View>
      {preview && all.length > 0 && <Pressable accessibilityRole="button" onPress={onViewAll} style={s.action}><Text style={s.link}>View all ↗</Text></Pressable>}
      {!preview && owner && <Pressable accessibilityRole="button" onPress={onCreate} style={s.action}><Text style={s.link}>Create +</Text></Pressable>}
    </View>
    {collections.length ? <View style={s.grid}>{collections.map(post => {
      const title = post.body?.trim() || post.song_title || 'Collection';
      const artwork = post.photo_url || post.artwork_url || post.music_items?.[0]?.artworkUrl;
      return <Pressable key={post.id} accessibilityRole="button" accessibilityLabel={title} onPress={() => onOpen(post.id)} style={s.card}>
        {artwork ? <Image source={{ uri: artwork.replace(/\{w\}/g, '600').replace(/\{h\}/g, '600') }} style={s.art} resizeMode="cover" /> : <View style={[s.art, s.placeholder]}><Text style={s.note}>♫</Text></View>}
        <View style={s.cardCopy}><Text numberOfLines={2} style={s.cardTitle}>{title}</Text><Text style={s.subtitle}>{post.music_items?.length ?? 0} tracks</Text></View>
      </Pressable>;
    })}</View> : <View style={s.empty}><Text style={s.subtitle}>{owner ? 'Bring multiple tracks together in a post to create your first collection.' : 'No collections in the recent posts yet.'}</Text>{owner && <Pressable accessibilityRole="button" onPress={onCreate} style={s.action}><Text style={s.link}>Create a collection ↗</Text></Pressable>}</View>}
  </View>;
}

const s = StyleSheet.create({
  tabRail: { flexGrow: 0, borderBottomWidth: 1, borderBottomColor: '#D8D1C5', marginBottom: 18 },
  tabs: { flexGrow: 1, justifyContent: 'space-between' },
  tab: { minHeight: 46, paddingHorizontal: 10, justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: '#25241F' },
  tabText: { color: '#645F55', fontSize: 14, fontWeight: '500' },
  activeText: { color: '#25241F', fontWeight: '700' },
  section: { paddingVertical: 22, borderTopWidth: 1, borderTopColor: '#D8D1C5' },
  heading: { flexDirection: 'row', alignItems: 'center', marginBottom: 14, gap: 8 },
  title: { color: '#25241F', fontSize: 23, fontWeight: '600', letterSpacing: -0.5 },
  subtitle: { color: '#645F55', fontSize: 13, lineHeight: 19, marginTop: 3 },
  action: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 3 },
  link: { color: '#345847', fontSize: 13, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  card: { width: '48.5%', borderRadius: 13, overflow: 'hidden', backgroundColor: '#EAE5DB' },
  art: { width: '100%', aspectRatio: 1.3, backgroundColor: '#DDD5C9' },
  placeholder: { alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 30, color: '#645F55' },
  cardCopy: { padding: 10 },
  cardTitle: { color: '#25241F', fontSize: 15, fontWeight: '600', lineHeight: 19 },
  empty: { backgroundColor: '#EAE5DB', padding: 14, borderRadius: 12 },
});
