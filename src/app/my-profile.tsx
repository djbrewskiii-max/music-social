import {
  Auth,
  History,
  Library,
} from '@wwdrew/expo-apple-music';
import {
  router,
  useFocusEffect,
} from 'expo-router';
import {
  useCallback,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import BottomNav from '../components/BottomNav';
import { refreshPresence } from '../presence';
import { supabase } from '../supabase';
import CoreFourSection from '../components/CoreFourSection';
import UnifiedRotation from '../components/UnifiedRotation';
import { WorldTabs, WorldCollections, type WorldTab } from '../components/WorldSections';
import ConvergencePreview, { CONVERGENCE_PREVIEW } from '../components/ConvergencePreview';
import { useWorldLayout } from '../use-world-layout';
import { visibleModules, type ModuleId, type WorldLayout } from '../world-layout';
import WorldBuilder from '../components/WorldBuilder';

type Profile = {
  display_name: string | null;
  username: string | null;
  city: string | null;
  bio: string | null;
  avatar_url: string | null;
  header_url: string | null;
  profile_color: string | null;
};

type MusicTrack = {
  id?: string;
  song: string;
  artist: string;
  artworkUrl?: string;
};

type TopArtist = {
  name: string;
  count: number;
  artworkUrl?: string;
};

type TopSong = {
  id?: string;
  song: string;
  artist: string;
  count: number;
  artworkUrl?: string;
};

type MusicDNA = {
  topArtists: TopArtist[];
  topSongs: TopSong[];
  recentTracks: MusicTrack[];
};

type PresenceRow = {
  song_title: string | null;
  artist_name: string | null;
  artwork_url: string | null;
  is_playing: boolean | null;
  last_active_at: string | null;
  last_verified_playing_at: string | null;
};

type PostRow = {
  id: string;
  created_at: string;
  body: string | null;
  song_title: string;
  artist_name: string;
  artwork_url: string | null;
  photo_url: string | null;
  music_items: { id?: string; song: string; artist: string; artworkUrl?: string }[] | null;
};

type ConcertRow = {
  id: string;
  external_id: string | null;
  artist_name: string;
  event_name: string;
  venue_name: string;
  city: string;
  region: string | null;
  starts_at: string;
  artwork_url: string | null;
  ticket_url: string | null;
};

type AttendanceRow = {
  concert_id: string;
  status: string;
  concerts:
    | ConcertRow
    | ConcertRow[]
    | null;
};

const DEFAULT_COLOR = '#345847';

// Keep personal color as a module accent, never as the reading surface.
const readableAccent = (value: string | null | undefined) => {
  if (!value || !/^#[0-9a-f]{6}$/i.test(value)) return DEFAULT_COLOR;
  const rgb = [1, 3, 5].map(i => parseInt(value.slice(i, i + 2), 16));
  const linear = (v: number) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const luminance = (c: number[]) => 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2]);
  const surface = luminance([244, 241, 235]);
  let color = rgb;
  while ((surface + 0.05) / (luminance(color) + 0.05) < 4.5) color = color.map(v => Math.floor(v * 0.9));
  return '#' + color.map(v => v.toString(16).padStart(2, '0')).join('');
};

const ACTIVE_NOW_MS =
  60 * 1000;

const LIVE_FRESHNESS_MS =
  60 * 1000;

const normalize = (
  value: string
) =>
  value
    .trim()
    .toLowerCase();

const formatArtworkUrl = (
  url?: string,
  width = 600,
  height = 600
) => {
  if (!url) {
    return undefined;
  }

  return url
    .replace(
      '{w}',
      String(width)
    )
    .replace(
      '{h}',
      String(height)
    );
};

