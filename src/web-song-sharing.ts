import { Alert, Platform, Share } from 'react-native';
import { supabase } from './supabase';

function browserOrigin() {
  const configured = process.env.EXPO_PUBLIC_OVRLEE_WEB_SHARE_ORIGIN;
  if (!configured) return null;
  try {
    const url = new URL(configured);
    return url.protocol === 'https:' && !url.username && !url.password
      && !url.search && !url.hash && url.pathname === '/' ? url.origin : null;
  } catch { return null; }
}
export const webSharingEnabled = !!browserOrigin();

let pending = false;
async function run(operation: () => Promise<void>) {
  if (pending) return;
  pending = true;
  try {
    await operation();
  } catch {
    Alert.alert('Couldn’t update web sharing', 'Your existing in-app conversation is still available. Check your connection and try again.');
  } finally {
    pending = false;
  }
}

export function openWebPostShare(postId: string, ownerId: string) {
  Alert.alert('Share to a browser?', 'Anyone with the link can read this post’s text and track, plus Song Replies their authors allow. New links last 7 days. You can turn it off in Post options → Browser sharing.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Share browser link', onPress: () => setTimeout(() => void run(async () => {
      const project = browserOrigin();
      if (!project || !ownerId) throw new Error('Missing share configuration');
      const table = supabase.from('web_post_shares');
      const existing = await table.select('token,expires_at').eq('post_id', postId).eq('user_id', ownerId).maybeSingle();
      if (existing.error) throw existing.error;
      let token = existing.data?.token;
      if (!token || Date.parse(existing.data?.expires_at ?? '') <= Date.now()) {
        if (existing.data) {
          // Match the old token, so concurrent creation does not revoke a new link.
          const removal = await table.delete().eq('post_id', postId).eq('user_id', ownerId).eq('token', existing.data.token);
          if (removal.error) throw removal.error;
        }
        const created = await table.insert({ post_id: postId, user_id: ownerId }).select('token').single();
        if (created.error) throw created.error;
        token = created.data.token;
      }
      if (!token) throw new Error('Missing share token');
      const url = `${project}/s/${encodeURIComponent(token)}`;
      // Marking a browser link as shareable is an explicit choice above.
      await Share.share(Platform.OS === 'ios' ? { url } : { message: url });
    }), 250) },
  ]);
}

export function confirmWebPostRevocation(postId: string, ownerId: string) {
  Alert.alert('Turn off the browser link?', 'The shared link will stop working. The post and replies stay in OVRLEE.', [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Turn off', style: 'destructive', onPress: () => void run(async () => {
      const { error } = await supabase.from('web_post_shares').delete().eq('post_id', postId).eq('user_id', ownerId);
      if (error) throw error;
      Alert.alert('Browser link off');
    }) },
  ]);
}

export function openWebReplyPermission(replyId: string, ownerId: string) {
  void run(async () => {
    const table = supabase.from('web_song_reply_permissions');
    const current = await table.select('reply_id').eq('reply_id', replyId).eq('user_id', ownerId).maybeSingle();
    if (current.error) throw current.error;
    const enabled = !!current.data;
    Alert.alert(
      enabled ? 'Hide your reply from browser links?' : 'Allow this reply in browser links?',
      enabled
        ? 'Your reply stays in OVRLEE but won’t appear when anyone opens the conversation in a browser.'
        : 'This allows anyone with the post’s browser link to see your song and note. You can turn it off here at any time.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: enabled ? 'Hide from browsers' : 'Allow in browsers', onPress: () => void run(async () => {
          const result = enabled
            ? await table.delete().eq('reply_id', replyId).eq('user_id', ownerId)
            : await table.insert({ reply_id: replyId, user_id: ownerId });
          if (result.error) throw result.error;
          Alert.alert(enabled ? 'Reply hidden from browser links' : 'Reply allowed in browser links');
        }) },
      ],
    );
  });
}
