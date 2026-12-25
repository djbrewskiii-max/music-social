import {
  router,
  useLocalSearchParams,
} from 'expo-router';
import {
  useEffect,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '../supabase';
import CoreFourSection from '../components/CoreFourSection';
import UnifiedRotation from '../components/UnifiedRotation';
import { WorldTabs, WorldCollections, type WorldTab } from '../components/WorldSections';
import ConvergencePreview, { CONVERGENCE_PREVIEW } from '../components/ConvergencePreview';
import { useWorldLayout } from '../use-world-layout';
import { visibleModules, type ModuleId } from '../world-layout';

type Profile = {
  user_id: string | null;
  display_name: string | null;
  username: string | null;
  city: string | null;
  bio: string | null;
  avatar_url: string | null;
  header_url: string | null;
};

type TopArtist = {
  name: string;
  count?: number;
  artworkUrl?: string;
};

type TopSong = {
  id: string;
  song: string;
  artist: string;
  count?: number;
  artworkUrl?: string;
};

type MusicTrack = {
  id: string;
  song: string;
  artist: string;
  artworkUrl?: string;
};

type MusicDNARow = {
  user_id: string;
  top_artists: TopArtist[] | null;
  top_songs: TopSong[] | null;
  recent_tracks: MusicTrack[] | null;
};

type PresenceRow = {
  user_id: string;
  song_title: string | null;
  artist_name: string | null;
  artwork_url: string | null;
  apple_music_id: string | null;
  last_active_at: string | null;
  is_playing: boolean | null;
  last_verified_playing_at: string | null;
};

type PostRow = {
  id: string;
  created_at: string;
  user_id: string;
  body: string | null;
  song_title: string;
  artist_name: string;
  album_name: string | null;
  artwork_url: string | null;
  apple_music_id: string | null;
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

type SharedArtist = {
  name: string;
  artworkUrl: string;
};

type SharedTrack = {
  id: string;
  song: string;
  artist: string;
  artworkUrl: string;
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

const trackKey = (
  track: {
    song: string;
    artist: string;
  }
) =>
  `${normalize(
    track.artist
  )}::${normalize(
    track.song
  )}`;

export default function ProfileScreen() {
  const [worldTab, setWorldTab] = useState<WorldTab>('World');
  const { userId } =
    useLocalSearchParams<{
      userId?: string;
    }>();
  const worldLayout = useWorldLayout(typeof userId === 'string' ? userId : null);

  const [viewerId, setViewerId] = useState<string | null>(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [blockedByOther, setBlockedByOther] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [relationshipBusy, setRelationshipBusy] = useState(false);

  const [
    profile,
    setProfile,
  ] =
    useState<Profile | null>(
      null
    );

  const [
    theirDNA,
    setTheirDNA,
  ] =
    useState<MusicDNARow | null>(
      null
    );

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
    sharedArtists,
    setSharedArtists,
  ] =
    useState<SharedArtist[]>([]);

  const [
    sharedTracks,
    setSharedTracks,
  ] =
    useState<SharedTrack[]>([]);

  const [
    musicDataAvailable,
    setMusicDataAvailable,
  ] =
    useState(false);

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  useEffect(() => {
    setWorldTab('World');
    loadProfile();
  }, [userId]);

  const loadProfile =
    async () => {
      setLoading(true);

      try {
        if (!userId) {
          setProfile(null);
          return;
        }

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

        setViewerId(user.id);

        const [
          profileResult,
          myDNAResult,
          theirDNAResult,
          presenceResult,
          postsResult,
          attendanceResult,
        ] =
          await Promise.all([
            supabase
              .from('profiles')
              .select(
                'user_id, display_name, username, city, bio, avatar_url, header_url'
              )
              .eq(
                'user_id',
                userId
              )
              .maybeSingle(),

            supabase
              .from(
                'music_dna'
              )
              .select(
                'user_id, top_artists, top_songs, recent_tracks'
              )
              .eq(
                'user_id',
                user.id
              )
              .maybeSingle(),

            supabase
              .from(
                'music_dna'
              )
              .select(
                'user_id, top_artists, top_songs, recent_tracks'
              )
              .eq(
                'user_id',
                userId
              )
              .maybeSingle(),

            supabase
              .from(
                'listening_presence'
              )
              .select(
                'user_id, song_title, artist_name, artwork_url, apple_music_id, last_active_at, is_playing, last_verified_playing_at'
              )
              .eq(
                'user_id',
                userId
              )
              .maybeSingle(),

            supabase
              .from('posts')
              .select(
                'id, created_at, user_id, body, song_title, artist_name, album_name, artwork_url, apple_music_id, photo_url, music_items'
              )
              .eq(
                'user_id',
                userId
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
                userId
              )
              .eq(
                'status',
                'going'
              ),
          ]);

        if (
          profileResult.error
        ) {
          console.log(
            'Profile error:',
            profileResult.error
              .message
          );

          setProfile(null);
          return;
        }

        setProfile(
          profileResult.data
        );

        await refreshRelationships(user.id, userId);

        if (
          presenceResult.error
        ) {
          console.log(
            'Profile presence error:',
            presenceResult.error
              .message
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
            'Profile posts error:',
            postsResult.error
              .message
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
            'Profile attendance error:',
            attendanceResult.error
              .message
          );
        }

        const attendanceRows =
          (attendanceResult.data ||
            []) as AttendanceRow[];

        const showRows:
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
              showRows.push(
                concert
              );
            }
          }
        );

        showRows.sort(
          (a, b) =>
            new Date(
              a.starts_at
            ).getTime() -
            new Date(
              b.starts_at
            ).getTime()
        );

        setShows(showRows);

        if (
          theirDNAResult.error
        ) {
          console.log(
            'Their Music DNA error:',
            theirDNAResult.error
              .message
          );
        }

        const loadedTheirDNA =
          (theirDNAResult.data as MusicDNARow) ||
          null;

        setTheirDNA(
          loadedTheirDNA
        );

        if (
          myDNAResult.error
        ) {
          console.log(
            'My Music DNA error:',
            myDNAResult.error
              .message
          );
        }

        const loadedMyDNA =
          (myDNAResult.data as MusicDNARow) ||
          null;

        if (
          !loadedMyDNA ||
          !loadedTheirDNA
        ) {
          setMusicDataAvailable(
            false
          );

          setSharedArtists(
            []
          );

          setSharedTracks(
            []
          );

          return;
        }

        const myArtists =
          Array.isArray(
            loadedMyDNA.top_artists
          )
            ? loadedMyDNA.top_artists
            : [];

        const theirArtists =
          Array.isArray(
            loadedTheirDNA.top_artists
          )
            ? loadedTheirDNA.top_artists
            : [];

        const myRecent =
          Array.isArray(
            loadedMyDNA.recent_tracks
          )
            ? loadedMyDNA.recent_tracks
            : [];

        const theirRecent =
          Array.isArray(
            loadedTheirDNA.recent_tracks
          )
            ? loadedTheirDNA.recent_tracks
            : [];

        const myArtistNames =
          new Set(
            myArtists.map(
              (artist) =>
                normalize(
                  artist.name
                )
            )
          );

        const artistMatches =
          theirArtists
            .filter(
              (artist) =>
                myArtistNames.has(
                  normalize(
                    artist.name
                  )
                )
            )
            .filter(
              (
                artist,
                index,
                array
              ) =>
                array.findIndex(
                  (
                    candidate
                  ) =>
                    normalize(
                      candidate.name
                    ) ===
                    normalize(
                      artist.name
                    )
                ) === index
            )
            .map(
              (artist) => ({
                name:
                  artist.name,

                artworkUrl:
                  artist.artworkUrl ||
                  '',
              })
            )
            .slice(0, 5);

        const myTrackKeys =
          new Set(
            myRecent.map(
              trackKey
            )
          );

        const trackMatches =
          theirRecent
            .filter(
              (track) =>
                myTrackKeys.has(
                  trackKey(
                    track
                  )
                )
            )
            .filter(
              (
                track,
                index,
                array
              ) =>
                array.findIndex(
                  (
                    candidate
                  ) =>
                    trackKey(
                      candidate
                    ) ===
                    trackKey(
                      track
                    )
                ) === index
            )
            .map(
              (track) => ({
                id:
                  track.id,

                song:
                  track.song,

                artist:
                  track.artist,

                artworkUrl:
                  track.artworkUrl ||
                  '',
              })
            )
            .slice(0, 5);

        setSharedArtists(
          artistMatches
        );

        setSharedTracks(
          trackMatches
        );

        setMusicDataAvailable(
          true
        );
      } catch (error) {
        console.log(
          'Profile load error:',
          error
        );

        setProfile(null);
      } finally {
        setLoading(false);
      }
    };


  const refreshRelationships = async (me: string, them: string) => {
    const [followers, following, myFollow, myMute, myBlock, theirBlock] = await Promise.all([
      supabase.from('user_follows').select('follower_id', { count: 'exact', head: true }).eq('following_id', them),
      supabase.from('user_follows').select('following_id', { count: 'exact', head: true }).eq('follower_id', them),
      supabase.from('user_follows').select('follower_id').eq('follower_id', me).eq('following_id', them).maybeSingle(),
      supabase.from('user_mutes').select('muter_id').eq('muter_id', me).eq('muted_id', them).maybeSingle(),
      supabase.from('user_blocks').select('blocker_id').eq('blocker_id', me).eq('blocked_id', them).maybeSingle(),
      supabase.from('user_blocks').select('blocker_id').eq('blocker_id', them).eq('blocked_id', me).maybeSingle(),
    ]);
    for (const result of [followers, following, myFollow, myMute, myBlock, theirBlock]) {
      if (result.error) console.log('Social relationship load:', result.error.message);
    }
    setFollowerCount(followers.count ?? 0);
    setFollowingCount(following.count ?? 0);
    setIsFollowing(!!myFollow.data);
    setIsMuted(!!myMute.data);
    setIsBlocked(!!myBlock.data);
    // The current block RLS only exposes your own blocks; this may be unknown.
    setBlockedByOther(!!theirBlock.data);
  };

  const changeRelationship = async (kind: 'follow' | 'mute' | 'block') => {
    if (!viewerId || !userId || viewerId === userId || relationshipBusy) return;
    const table = kind === 'follow' ? 'user_follows' : kind === 'mute' ? 'user_mutes' : 'user_blocks';
    const source = kind === 'follow' ? 'follower_id' : kind === 'mute' ? 'muter_id' : 'blocker_id';
    const target = kind === 'follow' ? 'following_id' : kind === 'mute' ? 'muted_id' : 'blocked_id';
    const active = kind === 'follow' ? isFollowing : kind === 'mute' ? isMuted : isBlocked;
    setRelationshipBusy(true);
    try {
      const result = active
        ? await supabase.from(table).delete().eq(source, viewerId).eq(target, userId)
        : await (supabase.from(table) as any).insert({ [source]: viewerId, [target]: userId });
      if (result.error) throw result.error;
      await refreshRelationships(viewerId, userId);
    } catch (error: any) {
      Alert.alert('Could not update', error?.message || 'Please try again.');
    } finally {
      setRelationshipBusy(false);
    }
  };

  const confirmBlock = () => {
    if (isBlocked) {
      Alert.alert('Unblock this user?', 'They may be able to follow or contact you again.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Unblock', onPress: () => changeRelationship('block') },
      ]);
    } else {
      Alert.alert('Block this user?', 'This removes follows between you. Their content and messages will need to be filtered throughout NOW as we finish the safety system.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Block', style: 'destructive', onPress: () => changeRelationship('block') },
      ]);
    }
  };

  const showMoreOptions = () => {
    Alert.alert('Profile options', undefined, [
      { text: isMuted ? 'Unmute' : 'Mute', onPress: () => changeRelationship('mute') },
      { text: isBlocked ? 'Unblock' : 'Block', onPress: confirmBlock, style: isBlocked ? 'default' : 'destructive' },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const openChat = (
    song?: string,
    artist?: string
  ) => {
    if (!profile?.user_id || isBlocked || blockedByOther) {
      return;
    }

    router.push({
      pathname: '/chat',

      params: {
        userId:
          profile.user_id,

        name:
          profile.display_name ||
          'Listener',

        ...(song
          ? { song }
          : {}),

        ...(artist
          ? { artist }
          : {}),
      },
    });
  };

  const openAppleMusic =
    async (
      song: string,
      artist: string,
      appleMusicId?: string | null
    ) => {
      try {
        if (appleMusicId) {
          try {
            await Linking.openURL(
              `https://music.apple.com/us/song/${encodeURIComponent(
                appleMusicId
              )}`
            );

            return;
          } catch (error) {
            console.log(
              'Direct Apple Music URL failed:',
              error
            );
          }
        }

        const search =
          encodeURIComponent(
            `${song} ${artist}`
          );

        await Linking.openURL(
          `https://music.apple.com/us/search?term=${search}`
        );
      } catch (error) {
        console.log(
          'Apple Music open error:',
          error
        );
      }
    };

  const openPost = (
    postId: string
  ) => {
    router.push({
      pathname: '/post',
      params: {
        postId,
      },
    });
  };

  const openConcert = (
    concert: ConcertRow
  ) => {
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
          startsAt
            .toLocaleDateString(
              'en-US',
              {
                month:
                  'short',
                day:
                  'numeric',
              }
            )
            .toUpperCase(),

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
        difference /
          60000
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
  ) => {
    const date =
      new Date(value);

    return date
      .toLocaleDateString(
        'en-US',
        {
          month: 'short',
          day: 'numeric',
        }
      )
      .toUpperCase();
  };

  const topArtists =
    Array.isArray(
      theirDNA?.top_artists
    )
      ? theirDNA!.top_artists.slice(
          0,
          5
        )
      : [];

  const topSongs =
    Array.isArray(
      theirDNA?.top_songs
    )
      ? theirDNA!.top_songs.slice(
          0,
          5
        )
      : [];

  const recentTracks =
    Array.isArray(
      theirDNA?.recent_tracks
    )
      ? theirDNA!.recent_tracks.slice(
          0,
          5
        )
      : [];

  const rotationTracks =
    topSongs.length > 0
      ? topSongs
      : recentTracks;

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

  const sharedCount =
    sharedArtists.length +
    sharedTracks.length;

  const initial =
    profile?.display_name
      ?.trim()
      .charAt(0)
      .toUpperCase() ||
    '?';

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
      </SafeAreaView>
    );
  }

  if (!profile) {
    return (
      <SafeAreaView
        style={styles.screen}
      >
        <View
          style={
            styles.errorScreen
          }
        >
          <Text
            style={
              styles.errorTitle
            }
          >
            Profile not found.
          </Text>

          <Pressable
            onPress={() =>
              router.back()
            }
          >
            <Text
              style={
                styles.errorBack
              }
            >
              ← Go back
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={styles.screen}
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
          <Pressable
            onPress={() =>
              router.back()
            }
            hitSlop={12}
          >
            <Text
              style={
                styles.back
              }
            >
              ←
            </Text>
          </Pressable>

          <Text
            style={
              styles.logo
            }
          >
            ovrlee.
          </Text>

          <Pressable onPress={showMoreOptions} hitSlop={15} disabled={relationshipBusy || viewerId === userId}>
            <Text style={styles.more}>•••</Text>
          </Pressable>
        </View>

        <View
          style={
            styles.profile
          }
        >
          {profile.header_url ? (
            <Image source={{ uri: profile.header_url }} style={styles.profileHeaderImage} />
          ) : null}
          <View style={styles.avatar}>
            {profile.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.profileAvatarImage} />
            ) : (
              <Text style={styles.avatarText}>{initial}</Text>
            )}
          </View>

          <Text
            style={
              styles.name
            }
          >
            {profile.display_name ||
              'Listener'}
          </Text>

          <Text
            style={
              styles.username
            }
          >
            @
            {profile.username ||
              'nowuser'}
          </Text>

          {!!profile.city && (
            <Text
              style={
                styles.city
              }
            >
              {profile.city}
            </Text>
          )}

          {onNow && (
            <View
              style={
                styles.onlinePill
              }
            >
              <View
                style={
                  styles.onlineDot
                }
              />

              <Text
                style={
                  styles.onlineText
                }
              >
                {listeningNow
                  ? 'LISTENING NOW'
                  : 'ON NOW'}
              </Text>
            </View>
          )}

          {!!profile.bio && <Text style={styles.profileBio}>{profile.bio}</Text>}
          <View style={styles.socialCounts}>
            <Pressable onPress={() => router.push({ pathname: '/follows', params: { userId, tab: 'followers', name: profile.display_name || 'Listener' } })} hitSlop={10}>
              <Text style={styles.socialCountText}><Text style={styles.socialCountNumber}>{followerCount}</Text> followers</Text>
            </Pressable>
            <Pressable onPress={() => router.push({ pathname: '/follows', params: { userId, tab: 'following', name: profile.display_name || 'Listener' } })} hitSlop={10}>
              <Text style={styles.socialCountText}><Text style={styles.socialCountNumber}>{followingCount}</Text> following</Text>
            </Pressable>
          </View>
          {viewerId !== userId && (
            <Pressable
              style={[styles.followButton, isFollowing && styles.followingButton]}
              disabled={relationshipBusy || isBlocked || blockedByOther}
              onPress={() => changeRelationship('follow')}
            >
              <Text style={[styles.followButtonText, isFollowing && styles.followingButtonText]}>
                {isBlocked ? 'Blocked' : blockedByOther ? 'Unavailable' : isFollowing ? 'Following ✓' : 'Follow'}
              </Text>
            </Pressable>
          )}
          {!isBlocked && !blockedByOther && viewerId !== userId && <Pressable
            style={({
              pressed,
            }) => [
              styles.messageButton,

              pressed &&
                styles.buttonPressed,
            ]}
            onPress={() =>
              openChat()
            }
          >
            <Text
              style={
                styles.messageButtonText
              }
            >
              Message{' '}
              {profile.display_name ||
                'Listener'}
            </Text>

            <Text
              style={
                styles.messageArrow
              }
            >
              →
            </Text>
          </Pressable>}
          {isBlocked && <Text style={styles.blockNotice}>You've blocked this account.</Text>}
        </View>

        {!isBlocked && !blockedByOther && <>
          {CONVERGENCE_PREVIEW && worldTab === 'World' && <ConvergencePreview />}
          <WorldTabs active={worldTab} onChange={setWorldTab} />
          {((worldTab === 'World' ? visibleModules(worldLayout.layout) : worldTab === 'Posts' ? ['posts'] : worldTab === 'Collections' ? ['collections'] : []) as ModuleId[]).map(module => <View key={module}>
            {module === 'core' && <>
<CoreFourSection userId={typeof userId === 'string' ? userId : null} />
            </>}
            {module === 'rotation' && <>
<View
          style={
            styles.section
          }
        >
          <View
            style={
              styles.sectionHeader
            }
          >
            <View>
              <Text
                style={
                  styles.sectionEyebrow
                }
              >
                THEIR SOUND
              </Text>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                In rotation.
              </Text>
            </View>
          </View>

          {topArtists.length >
          0 ? (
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
                {topArtists.map(
                  (
                    artist,
                    index
                  ) => {
                    const artistInitial =
                      artist.name
                        .trim()
                        .charAt(
                          0
                        )
                        .toUpperCase() ||
                      '?';

                    return (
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
                              {
                                artistInitial
                              }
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
                    );
                  }
                )}
              </ScrollView>
            </>
          ) : (
            <View
              style={
                styles.emptySection
              }
            >
              <Text
                style={
                  styles.emptySectionText
                }
              >
                Their rotation is still
                taking shape.
              </Text>
            </View>
          )}

          <UnifiedRotation userId={typeof userId === 'string' ? userId : null} fallbackTracks={rotationTracks} hideHeading />
                  </View>
            </>}
            {module === 'collections' && <WorldCollections posts={posts} onOpen={openPost} preview={worldTab === 'World'} onViewAll={() => setWorldTab('Collections')} />}
            {module === 'posts' && <>
        <View
          style={
            styles.section
          }
        >
          <View
            style={
              styles.sectionHeader
            }
          >
            <View>
              <Text
                style={
                  styles.sectionEyebrow
                }
              >
                FROM{' '}
                {(
                  profile.display_name ||
                  'THEM'
                ).toUpperCase()}
              </Text>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                On NOW.
              </Text>
            </View>
          </View>


          {posts.length ===
          0 ? (
            <View
              style={
                styles.emptySection
              }
            >
              <Text
                style={
                  styles.emptySectionText
                }
              >
                They haven't posted
                anything yet.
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
                        styles.cardPressed,
                    ]}
                    onPress={() =>
                      openPost(
                        post.id
                      )
                    }
                  >
                    <View
                      style={
                        styles.postMeta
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

                    {!!post.photo_url && <Image source={{ uri: post.photo_url }} style={{ width: '100%', aspectRatio: 1.6, borderRadius: 12, marginBottom: 12 }} resizeMode="cover" />}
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
                              styles.postNote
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
          {worldTab === 'World' && <>
        <View
          style={
            styles.section
          }
        >
          <View
            style={
              styles.sectionHeader
            }
          >
            <View>
              <Text
                style={
                  styles.sectionEyebrow
                }
              >
                YOU TWO
              </Text>

              <Text
                style={
                  styles.sectionTitle
                }
              >
                {sharedCount >
                0
                  ? 'There’s overlap.'
                  : 'Different lanes.'}
              </Text>
            </View>

            {musicDataAvailable && (
              <View
                style={
                  styles.sharedCount
                }
              >
                <Text
                  style={
                    styles.sharedCountNumber
                  }
                >
                  {
                    sharedCount
                  }
                </Text>

                <Text
                  style={
                    styles.sharedCountLabel
                  }
                >
                  SHARED
                </Text>
              </View>
            )}
          </View>

          {!musicDataAvailable ? (
            <View
              style={
                styles.emptySection
              }
            >
              <Text
                style={
                  styles.emptySectionTitle
                }
              >
                Still learning.
              </Text>

              <Text
                style={
                  styles.emptySectionText
                }
              >
                Once both of you have
                enough listening data,
                NOW can show what
                connects your taste.
              </Text>
            </View>
          ) : sharedCount ===
            0 ? (
            <View
              style={
                styles.overlapCard
              }
            >
              <Text
                style={
                  styles.overlapCopy
                }
              >
                Nothing is overlapping
                right now. That can
                change as both of your
                rotations move.
              </Text>
            </View>
          ) : (
            <View
              style={
                styles.overlapCard
              }
            >
              {sharedArtists.length >
                0 && (
                <View
                  style={
                    styles.overlapBlock
                  }
                >
                  <Text
                    style={
                      styles.overlapLabel
                    }
                  >
                    YOU BOTH LISTEN TO
                  </Text>

                  <View
                    style={
                      styles.sharedArtistWrap
                    }
                  >
                    {sharedArtists.map(
                      (
                        artist
                      ) => (
                        <View
                          key={
                            artist.name
                          }
                          style={
                            styles.sharedArtistPill
                          }
                        >
                          <Text
                            style={
                              styles.sharedArtistText
                            }
                          >
                            {
                              artist.name
                            }
                          </Text>
                        </View>
                      )
                    )}
                  </View>
                </View>
              )}

              {sharedTracks.length >
                0 && (
                <View
                  style={[
                    styles.overlapBlock,

                    sharedArtists.length >
                      0 &&
                      styles.overlapBlockBorder,
                  ]}
                >
                  <Text
                    style={
                      styles.overlapLabel
                    }
                  >
                    IN BOTH ROTATIONS
                  </Text>

                  {sharedTracks
                    .slice(0, 3)
                    .map(
                      (
                        track,
                        index
                      ) => (
                        <Pressable
                          key={`${track.id}-${index}`}
                          style={
                            styles.sharedTrack
                          }
                          onPress={() =>
                            openAppleMusic(
                              track.song,
                              track.artist,
                              track.id
                            )
                          }
                        >
                          {track.artworkUrl ? (
                            <Image
                              source={{
                                uri:
                                  track.artworkUrl,
                              }}
                              style={
                                styles.sharedTrackArtwork
                              }
                            />
                          ) : (
                            <View
                              style={
                                styles.sharedTrackPlaceholder
                              }
                            >
                              <Text
                                style={
                                  styles.sharedTrackNote
                                }
                              >
                                ♪
                              </Text>
                            </View>
                          )}

                          <View
                            style={
                              styles.sharedTrackInfo
                            }
                          >
                            <Text
                              style={
                                styles.sharedTrackName
                              }
                              numberOfLines={
                                1
                              }
                            >
                              {
                                track.song
                              }
                            </Text>

                            <Text
                              style={
                                styles.sharedTrackArtist
                              }
                              numberOfLines={
                                1
                              }
                            >
                              {
                                track.artist
                              }
                            </Text>
                          </View>

                          <Text
                            style={
                              styles.bothLabel
                            }
                          >
                            BOTH
                          </Text>
                        </Pressable>
                      )
                    )}
                </View>
              )}

              <Pressable
                style={({
                  pressed,
                }) => [
                  styles.overlapMessageButton,

                  pressed &&
                    styles.buttonPressed,
                ]}
                onPress={() => {
                  const track =
                    sharedTracks[0];

                  openChat(
                    track?.song,
                    track?.artist
                  );
                }}
              >
                <Text
                  style={
                    styles.overlapMessageText
                  }
                >
                  SAY SOMETHING
                </Text>

                <Text
                  style={
                    styles.overlapMessageArrow
                  }
                >
                  →
                </Text>
              </Pressable>
            </View>
          )}
        </View>
          </>}
          {worldTab === 'Activity' && <>
        {!isBlocked && !blockedByOther && hasPresenceSong && (
          <View
            style={
              styles.nowSection
            }
          >
            <View
              style={
                styles.sectionHeader
              }
            >
              <View>
                <Text
                  style={[
                    styles.sectionEyebrow,

                    listeningNow &&
                      styles.liveEyebrow,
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
                  {listeningNow ? 'Right now.' : 'Last Played'}
                </Text>
              </View>

              {listeningNow && (
                <View
                  style={
                    styles.liveIndicator
                  }
                >
                  <View
                    style={
                      styles.liveDot
                    }
                  />

                  <Text
                    style={
                      styles.liveText
                    }
                  >
                    LIVE
                  </Text>
                </View>
              )}
            </View>

            <Pressable
              style={({
                pressed,
              }) => [
                styles.heroMusicCard,

                pressed &&
                  styles.cardPressed,
              ]}
              onPress={() =>
                openAppleMusic(
                  presence!
                    .song_title!,
                  presence!
                    .artist_name!,
                  presence!
                    .apple_music_id
                )
              }
            >
              {presence?.artwork_url ? (
                <Image
                  source={{
                    uri:
                      presence.artwork_url,
                  }}
                  style={
                    styles.heroArtwork
                  }
                />
              ) : (
                <View
                  style={
                    styles.heroArtworkPlaceholder
                  }
                >
                  <Text
                    style={
                      styles.heroNote
                    }
                  >
                    ♪
                  </Text>
                </View>
              )}

              <View
                style={
                  styles.heroMusicInfo
                }
              >
                <Text
                  style={
                    styles.heroSong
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
                    styles.heroArtist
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

                <Text
                  style={
                    styles.listenLabel
                  }
                >
                  OPEN IN APPLE MUSIC
                </Text>
              </View>

              <View
                style={
                  styles.playCircle
                }
              >
                <Text
                  style={
                    styles.playIcon
                  }
                >
                  ▶
                </Text>
              </View>
            </Pressable>
          </View>
        )}
        <View
          style={
            styles.section
          }
        >
          <View
            style={
              styles.sectionHeader
            }
          >
            <View>
              <Text
                style={
                  styles.sectionEyebrow
                }
              >
                LIVE
              </Text>

              <Text
                style={
                  styles.sectionTitle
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
                styles.emptySection
              }
            >
              <Text
                style={
                  styles.emptySectionText
                }
              >
                No upcoming shows on
                their profile yet.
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
                (concert) => (
                  <Pressable
                    key={
                      concert.id
                    }
                    style={({
                      pressed,
                    }) => [
                      styles.showCard,

                      pressed &&
                        styles.cardPressed,
                    ]}
                    onPress={() =>
                      openConcert(
                        concert
                      )
                    }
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
                            styles.showNote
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
                        style={
                          styles.showDate
                        }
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

                      <Text
                        style={
                          styles.showLocation
                        }
                        numberOfLines={
                          1
                        }
                      >
                        {[
                          concert.city,
                          concert.region,
                        ]
                          .filter(
                            Boolean
                          )
                          .join(
                            ', '
                          )}
                      </Text>
                    </View>
                  </Pressable>
                )
              )}
            </ScrollView>
          )}
        </View>
          </>}
          {worldTab === 'Eras' && <>
        <View
          style={
            styles.eraTeaser
          }
        >
          <Text
            style={
              styles.eraEyebrow
            }
          >
            ERAS
          </Text>

          <Text
            style={
              styles.eraTitle
            }
          >
            Their sound changes.
            OVRLEE remembers it.
          </Text>

          <Text
            style={
              styles.eraText
            }
          >
            Your listening history
            will eventually live here
            in chapters.
          </Text>

          <View
            style={
              styles.eraPreview
            }
          >
            <Text
              style={
                styles.eraSeason
              }
            >
              Their chapters
            </Text>

            <Text
              style={
                styles.eraComing
              }
            >
              COMING SOON
            </Text>
          </View>
        </View>
          </>}
        </>}

        {!isBlocked && !blockedByOther && <Text
          style={
            styles.footer
          }
        >
          YOUR MUSIC. YOUR PEOPLE.
          RIGHT NOW.
        </Text>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles =
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor:
        '#F4F1EB',
    },

    loadingScreen: {
      flex: 1,
      backgroundColor:
        '#F4F1EB',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    errorScreen: {
      flex: 1,
      justifyContent:
        'center',
      alignItems: 'center',
      paddingHorizontal: 30,
    },

    errorTitle: {
      color: '#25241F',
      fontSize: 22,
      fontWeight: '700',
      marginBottom: 20,
    },

    errorBack: {
      color: '#645F55',
      fontSize: 14,
    },

    content: {
      paddingHorizontal: 22,
      paddingTop: 10,
      paddingBottom: 55,
    },

    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      minHeight: 55,
      marginBottom: 22,
    },

    back: {
      color: '#25241F',
      fontSize: 27,
    },

    logo: {
      color: '#25241F',
      fontSize: 26,
      fontWeight: '600',
      letterSpacing: -0.8,
    },

    more: {
      color: '#645F55',
      fontSize: 14,
      letterSpacing: 0.2,
    },

    profileHeaderImage: { width: '100%', height: 145, borderRadius: 16, marginBottom: -38 },
    profileAvatarImage: { width: 100, height: 100, borderRadius: 50 },
    profileBio: { color: '#25241F', fontSize: 13, lineHeight: 20, textAlign: 'left', marginTop: 14 },
    socialCounts: { flexDirection: 'row', gap: 24, marginTop: 19 },
    socialCountText: { color: '#645F55', fontSize: 13 },
    socialCountNumber: { color: '#25241F', fontWeight: '600' },
    followButton: { width: '100%', marginTop: 24, backgroundColor: '#345847', minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
    followingButton: { backgroundColor: '#E4DED3', borderWidth: 1, borderColor: '#D8D1C5' },
    followButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '600', letterSpacing: 0.6 },
    followingButtonText: { color: '#25241F' },
    blockNotice: { color: '#645F55', marginTop: 22, fontSize: 13 },
    profile: {
      alignItems: 'flex-start',
      paddingTop: 10,
      paddingBottom: 36,
    },

    avatar: {
      width: 100,
      height: 100,
      borderRadius: 50,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
      marginBottom: 18,
    },

    avatarText: {
      color: '#25241F',
      fontSize: 39,
      fontWeight: '600',
    },

    name: {
      color: '#25241F',
      fontSize: 32,
      fontWeight: '600',
      letterSpacing: -0.9,
    },

    username: {
      color: '#645F55',
      fontSize: 14,
      marginTop: 5,
    },

    city: {
      color: '#645F55',
      fontSize: 12,
      marginTop: 7,
    },

    onlinePill: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 100,
      paddingHorizontal: 12,
      paddingVertical: 7,
      marginTop: 14,
    },

    onlineDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor:
        '#345847',
      marginRight: 7,
    },

    onlineText: {
      color: '#345847',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    messageButton: {
      width: '100%',
      minHeight: 54,
      backgroundColor:
        '#25241F',
      borderRadius: 100,
      marginTop: 25,
      paddingHorizontal: 22,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    messageButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
    },

    messageArrow: {
      color: '#FFFFFF',
      fontSize: 21,
      fontWeight: '600',
    },

    buttonPressed: {
      opacity: 0.7,
    },

    section: {
      borderTopWidth: 1,
      borderTopColor:
        '#D8D1C5',
      paddingTop: 31,
      paddingBottom: 37,
    },

    nowSection: {
      borderTopWidth: 1,
      borderTopColor:
        '#D8D1C5',
      paddingTop: 31,
      paddingBottom: 37,
    },

    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'flex-end',
      justifyContent:
        'space-between',
      marginBottom: 21,
    },

    sectionEyebrow: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginBottom: 7,
    },

    liveEyebrow: {
      color: '#345847',
    },

    sectionTitle: {
      color: '#25241F',
      fontSize: 26,
      fontWeight: '600',
      letterSpacing: -0.7,
    },

    liveIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingBottom: 4,
    },

    liveDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor:
        '#345847',
      marginRight: 6,
    },

    liveText: {
      color: '#345847',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    heroMusicCard: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 19,
      backgroundColor:
        '#FAF8F3',
      padding: 13,
      flexDirection: 'row',
      alignItems: 'center',
    },

    heroArtwork: {
      width: 86,
      height: 86,
      borderRadius: 10,
      backgroundColor:
        '#E4DED3',
    },

    heroArtworkPlaceholder: {
      width: 86,
      height: 86,
      borderRadius: 10,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    heroNote: {
      color: '#645F55',
      fontSize: 32,
    },

    heroMusicInfo: {
      flex: 1,
      marginLeft: 14,
      paddingRight: 8,
    },

    heroSong: {
      color: '#25241F',
      fontSize: 17,
      fontWeight: '600',
      lineHeight: 21,
    },

    heroArtist: {
      color: '#645F55',
      fontSize: 13,
      marginTop: 5,
    },

    listenLabel: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.8,
      marginTop: 12,
    },

    playCircle: {
      width: 36,
      height: 36,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: '#D8D1C5',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    playIcon: {
      color: '#25241F',
      fontSize: 11,
      marginLeft: 2,
    },

    cardPressed: {
      opacity: 0.7,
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
      fontSize: 23,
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
      minHeight: 70,
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 11,
    },

    trackBorder: {
      borderBottomWidth: 1,
      borderBottomColor:
        '#D8D1C5',
    },

    trackArtwork: {
      width: 48,
      height: 48,
      borderRadius: 6,
      backgroundColor:
        '#E4DED3',
      marginRight: 12,
    },

    trackArtworkPlaceholder: {
      width: 48,
      height: 48,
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
      fontSize: 18,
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

    trackArrow: {
      color: '#645F55',
      fontSize: 17,
      marginLeft: 10,
    },

    sharedCount: {
      alignItems: 'center',
      paddingBottom: 1,
    },

    sharedCountNumber: {
      color: '#25241F',
      fontSize: 31,
      fontWeight: '600',
      letterSpacing: -1,
    },

    sharedCountLabel: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginTop: 1,
    },

    overlapCard: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 18,
      padding: 18,
      backgroundColor:
        '#FAF8F3',
    },

    overlapCopy: {
      color: '#645F55',
      fontSize: 13,
      lineHeight: 20,
    },

    overlapBlock: {
      paddingBottom: 18,
    },

    overlapBlockBorder: {
      borderTopWidth: 1,
      borderTopColor:
        '#D8D1C5',
      paddingTop: 18,
    },

    overlapLabel: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginBottom: 13,
    },

    sharedArtistWrap: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },

    sharedArtistPill: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 100,
      paddingHorizontal: 13,
      paddingVertical: 9,
      backgroundColor:
        '#EAE5DB',
    },

    sharedArtistText: {
      color: '#25241F',
      fontSize: 11,
      fontWeight: '700',
    },

    sharedTrack: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 11,
    },

    sharedTrackArtwork: {
      width: 42,
      height: 42,
      borderRadius: 5,
      backgroundColor:
        '#E4DED3',
      marginRight: 11,
    },

    sharedTrackPlaceholder: {
      width: 42,
      height: 42,
      borderRadius: 5,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
      marginRight: 11,
    },

    sharedTrackNote: {
      color: '#645F55',
      fontSize: 16,
    },

    sharedTrackInfo: {
      flex: 1,
      minWidth: 0,
    },

    sharedTrackName: {
      color: '#25241F',
      fontSize: 12,
      fontWeight: '600',
    },

    sharedTrackArtist: {
      color: '#645F55',
      fontSize: 10,
      marginTop: 3,
    },

    bothLabel: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    overlapMessageButton: {
      minHeight: 45,
      borderRadius: 100,
      backgroundColor:
        '#25241F',
      marginTop: 5,
      paddingHorizontal: 16,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
    },

    overlapMessageText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    overlapMessageArrow: {
      color: '#FFFFFF',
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

    showRow: {
      paddingRight: 10,
    },

    showCard: {
      width: 235,
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 18,
      overflow: 'hidden',
      backgroundColor:
        '#FAF8F3',
      marginRight: 13,
    },

    showArtwork: {
      width: '100%',
      height: 125,
      backgroundColor:
        '#E4DED3',
    },

    showArtworkPlaceholder: {
      width: '100%',
      height: 125,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
    },

    showNote: {
      color: '#645F55',
      fontSize: 31,
    },

    showInfo: {
      padding: 14,
    },

    showDate: {
      color: '#345847',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
      marginBottom: 7,
    },

    showArtist: {
      color: '#25241F',
      fontSize: 16,
      fontWeight: '600',
    },

    showVenue: {
      color: '#645F55',
      fontSize: 11,
      marginTop: 6,
    },

    showLocation: {
      color: '#645F55',
      fontSize: 10,
      marginTop: 3,
    },

    emptySection: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 17,
      padding: 19,
      backgroundColor:
        '#FAF8F3',
    },

    emptySectionTitle: {
      color: '#25241F',
      fontSize: 14,
      fontWeight: '600',
      marginBottom: 6,
    },

    emptySectionText: {
      color: '#645F55',
      fontSize: 12,
      lineHeight: 18,
    },

    postList: {
      gap: 12,
    },

    postCard: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 18,
      backgroundColor:
        '#FAF8F3',
      padding: 16,
    },

    postMeta: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      marginBottom: 12,
    },

    postTime: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.8,
    },

    postArrow: {
      color: '#645F55',
      fontSize: 16,
    },

    postBody: {
      color: '#25241F',
      fontSize: 16,
      lineHeight: 22,
      marginBottom: 15,
    },

    postMusic: {
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: 1,
      borderTopColor:
        '#D8D1C5',
      paddingTop: 13,
    },

    postArtwork: {
      width: 50,
      height: 50,
      borderRadius: 6,
      backgroundColor:
        '#E4DED3',
      marginRight: 12,
    },

    postArtworkPlaceholder: {
      width: 50,
      height: 50,
      borderRadius: 6,
      backgroundColor:
        '#E4DED3',
      alignItems: 'center',
      justifyContent:
        'center',
      marginRight: 12,
    },

    postNote: {
      color: '#645F55',
      fontSize: 18,
    },

    postMusicInfo: {
      flex: 1,
      minWidth: 0,
    },

    postSong: {
      color: '#25241F',
      fontSize: 13,
      fontWeight: '600',
    },

    postArtist: {
      color: '#645F55',
      fontSize: 11,
      marginTop: 4,
    },

    eraTeaser: {
      borderTopWidth: 1,
      borderTopColor:
        '#D8D1C5',
      paddingTop: 32,
      paddingBottom: 40,
    },

    eraEyebrow: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    eraTitle: {
      color: '#25241F',
      fontSize: 24,
      lineHeight: 29,
      fontWeight: '600',
      letterSpacing: -0.6,
      marginTop: 8,
      maxWidth: 300,
    },

    eraText: {
      color: '#645F55',
      fontSize: 12,
      lineHeight: 18,
      marginTop: 9,
      maxWidth: 310,
    },

    eraPreview: {
      borderWidth: 1,
      borderColor: '#D8D1C5',
      borderRadius: 17,
      minHeight: 78,
      marginTop: 20,
      paddingHorizontal: 17,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent:
        'space-between',
      backgroundColor:
        '#FAF8F3',
    },

    eraSeason: {
      color: '#25241F',
      fontSize: 14,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    eraComing: {
      color: '#645F55',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },

    footer: {
      color: '#645F55',
      textAlign: 'center',
      fontSize: 10,
      fontWeight: '600',
      letterSpacing: 0.2,
    },
  });