export default function MyProfileScreen() {
  const [worldTab, setWorldTab] = useState<WorldTab>('World');
  const [accountId, setAccountId] = useState<string | null>(null);
  const worldLayout = useWorldLayout(accountId);
  const [draftLayout, setDraftLayout] = useState<WorldLayout | null>(null);
  const [socialCounts, setSocialCounts] = useState<{ followers: number | null; following: number | null }>({ followers: null, following: null });
  const [
    profile,
    setProfile,
  ] =
    useState<Profile | null>(
      null
    );

  const [
    musicDNA,
    setMusicDNA,
  ] =
    useState<MusicDNA>({
      topArtists: [],
      topSongs: [],
      recentTracks: [],
    });

  const [
    presence,
    setPresence,
  ] =
    useState<PresenceRow | null>(
      null
    );


  const [
    posts,
    setPosts,
  ] =
    useState<PostRow[]>([]);

  const [
    shows,
    setShows,
  ] =
    useState<ConcertRow[]>([]);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    musicLoading,
    setMusicLoading,
  ] =
    useState(false);

  const [
    musicConnected,
    setMusicConnected,
  ] =
    useState(false);

  const [
    statusText,
    setStatusText,
  ] =
    useState('');

  const [
    hasLoadedOnce,
    setHasLoadedOnce,
  ] =
    useState(false);

  useFocusEffect(
    useCallback(() => {
      loadProfile(
        !hasLoadedOnce
      );

      setHasLoadedOnce(true);
    }, [hasLoadedOnce])
  );

  const loadProfile =
    async (
      refreshMusic = false
    ) => {
      if (!hasLoadedOnce) {
        setLoading(true);
      }

      try {
        const {
          data: { user },
          error: userError,
        } =
          await supabase.auth.getUser();

        if (
          userError ||
          !user
        ) {
          router.replace(
            '/login'
          );
          return;
        }

        setAccountId(user.id);
        const [
          profileResult,
          dnaResult,
          presenceResult,
          postsResult,
          attendanceResult,
          followersResult,
          followingResult,
        ] =
          await Promise.all([
            supabase
              .from('profiles')
              .select(
                'display_name, username, city, bio, avatar_url, header_url, profile_color'
              )
              .eq(
                'user_id',
                user.id
              )
              .maybeSingle(),

            supabase
              .from('music_dna')
              .select(
                'top_artists, top_songs, recent_tracks'
              )
              .eq(
                'user_id',
                user.id
              )
              .maybeSingle(),

            supabase
              .from(
                'listening_presence'
              )
              .select(
                'song_title, artist_name, artwork_url, is_playing, last_active_at, last_verified_playing_at'
              )
              .eq(
                'user_id',
                user.id
              )
              .maybeSingle(),

            supabase
              .from('posts')
              .select(
                'id, created_at, body, song_title, artist_name, artwork_url, photo_url, music_items'
              )
              .eq(
                'user_id',
                user.id
              )
              .order(
                'created_at',
                {
                  ascending:
                    false,
                }
              )
              .limit(30),

            supabase
              .from(
                'concert_attendance'
              )
              .select(
                `
                concert_id,
                status,
                concerts (
                  id,
                  external_id,
                  artist_name,
                  event_name,
                  venue_name,
                  city,
                  region,
                  starts_at,
                  artwork_url,
                  ticket_url
                )
              `
              )
              .eq(
                'user_id',
                user.id
              )
              .eq(
                'status',
                'going'
              ),
            supabase.from('user_follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', user.id),
            supabase.from('user_follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', user.id),
          ]);
        setSocialCounts({ followers: followersResult.error ? null : followersResult.count, following: followingResult.error ? null : followingResult.count });

        if (
          profileResult.error
        ) {
          console.log(
            'Profile error:',
            profileResult
              .error.message
          );
        } else if (
          profileResult.data
        ) {
          setProfile(
            profileResult.data as Profile
          );
        }

        if (
          dnaResult.error
        ) {
          console.log(
            'Music DNA load error:',
            dnaResult
              .error.message
          );
        }

        if (
          dnaResult.data
        ) {
          const recentTracks =
            Array.isArray(
              dnaResult.data
                .recent_tracks
            )
              ? dnaResult.data
                  .recent_tracks
              : [];

          setMusicDNA({
            topArtists:
              Array.isArray(
                dnaResult.data
                  .top_artists
              )
                ? dnaResult.data
                    .top_artists
                : [],

            topSongs:
              Array.isArray(
                dnaResult.data
                  .top_songs
              )
                ? dnaResult.data
                    .top_songs
                : [],

            recentTracks,
          });

          if (
            recentTracks.length >
            0
          ) {
            setMusicConnected(
              true
            );
          }
        }

        if (
          presenceResult.error
        ) {
          console.log(
            'Presence error:',
            presenceResult
              .error.message
          );
        }

        setPresence(
          (presenceResult.data as PresenceRow) ||
            null
        );

        if (
          postsResult.error
        ) {
          console.log(
            'Posts error:',
            postsResult
              .error.message
          );
        }

        setPosts(
          (postsResult.data as PostRow[]) ||
            []
        );

        if (
          attendanceResult.error
        ) {
          console.log(
            'Attendance error:',
            attendanceResult
              .error.message
          );
        }

        const attendanceRows =
          (attendanceResult.data ||
            []) as AttendanceRow[];

        const loadedShows:
          ConcertRow[] = [];

        attendanceRows.forEach(
          (attendance) => {
            const concert =
              Array.isArray(
                attendance.concerts
              )
                ? attendance
                    .concerts[0]
                : attendance.concerts;

            if (concert) {
              loadedShows.push(
                concert
              );
            }
          }
        );

        loadedShows.sort(
          (a, b) =>
            new Date(
              a.starts_at
            ).getTime() -
            new Date(
              b.starts_at
            ).getTime()
        );

        setShows(
          loadedShows
        );

        if (refreshMusic) {
          // Sync only when the user taps Refresh Apple Music.
        }
      } catch (error) {
        console.log(
          'Profile load error:',
          error
        );
      } finally {
        setLoading(false);
      }
    };

  const buildMusicDNA = (
    tracks: MusicTrack[]
  ): MusicDNA => {
    const artistCounts =
      new Map<
        string,
        TopArtist
      >();

    const songCounts =
      new Map<
        string,
        TopSong
      >();

    tracks.forEach(
      (track) => {
        const artistKey =
          normalize(
            track.artist
          );

        const songKey =
          `${normalize(
            track.artist
          )}::${normalize(
            track.song
          )}`;

        const existingArtist =
          artistCounts.get(
            artistKey
          );

        if (
          existingArtist
        ) {
          existingArtist.count +=
            1;

          if (
            !existingArtist.artworkUrl &&
            track.artworkUrl
          ) {
            existingArtist.artworkUrl =
              track.artworkUrl;
          }
        } else {
          artistCounts.set(
            artistKey,
            {
              name:
                track.artist,
              count: 1,
              artworkUrl:
                track.artworkUrl,
            }
          );
        }

        const existingSong =
          songCounts.get(
            songKey
          );

        if (existingSong) {
          existingSong.count +=
            1;
        } else {
          songCounts.set(
            songKey,
            {
              id: track.id,
              song:
                track.song,
              artist:
                track.artist,
              count: 1,
              artworkUrl:
                track.artworkUrl,
            }
          );
        }
      }
    );

    return {
      topArtists:
        Array.from(
          artistCounts.values()
        )
          .sort(
            (a, b) =>
              b.count -
              a.count
          )
          .slice(0, 10),

      topSongs:
        Array.from(
          songCounts.values()
        )
          .sort(
            (a, b) =>
              b.count -
              a.count
          )
          .slice(0, 10),

      recentTracks:
        tracks,
    };
  };

  const saveMusicDNA =
    async (
      userId: string,
      dna: MusicDNA
    ) => {
      const { error } =
        await supabase
          .from('music_dna')
          .upsert(
            {
              user_id:
                userId,
              top_artists:
                dna.topArtists,
              top_songs:
                dna.topSongs,
              recent_tracks:
                dna.recentTracks,
              updated_at:
                new Date().toISOString(),
            },
            {
              onConflict:
                'user_id',
            }
          );

      if (error) {
        console.log(
          'Music DNA save error:',
          error.message
        );

        setStatusText(
          'Music loaded, but NOW could not save your Music DNA.'
        );

        return false;
      }

      setStatusText(
        'Apple Music connected · Music DNA is up to date.'
      );

      return true;
    };

   // Incremental artist-only sync. No saved-song enumeration and no changes to presence.
   const connectAndRefreshMusic = async (_userId?: string) => {
     if (musicLoading) return;
     setMusicLoading(true);
     setStatusText('Connecting to Apple Music…');
     const timed = async <T,>(label: string, task: PromiseLike<T>, ms = 10000): Promise<T> => {
       let timer: ReturnType<typeof setTimeout> | undefined;
       try {
         return await Promise.race([
           Promise.resolve(task),
           new Promise<T>((_, reject) => {
             timer = setTimeout(() => reject(new Error(label + ' timed out')), ms);
           }),
         ]);
       } finally { if (timer) clearTimeout(timer); }
     };
     const errorText = (error: any) => String(error?.message || error || 'Unknown error').slice(0, 180);
     try {
       const userId = _userId || (await timed('User', supabase.auth.getUser(), 10000)).data.user?.id;
       if (!userId) { router.replace('/login'); return; }
       const developerToken = process.env.EXPO_PUBLIC_APPLE_MUSIC_DEVELOPER_TOKEN;
       if (!developerToken) throw new Error('Missing Apple Music developer token');
       const auth: any = await timed('Apple Music authorization', Auth.authorize(developerToken), 12000);
       if (String(auth?.status) !== 'authorized' || typeof auth?.musicUserToken !== 'string' || !auth.musicUserToken) {
         throw new Error('Apple Music authorization unavailable');
       }
       setMusicConnected(true);
       const token: string = auth.musicUserToken;
       const { data: previous, error: readError } = await timed('Reading saved progress',
         supabase.from('music_library_sync').select('artists,artists_offset,artists_complete')
           .eq('user_id', userId).maybeSingle(), 10000);
       if (readError) throw new Error('Supabase progress: ' + readError.message);
       const names = new Map<string, string>();
       const add = (name: unknown) => {
         if (typeof name !== 'string') return;
         const trimmed = name.trim();
         if (trimmed) names.set(trimmed.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), trimmed);
       };
       (Array.isArray(previous?.artists) ? previous.artists : []).forEach(add);
       let offset = Math.max(0, Number(previous?.artists_offset || 0));
       let complete = previous?.artists_complete === true;
       let pages = 0;
       let fetched = 0;
       const start = Date.now();
       const headers = { Authorization: `Bearer ${developerToken}`, 'Music-User-Token': token };
       // Smaller pages avoid unusually large Apple Music responses on iOS.
       // Continue from the saved offset rather than restarting the scan each time.
       while (!complete && pages < 12 && Date.now() - start < 30000) {
         setStatusText(`Reading saved artists… ${offset} scanned · ${names.size} unique artists`);
         const url = `https://api.music.apple.com/v1/me/library/artists?limit=50&offset=${offset}`;
         const response = await timed('Artist page', fetch(url, { headers }), 10000);
         if (!response.ok) {
           let detail = '';
           try { const body: any = await timed('Apple error details', response.json(), 3000); detail = String(body?.errors?.[0]?.detail || body?.errors?.[0]?.title || ''); } catch {}
           throw new Error(`Apple Music HTTP ${response.status}${detail ? ': ' + detail : ''}`);
         }
         const payload: any = await timed('Artist page JSON', response.json(), 8000);
         if (!Array.isArray(payload?.data)) throw new Error('Apple Music artist response has no data array');
         const batch: any[] = payload.data;
         batch.forEach(item => add(item?.attributes?.name));
         fetched += batch.length;
         pages++;
         offset += batch.length;
         complete = !payload.next || batch.length === 0;
         const { error: saveError } = await timed('Saving artist progress',
           supabase.from('music_library_sync').upsert({
             user_id: userId,
             artists: Array.from(names.values()),
             artists_offset: offset,
             artists_complete: complete,
             synced_at: new Date().toISOString(),
           }, { onConflict: 'user_id' }), 10000);
         if (saveError) throw new Error('Supabase save: ' + saveError.message);
       }
       if (complete) {
         setStatusText(`Apple Music library synced · ${names.size} artists · Radar can use your saved artists.`);
       } else {
         setStatusText(`Partial sync: ${names.size} artists saved · ${offset} scanned · tap Refresh Apple Music again to continue.`);
       }
       console.log('NOW artist sync:', { pages, fetched, offset, count: names.size, complete });
     } catch (error: any) {
       console.log('NOW artist sync failed:', errorText(error));
       setStatusText('Artist sync paused: ' + errorText(error) + '. Previously saved artists preserved.');
     } finally { setMusicLoading(false); }
   };

  const signOut =
    async () => {
      await supabase.auth.signOut();

      router.replace(
        '/login'
      );
    };

  const formatPostTime = (
    value: string
  ) => {
    const date =
      new Date(value);

    const difference =
      Date.now() -
      date.getTime();

    const minutes =
      Math.floor(
        difference / 60000
      );

    if (minutes < 1) {
      return 'now';
    }

    if (minutes < 60) {
      return `${minutes}m`;
    }

    const hours =
      Math.floor(
        minutes / 60
      );

    if (hours < 24) {
      return `${hours}h`;
    }

    const days =
      Math.floor(
        hours / 24
      );

    if (days < 7) {
      return `${days}d`;
    }

    return date.toLocaleDateString(
      'en-US',
      {
        month: 'short',
        day: 'numeric',
      }
    );
  };

  const formatShowDate = (
    value: string
  ) =>
    new Date(value)
      .toLocaleDateString(
        'en-US',
        {
          month: 'short',
          day: 'numeric',
        }
      )
      .toUpperCase();

  const now =
    Date.now();

  const activeAt =
    presence?.last_active_at
      ? new Date(
          presence.last_active_at
        ).getTime()
      : 0;

  const verifiedAt =
    presence?.last_verified_playing_at
      ? new Date(
          presence.last_verified_playing_at
        ).getTime()
      : 0;

  const onNow =
    activeAt > 0 &&
    now - activeAt <=
      ACTIVE_NOW_MS;

  const listeningNow =
    onNow &&
    presence?.is_playing ===
      true &&
    verifiedAt > 0 &&
    now - verifiedAt <=
      LIVE_FRESHNESS_MS;

  const hasPresenceSong =
    !!presence?.song_title &&
    !!presence?.artist_name;

  const shareWorld = async () => {
    if (!accountId) return;
    try {
      const link = `musicsocial://profile?userId=${encodeURIComponent(accountId)}`;
      await Share.share({ message: `Explore ${profile?.display_name || profile?.username || 'my'}'s World on OVRLEE.\n${link}` });
    } catch { Alert.alert('Unable to share', 'Please try again.'); }
  };
  const profileColor = readableAccent(profile?.profile_color);

  const initial =
    profile?.display_name
      ?.trim()
      .charAt(0)
      .toUpperCase() ||
    '?';

  const rotationTracks =
    musicDNA.topSongs
      .length > 0
      ? musicDNA.topSongs.slice(
          0,
          5
        )
      : musicDNA.recentTracks.slice(
          0,
          5
        );

  if (loading) {
    return (
      <SafeAreaView
        style={
          styles.loadingScreen
        }
      >
        <ActivityIndicator
          size="large"
          color="#345847"
        />

        <Text
          style={
            styles.loadingText
          }
        >
          Loading your profile...
        </Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.screen}
    >
      <View
        style={
          styles.page
        }
      >
        <ScrollView
          contentContainerStyle={
            styles.content
          }
          showsVerticalScrollIndicator={
            false
          }
        >
          <View
            style={
              styles.header
            }
          >
            <View
              style={
                styles.brand
              }
            >
              <Text
                style={
                  styles.logo
                }
              >
                ovrlee.
              </Text>

              <View
                style={[
                  styles.brandDot,
                  {
                    backgroundColor:
                      profileColor,
                  },
                ]}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Settings"
              onPress={() => router.push('/settings')}
              hitSlop={14}
              style={{ padding: 10, marginRight: -10 }}
            >
              <Text style={{ color: '#25241F', fontSize: 26, fontWeight: '600' }}>⚙</Text>
            </Pressable>


          </View>

          {CONVERGENCE_PREVIEW && worldTab === 'World' && <ConvergencePreview />}
          <View
            style={
              styles.identityCard
            }
          >
            <View
              style={
                styles.headerImageArea
              }
            >
              {profile?.header_url ? (
                <Image
                  source={{
                    uri:
                      profile.header_url,
                  }}
                  style={
                    styles.headerImage
                  }
                />
              ) : (
                <View
                  style={[
                    styles.headerPlaceholder,
                    {
                      borderBottomColor:
                        `${profileColor}44`,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.headerGlow,
                      {
                        backgroundColor:
                          `${profileColor}18`,
                      },
                    ]}
                  />
                </View>
              )}
            </View>

            <View
              style={
                styles.identityBody
              }
            >
              <View
                style={[
                  styles.avatarRing,
                  {
                    borderColor:
                      profileColor,
                  },
                ]}
              >
                {profile?.avatar_url ? (
                  <Image
                    source={{
                      uri:
                        profile.avatar_url,
                    }}
                    style={
                      styles.avatarImage
                    }
                  />
                ) : (
                  <View
                    style={
                      styles.avatarPlaceholder
                    }
                  >
                    <Text
                      style={
                        styles.avatarText
                      }
                    >
                      {initial}
                    </Text>
                  </View>
                )}
              </View>

              <Pressable
                style={
                  styles.editButton
                }
                onPress={() =>
                  router.push(
                    '/edit-profile'
                  )
                }
              >
                <Text
                  style={
                    styles.editButtonText
                  }
                >
                  Edit World
                </Text>
              </Pressable>

              <Text
                style={
                  styles.name
                }
              >
                {profile?.display_name ||
                  'Listener'}
              </Text>

              <Text
                style={
                  styles.username
                }
              >
                @
                {profile?.username ||
                  'nowuser'}
              </Text>

              {!!profile?.city && (
                <Text
                  style={
                    styles.city
                  }
                >
                  {profile.city}
                </Text>
              )}

              <Pressable accessibilityRole="button" accessibilityLabel="Share World (OVRLEE app link)" disabled={!accountId} onPress={() => void shareWorld()} style={styles.shareWorld}><Text style={styles.shareWorldText}>Share ↗</Text></Pressable>

              {!!profile?.bio && (
                <Text
                  style={
                    styles.bio
                  }
                >
                  {profile.bio}
                </Text>
              )}

              {accountId && <View style={styles.ownerCounts}>
                {(['followers', 'following'] as const).map(tab => socialCounts[tab] !== null && <Pressable key={tab} accessibilityRole="button" onPress={() => router.push({ pathname: '/follows', params: { userId: accountId, tab, name: profile?.display_name || 'Listener' } })} style={styles.countAction}><Text style={styles.ownerCount}><Text style={styles.ownerCountNumber}>{socialCounts[tab]}</Text> {tab}</Text></Pressable>)}
              </View>}
              {onNow && (
                <View
                  style={
                    styles.onlineRow
                  }
                >
                  <View
                    style={[
                      styles.onlineDot,
                      {
                        backgroundColor:
                          profileColor,
                      },
                    ]}
                  />

                  <Text
                    style={[
                      styles.onlineText,
                      {
                        color:
                          profileColor,
                      },
                    ]}
                  >
                    {listeningNow
                      ? 'LISTENING NOW'
                      : 'ON NOW'}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <WorldTabs active={worldTab} onChange={setWorldTab} />
          {worldTab === 'World' && (draftLayout ? <WorldBuilder layout={draftLayout} onPreview={setDraftLayout} onCancel={() => setDraftLayout(null)} onSave={async next => {await worldLayout.save(next); setDraftLayout(null);}} /> : <Pressable accessibilityRole="button" disabled={!worldLayout.ready} onPress={() => setDraftLayout(worldLayout.layout)} style={{minHeight:44, justifyContent:'center', marginBottom:12}}><Text style={{color:'#345847',fontSize:15,fontWeight:'600'}}>Customize your World ↗</Text>{worldLayout.error && <Text style={{color:'#645F55',fontSize:12}}>{worldLayout.error}</Text>}</Pressable>)}
          {((worldTab === 'World' ? visibleModules(draftLayout ?? worldLayout.layout) : worldTab === 'Posts' ? ['posts'] : worldTab === 'Collections' ? ['collections'] : []) as ModuleId[]).map(module => <View key={module}>
            {module === 'core' && <>
          <CoreFourSection owner />
            </>}
            {module === 'rotation' && <>
          <View
            style={
              styles.section
            }
          >
            <View
              style={
                styles.sectionHeadingRow
              }
            >
              <View>
                <Text
                  style={
                    styles.eyebrow
                  }
                >
                  YOUR SOUND
                </Text>

                <Text
                  style={
                    styles.sectionTitleNoMargin
                  }
                >
                  In rotation.
                </Text>
              </View>

              <View
                style={[
                  styles.connectionDot,
                  musicConnected && {
                    backgroundColor:
                      profileColor,
                  },
                ]}
              />
            </View>

            {musicDNA
              .topArtists
              .length > 0 ? (
              <>
                <Text
                  style={
                    styles.miniLabel
                  }
                >
                  TOP ARTISTS
                </Text>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={
                    false
                  }
                  contentContainerStyle={
                    styles.artistRow
                  }
                >
                  {musicDNA.topArtists
                    .slice(
                      0,
                      5
                    )
                    .map(
                      (
                        artist,
                        index
                      ) => (
                        <View
                          key={`${artist.name}-${index}`}
                          style={
                            styles.artistItem
                          }
                        >
                          {artist.artworkUrl ? (
                            <Image
                              source={{
                                uri:
                                  artist.artworkUrl,
                              }}
                              style={
                                styles.artistArtwork
                              }
                            />
                          ) : (
                            <View
                              style={
                                styles.artistPlaceholder
                              }
                            >
                              <Text
                                style={
                                  styles.artistInitial
                                }
                              >
                                {artist.name
                                  .charAt(
                                    0
                                  )
                                  .toUpperCase()}
                              </Text>
                            </View>
                          )}

                          <Text
                            style={
                              styles.artistName
                            }
                            numberOfLines={
                              2
                            }
                          >
                            {
                              artist.name
                            }
                          </Text>
                        </View>
                      )
                    )}
                </ScrollView>
              </>
            ) : (
              <View
                style={
                  styles.emptyCard
                }
              >
                <Text
                  style={
                    styles.emptyText
                  }
                >
                  Your rotation will
                  show up here.
                </Text>
              </View>
            )}

            <UnifiedRotation owner fallbackTracks={rotationTracks} hideHeading />

                        {!!statusText && (
              <Text
                style={
                  styles.status
                }
              >
                {statusText}
              </Text>
            )}

            <Pressable
              style={({
                pressed,
              }) => [
                styles.musicRefreshButton,
                {
                  borderColor:
                    `${profileColor}55`,
                },
                pressed &&
                  styles.pressed,
              ]}
              onPress={() =>
                connectAndRefreshMusic()
              }
              disabled={
                musicLoading
              }
            >
              {musicLoading ? (
                <ActivityIndicator
                  size="small"
                  color={
                    profileColor
                  }
                />
              ) : (
                <>
                  <Text
                    style={[
                      styles.musicRefreshText,
                      {
                        color:
                          profileColor,
                      },
                    ]}
                  >
                    REFRESH APPLE MUSIC
                  </Text>

                  <Text
                    style={[
                      styles.musicRefreshArrow,
                      {
                        color:
                          profileColor,
                      },
                    ]}
                  >
                    ↻
                  </Text>
                </>
              )}
            </Pressable>
          </View>
            </>}
            {module === 'collections' && <WorldCollections posts={posts} owner onOpen={id => router.push({ pathname: '/post', params: { postId: id } })} onCreate={() => router.push('/create-post')} preview={worldTab === 'World'} onViewAll={() => setWorldTab('Collections')} />}
            {module === 'posts' && <>
          <View
            style={
              styles.section
            }
          >
            <View
              style={
                styles.sectionHeadingRow
              }
            >
              <View>
                <Text
                  style={
                    styles.eyebrow
                  }
                >
                  FROM YOU
                </Text>

                <Text
                  style={
                    styles.sectionTitleNoMargin
                  }
                >
                  On NOW.
                </Text>
              </View>

              <Pressable
                onPress={() =>
                  router.push(
                    '/create-post'
                  )
                }
              >
                <Text
                  style={[
                    styles.addText,
                    {
                      color:
                        profileColor,
                    },
                  ]}
                >
                  POST +
                </Text>
              </Pressable>
            </View>


            {posts.length ===
            0 ? (
              <View
                style={
                  styles.emptyCard
                }
              >
                <Text
                  style={
                    styles.emptyText
                  }
                >
                  Your music posts
                  will live here.
                </Text>
              </View>
            ) : (
              <View
                style={
                  styles.postList
                }
              >
                {(worldTab === 'World' ? posts.slice(0, 3) : posts).map(
                  (post) => (
                    <Pressable
                      key={
                        post.id
                      }
                      style={({
                        pressed,
                      }) => [
                        styles.postCard,
                        pressed &&
                          styles.pressed,
                      ]}
                      onPress={() =>
                        router.push({
                          pathname:
                            '/post',
                          params: {
                            postId:
                              post.id,
                          },
                        })
                      }
                    >
                      <View
                        style={
                          styles.postTop
                        }
                      >
                        <Text
                          style={
                            styles.postTime
                          }
                        >
                          {formatPostTime(
                            post.created_at
                          )}
                        </Text>

                        <Text
                          style={
                            styles.postArrow
                          }
                        >
                          →
                        </Text>
                      </View>

                      {!!post.body && (
                        <Text
                          style={
                            styles.postBody
                          }
                          numberOfLines={
                            4
                          }
                        >
                          {
                            post.body
                          }
                        </Text>
                      )}

                      {!!post.photo_url && <Image source={{ uri: post.photo_url }}
                        style={{ width: '100%', height: 220, borderRadius: 12, marginVertical: 10 }} resizeMode="cover" />}
                      {Array.isArray(post.music_items) && post.music_items.length > 1 &&
                        <Text style={{ color: '#345847', fontSize: 11, fontWeight: '800', marginBottom: 8 }}>
                          COLLECTION · {post.music_items.length} TRACKS
                        </Text>}
                      <View
                        style={
                          styles.postMusic
                        }
                      >
                        {post.artwork_url ? (
                          <Image
                            source={{
                              uri:
                                post.artwork_url,
                            }}
                            style={
                              styles.postArtwork
                            }
                          />
                        ) : (
                          <View
                            style={
                              styles.postArtworkPlaceholder
                            }
                          >
                            <Text
                              style={
                                styles.trackNote
                              }
                            >
                              ♪
                            </Text>
                          </View>
                        )}

                        <View
                          style={
                            styles.postMusicInfo
                          }
                        >
                          <Text
                            style={
                              styles.postSong
                            }
                            numberOfLines={
                              1
                            }
                          >
                            {
                              post.song_title
                            }
                          </Text>

                          <Text
                            style={
                              styles.postArtist
                            }
                            numberOfLines={
                              1
                            }
                          >
                            {
                              post.artist_name
                            }
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  )
                )}
              </View>
            )}

          </View>
            </>}
          </View>)}

          {worldTab === 'Activity' && <>
          {hasPresenceSong && (
            <View
              style={
                styles.section
              }
            >
              <Text
                style={[
                  styles.eyebrow,
                  listeningNow && {
                    color:
                      profileColor,
                  },
                ]}
              >
                {listeningNow
                  ? 'PLAYING NOW'
                  : 'LAST PLAYED'}
              </Text>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                {listeningNow
                  ? 'Right now.'
                  : 'Last played.'}
              </Text>

              <View
                style={
                  styles.currentCard
                }
              >
                {presence?.artwork_url ? (
                  <Image
                    source={{
                      uri:
                        presence.artwork_url,
                    }}
                    style={
                      styles.currentArtwork
                    }
                  />
                ) : (
                  <View
                    style={
                      styles.currentArtworkPlaceholder
                    }
                  >
                    <Text
                      style={
                        styles.musicNote
                      }
                    >
                      ♪
                    </Text>
                  </View>
                )}

                <View
                  style={
                    styles.currentInfo
                  }
                >
                  <Text
                    style={
                      styles.currentSong
                    }
                    numberOfLines={
                      2
                    }
                  >
                    {
                      presence
                        ?.song_title
                    }
                  </Text>

                  <Text
                    style={
                      styles.currentArtist
                    }
                    numberOfLines={
                      1
                    }
                  >
                    {
                      presence
                        ?.artist_name
                    }
                  </Text>
                </View>

                {listeningNow && (
                  <View
                    style={[
                      styles.livePill,
                      {
                        borderColor:
                          `${profileColor}55`,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.livePillDot,
                        {
                          backgroundColor:
                            profileColor,
                        },
                      ]}
                    />

                    <Text
                      style={[
                        styles.livePillText,
                        {
                          color:
                            profileColor,
                        },
                      ]}
                    >
                      LIVE
                    </Text>
                  </View>
                )}
              </View>
            </View>
          )}


          <View
            style={
              styles.section
            }
          >
            <View
              style={
                styles.sectionHeadingRow
              }
            >
              <View>
                <Text
                  style={
                    styles.eyebrow
                  }
                >
                  LIVE
                </Text>

                <Text
                  style={
                    styles.sectionTitleNoMargin
                  }
                >
                  Going.
                </Text>
              </View>

              {shows.length >
                0 && (
                <Text
                  style={
                    styles.sectionCount
                  }
                >
                  {shows.length}{' '}
                  {shows.length ===
                  1
                    ? 'SHOW'
                    : 'SHOWS'}
                </Text>
              )}
            </View>

            {shows.length ===
            0 ? (
              <View
                style={
                  styles.emptyCard
                }
              >
                <Text
                  style={
                    styles.emptyText
                  }
                >
                  Shows you mark as
                  going will live here.
                </Text>
              </View>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={
                  false
                }
                contentContainerStyle={
                  styles.showRow
                }
              >
                {shows.map(
                  (
                    concert
                  ) => (
                    <Pressable
                      key={
                        concert.id
                      }
                      style={({
                        pressed,
                      }) => [
                        styles.showCard,
                        pressed &&
                          styles.pressed,
                      ]}
                      onPress={() => {
                        const startsAt =
                          new Date(
                            concert.starts_at
                          );

                        router.push({
                          pathname:
                            '/concert-detail',
                          params: {
                            externalId:
                              concert.external_id ||
                              concert.id,
                            name:
                              concert.event_name ||
                              concert.artist_name,
                            artist:
                              concert.artist_name,
                            venue:
                              concert.venue_name,
                            city:
                              concert.city,
                            region:
                              concert.region ||
                              '',
                            date:
                              formatShowDate(
                                concert.starts_at
                              ),
                            time:
                              startsAt.toLocaleTimeString(
                                'en-US',
                                {
                                  hour:
                                    'numeric',
                                  minute:
                                    '2-digit',
                                }
                              ),
                            dateTime:
                              concert.starts_at,
                            artworkUrl:
                              concert.artwork_url ||
                              '',
                            ticketUrl:
                              concert.ticket_url ||
                              '',
                          },
                        });
                      }}
                    >
                      {concert.artwork_url ? (
                        <Image
                          source={{
                            uri:
                              concert.artwork_url,
                          }}
                          style={
                            styles.showArtwork
                          }
                        />
                      ) : (
                        <View
                          style={
                            styles.showArtworkPlaceholder
                          }
                        >
                          <Text
                            style={
                              styles.musicNote
                            }
                          >
                            ♪
                          </Text>
                        </View>
                      )}

                      <View
                        style={
                          styles.showInfo
                        }
                      >
                        <Text
                          style={[
                            styles.showDate,
                            {
                              color:
                                profileColor,
                            },
                          ]}
                        >
                          {formatShowDate(
                            concert.starts_at
                          )}
                        </Text>

                        <Text
                          style={
                            styles.showArtist
                          }
                          numberOfLines={
                            1
                          }
                        >
                          {
                            concert.artist_name
                          }
                        </Text>

                        <Text
                          style={
                            styles.showVenue
                          }
                          numberOfLines={
                            1
                          }
                        >
                          {
                            concert.venue_name
                          }
                        </Text>
                      </View>
                    </Pressable>
                  )
                )}
              </ScrollView>
            )}
          </View>
          <View
            style={
              styles.section
            }
          >
            <Text
              style={
                styles.eyebrow
              }
            >
              RATED
            </Text>

            <Text
              style={
                styles.sectionTitle
              }
            >
              Albums.
            </Text>

            <View
              style={
                styles.comingCard
              }
            >
              <View
                style={[
                  styles.comingIcon,
                  {
                    borderColor:
                      `${profileColor}55`,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.comingStars,
                    {
                      color:
                        profileColor,
                    },
                  ]}
                >
                  ★
                </Text>
              </View>

              <View
                style={
                  styles.comingInfo
                }
              >
                <Text
                  style={
                    styles.comingTitle
                  }
                >
                  Your album ratings
                  will live here.
                </Text>

                <Text
                  style={
                    styles.comingText
                  }
                >
                  Rate the records
                  that define your
                  taste.
                </Text>
              </View>

              <Text
                style={
                  styles.comingSoon
                }
              >
                SOON
              </Text>
            </View>
          </View>
          <Pressable
            style={({
              pressed,
            }) => [
              styles.labButton,
              pressed &&
                styles.pressed,
            ]}
            onPress={() =>
              router.push(
                '/system-music-test'
              )
            }
          >
            <View>
              <Text
                style={[
                  styles.labEyebrow,
                  {
                    color:
                      profileColor,
                  },
                ]}
              >
                NOW LAB
              </Text>

              <Text
                style={
                  styles.labText
                }
              >
                SYSTEM MUSIC TEST →
              </Text>
            </View>
          </Pressable>
          </>}
          {worldTab === 'Eras' && <>
          <View
            style={
              styles.eraSection
            }
          >
            <Text
              style={
                styles.eyebrow
              }
            >
              ERAS
            </Text>

            <Text
              style={
                styles.eraTitle
              }
            >
              Your sound changes.
              OVRLEE remembers it.
            </Text>

            <Text
              style={
                styles.eraCopy
              }
            >
              The artists, albums,
              shows and moments that
              defined a chapter of
              your life.
            </Text>

            <View
              style={[
                styles.eraCard,
                {
                  borderColor:
                    `${profileColor}35`,
                },
              ]}
            >
              <Text
                style={
                  styles.eraSeason
                }
              >
                Your chapters
              </Text>

              <Text
                style={[
                  styles.eraComing,
                  {
                    color:
                      profileColor,
                  },
                ]}
              >
                COMING SOON
              </Text>
            </View>
          </View>
          </>}

          <Text
            style={
              styles.footer
            }
          >
            YOUR MUSIC. YOUR PEOPLE.
            RIGHT NOW.
          </Text>
        </ScrollView>

        <BottomNav editorial
          active="profile"
        />
      </View>
    </SafeAreaView>
  );
}

const styles =
  StyleSheet.create({
    ownerCounts: { flexDirection: 'row', gap: 18, marginTop: 8 },
    countAction: { minHeight: 44, justifyContent: 'center' },
    ownerCount: { fontSize: 13, color: '#645F55' },
    ownerCountNumber: { color: '#25241F', fontWeight: '600' },
    shareWorld: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
    shareWorldText: { color: '#345847', fontSize: 13, fontWeight: '600' },
    screen: {
      flex: 1,
      backgroundColor:
        '#F4F1EB',
    },

    page: {
      flex: 1,
    },

    loadingScreen: {
      flex: 1,
      backgroundColor:
        '#F4F1EB',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    loadingText: {
      color: '#645F55',
      fontSize: 12,
      marginTop: 14,
    },

    content: {
      paddingHorizontal: 22,
      paddingBottom: 45,
    },

    header: {
      minHeight: 66,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    brand: {
      flexDirection: 'row',
      alignItems: 'center',
    },

    logo: {
      color: '#25241F',
      fontSize: 26,
      fontWeight: '600',
      letterSpacing: -0.8,
    },

    brandDot: {
      width: 7,
      height: 7,
      borderRadius: 4,
      marginLeft: 7,
    },

    signOut: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    identityCard: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 22,
      overflow: 'hidden',
      backgroundColor:
        '#FAF8F3',
      marginBottom: 15,
    },

    headerImageArea: {
      height: 168,
      backgroundColor:
        '#EAE5DB',
    },

    headerImage: {
      width: '100%',
      height: '100%',
    },

    headerPlaceholder: {
      flex: 1,
      borderBottomWidth: 1,
      overflow: 'hidden',
    },

    headerGlow: {
      position: 'absolute',
      width: 260,
      height: 260,
      borderRadius: 130,
      top: -100,
      right: -40,
    },

    identityBody: {
      paddingHorizontal: 18,
      paddingBottom: 23,
    },

    avatarRing: {
      width: 94,
      height: 94,
      borderRadius: 47,
      borderWidth: 3,
      padding: 3,
      backgroundColor:
        '#F4F1EB',
      marginTop: -45,
      marginBottom: 14,
    },

    avatarImage: {
      width: '100%',
      height: '100%',
      borderRadius: 41,
      backgroundColor:
        '#E4DED3',
    },

    avatarPlaceholder: {
      flex: 1,
      borderRadius: 41,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    avatarText: {
      color: '#25241F',
      fontSize: 33,
      fontWeight: '600',
    },

    editButton: {
      backgroundColor: '#25241F',
      position: 'absolute',
      right: 18,
      top: 13,
      height: 36,
      paddingHorizontal: 15,
      borderRadius: 100,
      borderWidth: 1,
      borderColor: '#D8D1C5',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    editButtonText: {
      color: '#FFFFFF',
      fontSize: 13,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    name: {
      color: '#25241F',
      fontSize: 29,
      fontWeight: '600',
      letterSpacing: -0.8,
    },

    username: {
      color: '#645F55',
      fontSize: 12,
      marginTop: 4,
    },

    city: {
      color: '#645F55',
      fontSize: 11,
      marginTop: 6,
    },

    bio: {
      color: '#25241F',
      fontSize: 13,
      lineHeight: 19,
      marginTop: 15,
      maxWidth: 310,
    },

    onlineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 16,
    },

    onlineDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      marginRight: 7,
    },

    onlineText: {
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    section: {
      borderTopWidth: 1,
      borderTopColor:
        '#D8D1C5',
      paddingTop: 31,
      paddingBottom: 37,
    },

    sectionHeadingRow: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent:
        'space-between',
      marginBottom: 21,
    },

    eyebrow: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginBottom: 7,
    },

    sectionTitle: {
      color: '#25241F',
      fontSize: 26,
      fontWeight: '600',
      letterSpacing: -0.7,
      marginBottom: 21,
    },

    sectionTitleNoMargin: {
      color: '#25241F',
      fontSize: 26,
      fontWeight: '600',
      letterSpacing: -0.7,
    },

    connectionDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor:
        '#333333',
      marginBottom: 5,
    },

    currentCard: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 18,
      padding: 12,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor:
        '#FAF8F3',
    },

    currentArtwork: {
      width: 72,
      height: 72,
      borderRadius: 9,
      backgroundColor:
        '#E4DED3',
    },

    currentArtworkPlaceholder: {
      width: 72,
      height: 72,
      borderRadius: 9,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    musicNote: {
      color: '#645F55',
      fontSize: 25,
    },

    currentInfo: {
      flex: 1,
      marginLeft: 13,
      minWidth: 0,
    },

    currentSong: {
      color: '#25241F',
      fontSize: 15,
      fontWeight: '600',
      lineHeight: 19,
    },

    currentArtist: {
      color: '#645F55',
      fontSize: 11,
      marginTop: 5,
    },

    livePill: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderRadius: 100,
      paddingHorizontal: 9,
      paddingVertical: 6,
      marginLeft: 8,
    },

    livePillDot: {
      width: 5,
      height: 5,
      borderRadius: 3,
      marginRight: 5,
    },

    livePillText: {
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    miniLabel: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginBottom: 14,
    },

    rotationLabel: {
      marginTop: 27,
    },

    artistRow: {
      paddingRight: 10,
    },

    artistItem: {
      width: 82,
      marginRight: 14,
      alignItems: 'center',
    },

    artistArtwork: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor:
        '#E4DED3',
      marginBottom: 9,
    },

    artistPlaceholder: {
      width: 72,
      height: 72,
      borderRadius: 36,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
      marginBottom: 9,
    },

    artistInitial: {
      color: '#25241F',
      fontSize: 22,
      fontWeight: '600',
    },

    artistName: {
      color: '#25241F',
      fontSize: 10,
      fontWeight: '700',
      textAlign: 'center',
      lineHeight: 14,
    },

    trackList: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 17,
      paddingHorizontal: 14,
      overflow: 'hidden',
    },

    trackRow: {
      minHeight: 68,
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
    },

    trackBorder: {
      borderBottomWidth: 1,
      borderBottomColor:
        '#D8D1C5',
    },

    trackArtwork: {
      width: 47,
      height: 47,
      borderRadius: 6,
      backgroundColor:
        '#E4DED3',
      marginRight: 12,
    },

    trackArtworkPlaceholder: {
      width: 47,
      height: 47,
      borderRadius: 6,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
      marginRight: 12,
    },

    trackNote: {
      color: '#645F55',
      fontSize: 17,
    },

    trackInfo: {
      flex: 1,
      minWidth: 0,
    },

    trackName: {
      color: '#25241F',
      fontSize: 13,
      fontWeight: '600',
    },

    trackArtist: {
      color: '#645F55',
      fontSize: 11,
      marginTop: 4,
    },

    status: {
      color: '#645F55',
      fontSize: 10,
      lineHeight: 16,
      textAlign: 'center',
      marginTop: 19,
    },

    musicRefreshButton: {
      minHeight: 46,
      borderWidth: 1,
      borderRadius: 100,
      marginTop: 17,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    musicRefreshText: {
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    musicRefreshArrow: {
      fontSize: 18,
      fontWeight: '600',
    },

    sectionCount: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      paddingBottom: 5,
    },

    emptyCard: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 17,
      padding: 18,
      backgroundColor:
        '#FAF8F3',
    },

    emptyText: {
      color: '#645F55',
      fontSize: 12,
      lineHeight: 18,
    },

    showRow: {
      paddingRight: 10,
    },

    showCard: {
      width: 220,
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 17,
      overflow: 'hidden',
      backgroundColor:
        '#FAF8F3',
      marginRight: 12,
    },

    showArtwork: {
      width: '100%',
      height: 118,
      backgroundColor:
        '#E4DED3',
    },

    showArtworkPlaceholder: {
      width: '100%',
      height: 118,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    showInfo: {
      padding: 13,
    },

    showDate: {
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginBottom: 6,
    },

    showArtist: {
      color: '#25241F',
      fontSize: 15,
      fontWeight: '600',
    },

    showVenue: {
      color: '#645F55',
      fontSize: 10,
      marginTop: 5,
    },

    addText: {
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      paddingBottom: 5,
    },

    postList: {
      gap: 11,
    },

    postCard: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 17,
      padding: 15,
      backgroundColor:
        '#FAF8F3',
    },

    postTop: {
      flexDirection: 'row',
      justifyContent:
        'space-between',
      alignItems: 'center',
      marginBottom: 11,
    },

    postTime: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
    },

    postArrow: {
      color: '#645F55',
      fontSize: 15,
    },

    postBody: {
      color: '#25241F',
      fontSize: 15,
      lineHeight: 21,
      marginBottom: 14,
    },

    postMusic: {
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor:
        '#D8D1C5',
      paddingTop: 12,
    },

    postArtwork: {
      width: 47,
      height: 47,
      borderRadius: 6,
      backgroundColor:
        '#E4DED3',
      marginRight: 11,
    },

    postArtworkPlaceholder: {
      width: 47,
      height: 47,
      borderRadius: 6,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
      marginRight: 11,
    },

    postMusicInfo: {
      flex: 1,
      minWidth: 0,
    },

    postSong: {
      color: '#25241F',
      fontSize: 12,
      fontWeight: '600',
    },

    postArtist: {
      color: '#645F55',
      fontSize: 10,
      marginTop: 4,
    },

    comingCard: {
      minHeight: 88,
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 17,
      backgroundColor:
        '#FAF8F3',
      flexDirection: 'row',
      alignItems: 'center',
      padding: 14,
    },

    comingIcon: {
      width: 50,
      height: 50,
      borderRadius: 13,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent:
        'center',
      marginRight: 13,
    },

    comingStars: {
      fontSize: 21,
    },

    comingInfo: {
      flex: 1,
    },

    comingTitle: {
      color: '#25241F',
      fontSize: 12,
      fontWeight: '600',
    },

    comingText: {
      color: '#645F55',
      fontSize: 10,
      lineHeight: 15,
      marginTop: 4,
    },

    comingSoon: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginLeft: 8,
    },

    eraSection: {
      borderTopWidth: 1,
      borderTopColor:
        '#D8D1C5',
      paddingTop: 31,
      paddingBottom: 37,
    },

    eraTitle: {
      color: '#25241F',
      fontSize: 24,
      lineHeight: 29,
      fontWeight: '600',
      letterSpacing: -0.6,
      maxWidth: 300,
    },

    eraCopy: {
      color: '#645F55',
      fontSize: 12,
      lineHeight: 18,
      marginTop: 9,
      maxWidth: 315,
    },

    eraCard: {
      minHeight: 76,
      borderWidth: 1,
      borderRadius: 17,
      marginTop: 20,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      backgroundColor:
        '#FAF8F3',
    },

    eraSeason: {
      color: '#25241F',
      fontSize: 13,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    eraComing: {
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    labButton: {
      minHeight: 64,
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 16,
      justifyContent:
        'center',
      paddingHorizontal: 17,
    },

    labEyebrow: {
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginBottom: 5,
    },

    labText: {
      color: '#25241F',
      fontSize: 12,
      fontWeight: '600',
    },

    pressed: {
      opacity: 0.7,
    },

    footer: {
      color: '#645F55',
      textAlign: 'center',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginTop: 43,
    },
  });