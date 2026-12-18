import { supabase } from './supabase.js';

const MEDIA_BUCKET = 'waves-media';

function createWavesObjectId() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') return cryptoApi.randomUUID();
  if (cryptoApi && typeof cryptoApi.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    return [...bytes].map((byte, index) => `${[4, 6, 8, 10].includes(index) ? '-' : ''}${byte.toString(16).padStart(2, '0')}`).join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export function requireSupabase() {
  if (!supabase) throw new Error('Waves is not connected to Supabase. Check your .env.local settings.');
  return supabase;
}

export function formatTimeAgo(value) {
  const date = new Date(value);
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hr ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)} days ago`;
  return date.toLocaleDateString();
}

export async function uploadWavesMedia(userId, area, file) {
  const client = requireSupabase();
  if (!file) return null;
  const allowed = /^(image\/(jpeg|png|webp|gif)|video\/(mp4|webm|quicktime)|audio\/(mpeg|mp4|aac|ogg|webm)|application\/(pdf|msword|zip|vnd\.ms-excel|vnd\.ms-powerpoint|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet|presentationml\.presentation))|text\/(plain|csv))$/i;
  if (!allowed.test(file.type || '')) throw new Error('This file type is not supported. Please choose an image, video or supported audio file.');
  const limit = file.type.startsWith('video/') ? 100 : 25;
  if (file.size > limit * 1024 * 1024) throw new Error(`The selected file is too large. Maximum size for this upload is ${limit} MB.`);
  const safeName = String(file.name || 'upload').normalize('NFKD').replace(/[^a-zA-Z0-9._-]+/g, '-').slice(-90);
  const path = `${userId}/${area}/${Date.now()}-${createWavesObjectId()}-${safeName}`;
  const { error } = await client.storage.from(MEDIA_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type || 'application/octet-stream',
  });
  if (error) throw error;
  return path;
}

async function uploadWavesProfileImage(userId, file, imageKind) {
  const client = requireSupabase();
  if (!file) return null;
  if (!/^image\/(jpeg|png|webp|gif)$/i.test(file.type || '')) throw new Error('Choose a JPEG, PNG, WebP or GIF image.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Profile and cover images must be 5 MB or smaller.');
  const extension = (file.name?.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
  const path = `${userId}/${imageKind}-${Date.now()}-${createWavesObjectId()}.${extension}`;
  const { error } = await client.storage.from('avatars').upload(path, file, { upsert: false, contentType: file.type, cacheControl: '3600' });
  if (error) throw error;
  return client.storage.from('avatars').getPublicUrl(path).data.publicUrl;
}

export async function uploadWavesAvatar(userId, file) {
  return uploadWavesProfileImage(userId, file, 'profile');
}

export async function uploadWavesCover(userId, file) {
  return uploadWavesProfileImage(userId, file, 'cover');
}

export async function resolveWavesMedia(path) {
  if (!path) return '';
  const client = requireSupabase();
  const { data, error } = await client.storage.from(MEDIA_BUCKET).createSignedUrl(path, 60 * 60);
  if (error) {
    // A signed URL may fail briefly for a row the member cannot view. Do not expose the raw storage path.
    console.warn('Could not create a media URL:', error.message);
    return '';
  }
  return data?.signedUrl || '';
}

function profileName(profile, fallback = 'Waves member') {
  return profile?.display_name || [profile?.first_name, profile?.last_name].filter(Boolean).join(' ') || fallback;
}

export async function loadWavesProfile(userId, authUser) {
  const client = requireSupabase();
  const { data, error } = await client.from('profiles').select('*').eq('id', userId).maybeSingle();
  if (error) throw error;
  const firstName = authUser?.user_metadata?.first_name || '';
  const lastName = authUser?.user_metadata?.last_name || '';
  return data || {
    id: userId,
    first_name: firstName,
    last_name: lastName,
    display_name: profileName({ first_name: firstName, last_name: lastName }, authUser?.email),
    avatar_url: null,
    bio: '',
    city: '',
    interests: [],
    show_active_status: true,
  };
}

export async function loadWavesMemberProfile(memberId) {
  const client = requireSupabase();
  const { data, error } = await client.from('profiles')
    .select('id, first_name, last_name, display_name, username, avatar_url, cover_url, bio, city, country_code, country_name, interests, created_at')
    .eq('id', memberId).single();
  if (error) throw error;
  let friendCount = null;
  try {
    const { count, error: countError } = await client.from('friend_requests')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'accepted')
      .or(`sender_id.eq.${memberId},recipient_id.eq.${memberId}`);
    if (!countError) friendCount = Number(count || 0);
  } catch (countError) {
    console.info('Waves member friend count is not available under current privacy settings.');
  }
  return { ...data, friend_count: friendCount };
}

export async function loadWavesPosts(userId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('posts')
    .select(`
      id, author_id, page_id, body, media_path, media_type, audience, created_at,
      author:profiles!posts_author_id_fkey(id, display_name, first_name, last_name, avatar_url, username),
      likes:post_likes!post_likes_post_id_fkey(user_id),
      saved:saved_posts!saved_posts_post_id_fkey(user_id),
      shares:post_shares!post_shares_post_id_fkey(id),
      comments:post_comments!post_comments_post_id_fkey(
        id, body, author_id, created_at,
        author:profiles!post_comments_author_id_fkey(display_name, avatar_url, first_name, last_name)
      )
    `)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return Promise.all((data || []).map(async row => ({
    id: row.id,
    authorId: row.author_id,
    pageId: row.page_id || null,
    name: profileName(row.author),
    handle: row.author?.username ? `@${row.author.username}` : '@wavesmember',
    time: formatTimeAgo(row.created_at),
    avatar: row.author?.avatar_url || '',
    text: row.body || '',
    mediaUrl: await resolveWavesMedia(row.media_path),
    mediaType: row.media_type || '',
    mediaPath: row.media_path || null,
    likes: row.likes?.length || 0,
    liked: Boolean(row.likes?.some(like => like.user_id === userId)),
    comments: row.comments?.length || 0,
    commentItems: (row.comments || []).map(comment => ({
      id: comment.id,
      body: comment.body,
      name: profileName(comment.author),
      avatar: comment.author?.avatar_url || '',
      createdAt: comment.created_at,
    })),
    shares: row.shares?.length || 0,
    isSaved: Boolean(row.saved?.some(item => item.user_id === userId)),
    audience: row.audience,
  })));
}

export async function createWavesPost({ userId, text, audience = 'public', file = null, pageId = null }) {
  const client = requireSupabase();
  const mediaPath = file ? await uploadWavesMedia(userId, 'posts', file) : null;
  const { data, error } = await client.from('posts').insert({
    author_id: userId,
    page_id: pageId,
    body: text?.trim() || '',
    media_path: mediaPath,
    media_type: file?.type || null,
    audience: String(audience || 'public').toLowerCase() === 'only me' ? 'private' : String(audience || 'public').toLowerCase(),
  }).select('id, author_id, body, media_path, media_type, audience, created_at').single();
  if (error) throw error;
  const profile = await loadWavesProfile(userId);
  return {
    id: data.id,
    authorId: userId,
    pageId: data.page_id || pageId || null,
    name: profileName(profile),
    handle: profile.username ? `@${profile.username}` : '@you',
    time: 'Just now',
    avatar: profile.avatar_url || '',
    text: data.body,
    mediaUrl: await resolveWavesMedia(data.media_path),
    mediaType: data.media_type || '',
    mediaPath: data.media_path,
    likes: 0,
    liked: false,
    comments: 0,
    commentItems: [],
    shares: 0,
    isSaved: false,
    audience: data.audience,
  };
}

export async function deleteWavesPost(postId) {
  const client = requireSupabase();
  const { data: post, error: readError } = await client.from('posts').select('id, media_path').eq('id', postId).single();
  if (readError) throw readError;
  const { error } = await client.from('posts').delete().eq('id', postId);
  if (error) throw error;
  if (post?.media_path) {
    const { error: storageError } = await client.storage.from(MEDIA_BUCKET).remove([post.media_path]);
    if (storageError) console.warn('Post deleted but media cleanup failed:', storageError.message);
  }
}

export async function toggleWavesPostLike(postId, userId, isLiked) {
  const client = requireSupabase();
  if (isLiked) {
    const { error } = await client.from('post_likes').delete().eq('post_id', postId).eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await client.from('post_likes').insert({ post_id: postId, user_id: userId });
    if (error && error.code !== '23505') throw error;
  }
}

export async function addWavesPostComment(postId, userId, body) {
  const client = requireSupabase();
  const { data, error } = await client.from('post_comments').insert({ post_id: postId, author_id: userId, body: body.trim() })
    .select('id, body, author_id, created_at').single();
  if (error) throw error;
  const profile = await loadWavesProfile(userId);
  return { id: data.id, body: data.body, name: profileName(profile), avatar: profile.avatar_url || '', createdAt: data.created_at };
}

export async function loadWavesStories() {
  const client = requireSupabase();
  const { data, error } = await client.from('stories')
    .select('id, owner_id, body, media_path, media_type, audience, created_at, expires_at, owner:profiles!stories_owner_id_fkey(display_name, first_name, last_name, avatar_url)')
    .gt('expires_at', new Date().toISOString()).order('created_at', { ascending: false }).limit(80);
  if (error) throw error;
  return Promise.all((data || []).map(async row => ({
    id: row.id, ownerId: row.owner_id, name: profileName(row.owner),
    image: row.owner?.avatar_url || '', avatar: row.owner?.avatar_url || '',
    text: row.body, mediaUrl: await resolveWavesMedia(row.media_path), mediaType: row.media_type || '',
    createdAt: row.created_at, expiresAt: row.expires_at,
  })));
}

export async function createWavesStory({ userId, text, audience = 'friends', file = null }) {
  const client = requireSupabase();
  const mediaPath = file ? await uploadWavesMedia(userId, 'stories', file) : null;
  const { data, error } = await client.from('stories').insert({
    owner_id: userId, body: text?.trim() || '', media_path: mediaPath, media_type: file?.type || null,
    audience: String(audience || 'friends').toLowerCase() === 'only me' ? 'private' : String(audience || 'friends').toLowerCase(),
  }).select('id, owner_id, body, media_path, media_type, created_at, expires_at').single();
  if (error) throw error;
  const profile = await loadWavesProfile(userId);
  return { id: data.id, ownerId: userId, name: profileName(profile), image: profile.avatar_url || '', mediaUrl: await resolveWavesMedia(data.media_path), mediaType: data.media_type || '', text: data.body, createdAt: data.created_at, expiresAt: data.expires_at };
}

function isMissingSchemaObject(error, names = []) {
  const message = String(error?.message || '').toLowerCase();
  const code = String(error?.code || '');
  const missingCode = ['42P01', '42703', 'PGRST204', 'PGRST205', 'PGRST202'].includes(code);
  if (!missingCode) return false;
  return !names.length || names.some(name => message.includes(String(name).toLowerCase())) || ['42P01', 'PGRST205', 'PGRST202'].includes(code);
}

export async function loadWavesReels(currentUserId) {
  const client = requireSupabase();
  const { data, error } = await client.from('reels')
    .select('id, owner_id, caption, media_path, media_type, audio_title, created_at, owner:profiles!reels_owner_id_fkey(display_name, first_name, last_name, avatar_url, username), likes:reel_likes!reel_likes_reel_id_fkey(user_id), comments:reel_comments!reel_comments_reel_id_fkey(id)')
    .order('created_at', { ascending: false }).limit(200);
  if (error) throw error;
  const reelIds = (data || []).map(row => row.id);
  let viewedIds = new Set();
  if (currentUserId && reelIds.length) {
    const { data: views, error: viewsError } = await client.from('reel_views')
      .select('reel_id').eq('viewer_id', currentUserId).in('reel_id', reelIds);
    if (viewsError && !isMissingSchemaObject(viewsError, ['reel_views'])) throw viewsError;
    viewedIds = new Set((views || []).map(row => row.reel_id));
  }
  return Promise.all((data || []).map(async row => ({
 id: row.id,
ownerId: row.owner_id,
creator: profileName(row.owner),
avatar: row.owner?.avatar_url || '',
handle: row.owner?.username
  ? `@${row.owner.username}`
  : '@wavesmember',
    caption: row.caption, text: row.caption, audio: row.audio_title || 'Original audio',
    mediaUrl: await resolveWavesMedia(row.media_path), mediaType: row.media_type,
    likes: row.likes?.length || 0, comments: String(row.comments?.length || 0),
    liked: Boolean(row.likes?.some(like => like.user_id === currentUserId)),
    viewed: row.owner_id === currentUserId || viewedIds.has(row.id),
  })));
}

export async function markWavesReelViewed(reelId, viewerId) {
  const client = requireSupabase();
  const { error } = await client.from('reel_views').upsert({ reel_id: reelId, viewer_id: viewerId, viewed_at: new Date().toISOString() }, { onConflict: 'reel_id,viewer_id', ignoreDuplicates: true });
  if (error && !isMissingSchemaObject(error, ['reel_views'])) throw error;
}

export async function loadWavesUnseenReelCount() {
  const client = requireSupabase();
  const { data, error } = await client.rpc('get_unseen_waves_reel_count');
  if (error && isMissingSchemaObject(error, ['get_unseen_waves_reel_count'])) return 0;
  if (error) throw error;
  return Number(data || 0);
}

export async function createWavesReel({ userId, text, audience = 'public', file }) {
  const client = requireSupabase();
  if (!file || !file.type?.startsWith('video/')) throw new Error('Choose a video file before publishing a Reel.');
  const mediaPath = await uploadWavesMedia(userId, 'reels', file);
  const { data, error } = await client.from('reels').insert({
    owner_id: userId, caption: text?.trim() || '', media_path: mediaPath, media_type: file.type,
    audience: String(audience || 'public').toLowerCase() === 'only me' ? 'private' : String(audience || 'public').toLowerCase(),
  }).select('id, caption, media_path, media_type').single();
  if (error) throw error;
  const profile = await loadWavesProfile(userId);
  return { id: data.id, creator: profileName(profile), handle: profile.username ? `@${profile.username}` : '@you', caption: data.caption, text: data.caption, audio: 'Original audio', mediaUrl: await resolveWavesMedia(data.media_path), mediaType: data.media_type, likes: '0', comments: '0' };
}

export async function loadWavesFriends(userId) {
  const client = requireSupabase();
  const { data: rows, error } = await client.from('friend_requests')
    .select('id, sender_id, recipient_id, status, created_at')
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`).order('created_at', { ascending: false });
  if (error) throw error;
  const otherIds = [...new Set((rows || []).map(row => row.sender_id === userId ? row.recipient_id : row.sender_id))];
  const profileMap = new Map();
  if (otherIds.length) {
    const { data: people, error: peopleError } = await client.from('profiles').select('id, display_name, first_name, last_name, avatar_url, city, username').in('id', otherIds);
    if (peopleError) throw peopleError;
    (people || []).forEach(person => profileMap.set(person.id, person));
  }
  const pendingIds = (rows || []).filter(row => row.recipient_id === userId && row.status === 'pending').map(row => row.id);
  let viewedIds = new Set();
  if (pendingIds.length) {
    const { data: views, error: viewError } = await client.from('friend_request_views').select('request_id').eq('viewer_id', userId).in('request_id', pendingIds);
    if (viewError && !isMissingSchemaObject(viewError, ['friend_request_views'])) throw viewError;
    viewedIds = new Set((views || []).map(view => view.request_id));
  }
  const pendingRequests = (rows || []).filter(row => row.recipient_id === userId && row.status === 'pending').map(row => {
    const person = profileMap.get(row.sender_id) || {};
    return { id: row.id, userId: row.sender_id, name: profileName(person), photo: person.avatar_url || '', mutual: 'Waves member', since: formatTimeAgo(row.created_at), isUnread: !viewedIds.has(row.id) };
  });
  const friends = (rows || []).filter(row => row.status === 'accepted').map(row => {
    const id = row.sender_id === userId ? row.recipient_id : row.sender_id;
    const person = profileMap.get(id) || {};
    return { id, name: profileName(person), photo: person.avatar_url || '', username: person.username || '', mutual: 'Friend', online: false };
  });
  const excluded = new Set([userId, ...otherIds]);
  const { data: suggested, error: suggestedError } = await client.from('profiles')
    .select('id, display_name, first_name, last_name, avatar_url, city')
    .neq('id', userId).limit(30);
  if (suggestedError) throw suggestedError;
  return {
    requests: pendingRequests,
    unreadRequests: pendingRequests.filter(item => item.isUnread).length,
    friends,
    suggestions: (suggested || []).filter(person => !excluded.has(person.id)).slice(0, 12).map(person => ({ id: person.id, name: profileName(person), photo: person.avatar_url || '', mutual: person.city || 'Suggested for you' })),
    sent: (rows || []).filter(row => row.sender_id === userId && row.status === 'pending').map(row => row.recipient_id),
  };
}

export async function sendWavesFriendRequest(recipientId) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('send_waves_friend_request', { target_user: recipientId });
  if (error) throw error;
  return data;
}

export async function respondWavesFriendRequest(requestId, status) {
  const client = requireSupabase();
  const { error } = await client.from('friend_requests').update({ status, updated_at: new Date().toISOString() }).eq('id', requestId);
  if (error) throw error;
}

export async function removeWavesFriend(userId, otherUserId) {
  const client = requireSupabase();
  const { error } = await client.from('friend_requests').delete().or(`and(sender_id.eq.${userId},recipient_id.eq.${otherUserId},status.eq.accepted),and(sender_id.eq.${otherUserId},recipient_id.eq.${userId},status.eq.accepted)`);
  if (error) throw error;
}

export async function loadWavesNotifications() {
  const client = requireSupabase();
  const { data, error } = await client.from('notifications')
    .select('id, kind, entity_type, entity_id, message, is_read, created_at, actor:profiles!notifications_actor_id_fkey(display_name, first_name, last_name, avatar_url)')
    .order('created_at', { ascending: false }).limit(50);
  if (error) throw error;
  return (data || []).map(row => ({
    id: row.id, type: row.kind, title: `${profileName(row.actor)} ${row.message}`,
    time: formatTimeAgo(row.created_at), createdAt: row.created_at, photo: row.actor?.avatar_url || '',
    target: row.entity_type === 'friend_request' || row.entity_type === 'friend' ? 'friends' : row.entity_type === 'reel' ? 'reels' : row.entity_type === 'connect_match' ? 'connect' : 'home',
    entityId: row.entity_id, entityType: row.entity_type, isRead: row.is_read,
  }));
}

export async function markWavesNotificationRead(notificationId) {
  const client = requireSupabase();
  const { error } = await client.from('notifications').update({ is_read: true }).eq('id', notificationId);
  if (error) throw error;
}

export async function markWavesAllNotificationsRead() {
  const client = requireSupabase();
  const { error } = await client.from('notifications').update({ is_read: true }).eq('is_read', false);
  if (error) throw error;
}

export async function loadWavesUnreadNotificationCount() {
  const client = requireSupabase();
  const { count, error } = await client.from('notifications').select('id', { count: 'exact', head: true }).eq('is_read', false);
  if (error) throw error;
  return Number(count || 0);
}

export async function markWavesFriendRequestsViewed(requestIds) {
  const client = requireSupabase();
  const ids = [...new Set((requestIds || []).filter(Boolean))];
  if (!ids.length) return;
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError || !authData.user) throw authError || new Error('Sign in to view friend requests.');
  const rows = ids.map(request_id => ({ request_id, viewer_id: authData.user.id, viewed_at: new Date().toISOString() }));
  const { error } = await client.from('friend_request_views').upsert(rows, { onConflict: 'request_id,viewer_id', ignoreDuplicates: true });
  if (error) throw error;
}

export async function loadWavesPages(userId) {
  const client = requireSupabase();
  const [
    { data: owned, error: ownedError },
    { data: memberships, error: membershipError },
    { data: publicPages, error: publicError },
  ] = await Promise.all([
    client.from('pages').select('id, owner_id, name, slug, category, description, is_public, created_at').eq('owner_id', userId).order('created_at', { ascending: false }),
    client.from('page_members').select('page:pages!page_members_page_id_fkey(id, owner_id, name, slug, category, description, is_public, created_at)').eq('user_id', userId),
    client.from('pages').select('id, owner_id, name, slug, category, description, is_public, created_at').eq('is_public', true).order('created_at', { ascending: false }).limit(60),
  ]);
  if (ownedError) throw ownedError;
  if (membershipError) throw membershipError;
  if (publicError) throw publicError;
  const membershipsPages = (memberships || []).map(item => item.page).filter(Boolean);
  const manageableIds = new Set([...(owned || []).map(page => page.id), ...membershipsPages.map(page => page.id)]);
  const pages = new Map();
  [...(owned || []), ...membershipsPages, ...(publicPages || [])].forEach(page => pages.set(page.id, { ...page, canPost: manageableIds.has(page.id) }));
  return [...pages.values()].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
}

export async function createWavesPage({ userId, name, category, description }) {
  const client = requireSupabase();
  const slugBase = name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'waves-page';
  const slug = `${slugBase}-${createWavesObjectId().slice(0, 8)}`;
  const { data, error } = await client.from('pages').insert({ owner_id: userId, name: name.trim(), slug, category, description: description || '' })
    .select('id, owner_id, name, category, description, is_public, created_at').single();
  if (error) throw error;
  return { ...data, canPost: true };
}

export async function saveWavesProfile(userId, values) {
  const client = requireSupabase();
  const interests = Array.isArray(values.interests) ? values.interests : String(values.interests || '').split(',').map(s => s.trim()).filter(Boolean);
  const avatarUrl = values.avatarFile ? await uploadWavesAvatar(userId, values.avatarFile) : values.avatar_url;
  const coverUrl = values.coverFile ? await uploadWavesCover(userId, values.coverFile) : values.cover_url;
  const displayName = String(values.display_name || '').trim();
  const usernameRaw = String(values.username || '').trim().toLowerCase().replace(/^@/, '');
  if (usernameRaw && !/^[a-z0-9_.]{3,24}$/.test(usernameRaw)) throw new Error('Username must be 3–24 characters and use only letters, numbers, dots or underscores.');
  const updates = {
    bio: values.bio || '',
    city: values.city || '',
    interests,
    connect_enabled: values.connect_enabled !== false,
    show_active_status: values.show_active_status !== false,
    updated_at: new Date().toISOString(),
  };
  if (displayName) updates.display_name = displayName;
  updates.username = usernameRaw || null;
  if (avatarUrl) updates.avatar_url = avatarUrl;
  if (coverUrl) updates.cover_url = coverUrl;
  let result = await client.from('profiles').update(updates).eq('id', userId).select('*').single();
  if (result.error && isMissingSchemaObject(result.error, ['show_active_status'])) {
    // Keep core profile edits working if optional presence migration 005 is not installed yet.
    const compatibleUpdates = { ...updates };
    delete compatibleUpdates.show_active_status;
    result = await client.from('profiles').update(compatibleUpdates).eq('id', userId).select('*').single();
  }
  if (result.error) {
    if (result.error.code === '23505') throw new Error('That username is already taken. Please choose another one.');
    throw result.error;
  }
  return result.data;
}

export async function loadWavesConnectData(userId, friends = []) {
  const client = requireSupabase();
  const [{ data: swipes, error: swipeError }, { data: matchRows, error: matchError }, { data: candidates, error: candidateError }] = await Promise.all([
    client.from('connect_swipes').select('target_user_id, action, created_at').eq('user_id', userId),
    client.from('connect_matches').select('id, user_one, user_two, created_at').or(`user_one.eq.${userId},user_two.eq.${userId}`).order('created_at', { ascending: false }),
    client.from('profiles').select('id, display_name, first_name, last_name, avatar_url, bio, city, interests, username').eq('connect_enabled', true).neq('id', userId).limit(100),
  ]);
  if (swipeError) throw swipeError;
  if (matchError) throw matchError;
  if (candidateError) throw candidateError;
  const swipedIds = new Set((swipes || []).map(item => item.target_user_id));
  const excludedIds = new Set([userId, ...friends.map(friend => friend.id), ...swipedIds]);
  const matchIds = [...new Set((matchRows || []).map(row => row.user_one === userId ? row.user_two : row.user_one))];
  let matchedProfiles = [];
  if (matchIds.length) {
    const { data, error } = await client.from('profiles').select('id, display_name, first_name, last_name, avatar_url, bio, city, interests, username').in('id', matchIds);
    if (error) throw error;
    matchedProfiles = data || [];
  }
  const mapProfile = person => ({
    id: person.id,
    name: profileName(person),
    city: person.city || '',
    bio: person.bio || '',
    interests: Array.isArray(person.interests) ? person.interests : [],
    photo: person.avatar_url || '',
    handle: person.username ? `@${person.username}` : '',
  });
  return {
    candidates: (candidates || []).filter(person => !excludedIds.has(person.id)).map(mapProfile),
    matches: (matchRows || []).map(row => {
      const otherId = row.user_one === userId ? row.user_two : row.user_one;
      const person = matchedProfiles.find(item => item.id === otherId);
      return person ? { ...mapProfile(person), matchId: row.id, matchedAt: row.created_at } : null;
    }).filter(Boolean),
    likesSent: (swipes || []).filter(item => item.action === 'like' || item.action === 'super').length,
  };
}

export async function saveWavesConnectSwipe(targetUserId, action) {
  const client = requireSupabase();
  if (!['like', 'super', 'pass'].includes(action)) throw new Error('Choose a valid Connect action.');
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw authError;
  const userId = authData.user?.id;
  if (!userId) throw new Error('Your Waves session has expired. Please sign in again.');
  const { error } = await client.from('connect_swipes').upsert({ user_id: userId, target_user_id: targetUserId, action, updated_at: new Date().toISOString() }, { onConflict: 'user_id,target_user_id' });
  if (error) throw error;
  const low = userId < targetUserId ? userId : targetUserId;
  const high = userId < targetUserId ? targetUserId : userId;
  const { data: match, error: matchError } = await client.from('connect_matches').select('id').eq('user_one', low).eq('user_two', high).maybeSingle();
  if (matchError) throw matchError;
  return { matched: Boolean(match), matchId: match?.id || null };
}

export async function loadWavesSavedPosts(userId) {
  const client = requireSupabase();
  const { data, error } = await client.from('saved_posts')
    .select('created_at, post:posts!saved_posts_post_id_fkey(id, author_id, page_id, body, media_path, media_type, audience, created_at, author:profiles!posts_author_id_fkey(id, display_name, first_name, last_name, avatar_url, username), likes:post_likes!post_likes_post_id_fkey(user_id), comments:post_comments!post_comments_post_id_fkey(id), shares:post_shares!post_shares_post_id_fkey(id))')
    .eq('user_id', userId).order('created_at', { ascending: false });
  if (error) throw error;
  return Promise.all((data || []).filter(item => item.post).map(async item => {
    const row = item.post;
    return {
      id: row.id, authorId: row.author_id, pageId: row.page_id || null, name: profileName(row.author),
      handle: row.author?.username ? `@${row.author.username}` : '@wavesmember',
      time: formatTimeAgo(row.created_at), avatar: row.author?.avatar_url || '', text: row.body || '',
      mediaUrl: await resolveWavesMedia(row.media_path), mediaType: row.media_type || '',
      likes: row.likes?.length || 0, liked: Boolean(row.likes?.some(like => like.user_id === userId)),
      comments: row.comments?.length || 0, shares: row.shares?.length || 0, isSaved: true,
    };
  }));
}

async function loadSection(name, loader, fallback, warnings) {
  try {
    return await loader();
  } catch (error) {
    console.error(`[Waves] ${name} could not be loaded:`, error);
    warnings.push({ section: name, message: error?.message || 'Unknown database error' });
    return fallback;
  }
}

export async function loadWavesData(userId, authUser) {
  // Each section loads independently. A missing optional/newer migration must not blank the app.
  const warnings = [];
  const [profile, posts, stories, reels, friends, notifications, pages, savedPosts, unseenReels, unreadNotifications] = await Promise.all([
    loadSection('Profile', () => loadWavesProfile(userId, authUser), undefined, warnings),
    loadSection('Feed posts', () => loadWavesPosts(userId), undefined, warnings),
    loadSection('Stories', () => loadWavesStories(), undefined, warnings),
    loadSection('Reels', () => loadWavesReels(userId), undefined, warnings),
    loadSection('Friends', () => loadWavesFriends(userId), undefined, warnings),
    loadSection('Notifications', () => loadWavesNotifications(), undefined, warnings),
    loadSection('Pages', () => loadWavesPages(userId), undefined, warnings),
    loadSection('Saved posts', () => loadWavesSavedPosts(userId), undefined, warnings),
    loadSection('Unseen Reel count', () => loadWavesUnseenReelCount(), undefined, warnings),
    loadSection('Unread notification count', () => loadWavesUnreadNotificationCount(), undefined, warnings),
  ]);
  const connect = await loadSection('Connect', () => loadWavesConnectData(userId, friends?.friends || []), undefined, warnings);
  return { profile, posts, stories, reels, friends, notifications, pages, savedPosts, connect, unseenReels, unreadNotifications, loadWarnings: warnings };
}

export async function loadWavesChats(userId) {
  const client = requireSupabase();
  const { data: membership, error: membershipError } = await client.from('conversation_participants')
    .select('conversation_id, last_read_at').eq('user_id', userId);
  if (membershipError) throw membershipError;
  const conversationIds = (membership || []).map(row => row.conversation_id);
  if (!conversationIds.length) return [];
  const { data: conversations, error: conversationsError } = await client.from('conversations')
    .select('id, title, is_group, updated_at').in('id', conversationIds).order('updated_at', { ascending: false });
  let participantsResult = await client.from('conversation_participants')
    .select('conversation_id, user_id, profile:profiles!conversation_participants_user_id_fkey(id, display_name, first_name, last_name, avatar_url, username, show_active_status)')
    .in('conversation_id', conversationIds);
  if (participantsResult.error && isMissingSchemaObject(participantsResult.error, ['show_active_status'])) {
    participantsResult = await client.from('conversation_participants')
      .select('conversation_id, user_id, profile:profiles!conversation_participants_user_id_fkey(id, display_name, first_name, last_name, avatar_url, username)')
      .in('conversation_id', conversationIds);
  }
  let messagesResult = await client.from('messages')
    .select('id, conversation_id, sender_id, body, created_at, media_path, media_type, message_type, metadata')
    .in('conversation_id', conversationIds).is('deleted_at', null).order('created_at', { ascending: true }).limit(1500);
  if (messagesResult.error && isMissingSchemaObject(messagesResult.error, ['message_type', 'metadata'])) {
    messagesResult = await client.from('messages')
      .select('id, conversation_id, sender_id, body, created_at, media_path, media_type')
      .in('conversation_id', conversationIds).is('deleted_at', null).order('created_at', { ascending: true }).limit(1500);
  }
  const participants = participantsResult.data;
  const messageRows = messagesResult.data;
  const participantsError = participantsResult.error;
  const messagesError = messagesResult.error;
  if (conversationsError) throw conversationsError;
  if (participantsError) throw participantsError;
  if (messagesError) throw messagesError;
  const pollIds = (messageRows || []).filter(row => row.message_type === 'poll').map(row => row.id);
  let votesByMessage = new Map();
  if (pollIds.length) {
    const { data: votes, error: voteError } = await client.from('message_poll_votes').select('message_id, voter_id, option_index').in('message_id', pollIds);
    if (voteError && !isMissingSchemaObject(voteError, ['message_poll_votes'])) throw voteError;
    votesByMessage = new Map(pollIds.map(id => [id, (votes || []).filter(vote => vote.message_id === id)]));
  }
  return Promise.all((conversations || []).map(async conversation => {
    const members = (participants || []).filter(row => row.conversation_id === conversation.id);
    const other = members.find(row => row.user_id !== userId)?.profile;
    const rows = (messageRows || []).filter(row => row.conversation_id === conversation.id);
    const hydratedRows = await Promise.all(rows.map(async row => ({
      id: row.id,
      from: row.sender_id === userId ? 'me' : 'them',
      text: row.body || (row.media_path ? 'Attachment' : ''),
      mediaUrl: await resolveWavesMedia(row.media_path),
      mediaType: row.media_type || '',
      messageType: row.message_type || 'text',
      metadata: row.metadata || {},
      pollVotes: votesByMessage.get(row.id) || [],
      time: new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: row.created_at,
    })));
    const last = rows[rows.length - 1];
    const memberReadAt = membership.find(m => m.conversation_id === conversation.id)?.last_read_at || '1970-01-01';
    return {
      id: conversation.id,
      name: conversation.title || (conversation.is_group ? 'Waves group' : profileName(other, 'Waves conversation')),
      avatar: other?.avatar_url || '', online: false,
      unread: rows.filter(row => row.sender_id !== userId && row.created_at > memberReadAt).length,
      preview: last?.body || (last?.media_path ? 'Attachment' : last?.message_type === 'poll' ? 'Poll' : last?.message_type === 'event' ? 'Event' : 'Start a conversation'),
      time: last ? formatTimeAgo(last.created_at) : formatTimeAgo(conversation.updated_at),
      group: conversation.is_group, recipientId: other?.id, messages: hydratedRows,
    };
  }));
}

export async function sendWavesMessage(conversationId, senderId, body, file = null, messageType = 'text', metadata = {}) {
  const client = requireSupabase();
  const mediaPath = file ? await uploadWavesMedia(senderId, 'messages', file) : null;
  const text = String(body || '').trim();
  if (!text && !mediaPath && !['location','contact','poll','event'].includes(messageType)) throw new Error('Write a message or attach a file first.');
  const derivedType = file ? (file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : file.type.startsWith('audio/') ? 'audio' : 'file') : messageType;
  let result = await client.from('messages').insert({
    conversation_id: conversationId, sender_id: senderId, body: text, media_path: mediaPath,
    media_type: file?.type || null, message_type: derivedType, metadata: metadata || {},
  }).select('id, body, created_at, media_path, media_type, message_type, metadata').single();
  if (result.error && isMissingSchemaObject(result.error, ['message_type', 'metadata'])) {
    // Keep classic text and attachment messages usable until migration 005 is applied.
    if (['location', 'contact', 'poll', 'event'].includes(messageType)) {
      throw new Error('This structured message type requires Waves database migration 005. Text and file messages can still be sent.');
    }
    result = await client.from('messages').insert({
      conversation_id: conversationId, sender_id: senderId, body: text, media_path: mediaPath,
      media_type: file?.type || null,
    }).select('id, body, created_at, media_path, media_type').single();
  }
  const { data, error } = result;
  if (error) throw error;
  const { error: activityError } = await client.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', conversationId);
  if (activityError) throw activityError;
  return {
    id: data.id, from: 'me', text: data.body || (mediaPath ? 'Attachment' : ''),
    mediaUrl: await resolveWavesMedia(data.media_path), mediaType: data.media_type || '',
    messageType: data.message_type || 'text', metadata: data.metadata || {}, pollVotes: [],
    time: new Date(data.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
}

export async function voteWavesMessagePoll(messageId, optionIndex) {
  const client = requireSupabase();
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError || !userData.user) throw userError || new Error('Sign in to vote.');
  const { error } = await client.from('message_poll_votes').upsert({ message_id: messageId, voter_id: userData.user.id, option_index: optionIndex }, { onConflict: 'message_id,voter_id' });
  if (error) throw error;
}

export async function markWavesConversationRead(conversationId, userId) {
  const client = requireSupabase();
  const { error } = await client.from('conversation_participants').update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversationId).eq('user_id', userId);
  if (error) throw error;
}

export async function createWavesConversation(userId, recipientId) {
  const client = requireSupabase();
  const { data: mine, error: mineError } = await client.from('conversation_participants').select('conversation_id').eq('user_id', userId);
  if (mineError) throw mineError;
  const ids = (mine || []).map(row => row.conversation_id);
  if (ids.length) {
    const { data: shared, error: sharedError } = await client.from('conversation_participants')
      .select('conversation_id').eq('user_id', recipientId).in('conversation_id', ids);
    if (sharedError) throw sharedError;
    const sharedIds = (shared || []).map(row => row.conversation_id);
    if (sharedIds.length) {
      const { data: existingRows, error: existingError } = await client.from('conversations')
        .select('id').in('id', sharedIds).eq('is_group', false).order('updated_at', { ascending: false }).limit(1);
      if (existingError) throw existingError;
      if (existingRows?.[0]?.id) return existingRows[0].id;
    }
  }
  const { data: conversation, error } = await client.from('conversations').insert({ created_by: userId, is_group: false })
    .select('id').single();
  if (error) throw error;
  const { error: membersError } = await client.from('conversation_participants').insert([
    { conversation_id: conversation.id, user_id: userId },
    { conversation_id: conversation.id, user_id: recipientId },
  ]);
  if (membersError) throw membersError;
  return conversation.id;
}


export async function toggleWavesReelLike(reelId, userId, isLiked) {
  const client = requireSupabase();
  if (isLiked) {
    const { error } = await client.from('reel_likes').delete().eq('reel_id', reelId).eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await client.from('reel_likes').insert({ reel_id: reelId, user_id: userId });
    if (error && error.code !== '23505') throw error;
  }
}

export async function addWavesReelComment(reelId, userId, body) {
  const client = requireSupabase();
  const { data, error } = await client.from('reel_comments').insert({ reel_id: reelId, author_id: userId, body: body.trim() }).select('id, body, created_at').single();
  if (error) throw error;
  return data;
}

export async function toggleWavesSavedPost(postId, userId, isSaved) {
  const client = requireSupabase();
  if (isSaved) {
    const { error } = await client.from('saved_posts').delete().eq('post_id', postId).eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await client.from('saved_posts').insert({ post_id: postId, user_id: userId });
    if (error && error.code !== '23505') throw error;
  }
}

export async function shareWavesPost(postId, userId) {
  const client = requireSupabase();
  const { error } = await client.from('post_shares').insert({ post_id: postId, user_id: userId });
  if (error) throw error;
}

export async function markWavesStoryViewed(storyId, userId) {
  const client = requireSupabase();
  const { error } = await client.from('story_views').upsert({ story_id: storyId, viewer_id: userId }, { onConflict: 'story_id,viewer_id', ignoreDuplicates: true });
  if (error) throw error;
}

export async function createWavesLiveSession({ userId, title, audience }) {
  const client = requireSupabase();
  const { data, error } = await client.from('live_sessions').insert({
    owner_id: userId,
    title: title.trim(),
    audience: String(audience || 'public').toLowerCase() === 'only me' ? 'private' : String(audience || 'public').toLowerCase(),
    status: 'scheduled',
  }).select('id, title, status, audience, created_at').single();
  if (error) throw error;
  return data;
}


/**
 * Subscribe to a member's own status channel (if enabled) and their accepted
 * friends' private status channels. RLS on realtime.messages enforces access.
 */
export function subscribeWavesPresence(userId, friendIds, showActiveStatus, onChange) {
  const client = requireSupabase();
  const channels = [];
  let disposed = false;
  const statuses = new Map();
  const publish = () => { if (!disposed) onChange(Object.fromEntries(statuses)); };
  const makeChannel = (targetId, trackSelf = false) => {
    const channel = client.channel(`waves-presence:${targetId}`, {
      config: { private: true, presence: { key: userId } },
    });
    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      const online = Object.values(state).flat().some(p => p?.user_id === targetId && p?.show_active_status === true);
      statuses.set(targetId, online);
      publish();
    });
    channel.subscribe(async status => {
      if (status === 'SUBSCRIBED' && trackSelf && showActiveStatus) {
        try {
          await channel.track({ user_id: userId, show_active_status: true, online_at: new Date().toISOString() });
        } catch (error) { console.warn('Waves presence tracking failed:', error.message); }
      }
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        statuses.set(targetId, false);
        publish();
      }
    });
    channels.push(channel);
  };
  if (showActiveStatus) makeChannel(userId, true);
  for (const friendId of [...new Set(friendIds || [])]) {
    if (friendId && friendId !== userId) makeChannel(friendId, false);
  }
  return () => {
    disposed = true;
    channels.forEach(channel => { try { channel.untrack(); } catch {} client.removeChannel(channel); });
  };
}


// Read-only call history for the signed-in member, used by Chats > Calls.
export async function loadWavesCallHistory(memberId, limit = 50) {
  if (!memberId) return [];
  const client = requireSupabase();
  const { data: calls, error } = await client.from('call_sessions')
    .select('id, conversation_id, caller_id, callee_id, call_type, status, created_at, answered_at, ended_at')
    .or(`caller_id.eq.${memberId},callee_id.eq.${memberId}`)
    .order('created_at', { ascending: false }).limit(limit);
  if (error) throw error;
  const otherIds = [...new Set((calls || []).map(call => call.caller_id === memberId ? call.callee_id : call.caller_id).filter(Boolean))];
  const profilesById = new Map();
  if (otherIds.length) {
    const { data: profiles, error: profileError } = await client.from('profiles')
      .select('id, display_name, first_name, last_name, avatar_url').in('id', otherIds);
    if (profileError) throw profileError;
    (profiles || []).forEach(profile => profilesById.set(profile.id, profile));
  }
  const labels = { ringing: 'Ringing', accepted: 'Connected', missed: 'Missed call', declined: 'Declined', ended: 'Ended', failed: 'Failed' };
  return (calls || []).map(call => {
    const direction = call.caller_id === memberId ? 'outgoing' : 'incoming';
    const otherUserId = direction === 'outgoing' ? call.callee_id : call.caller_id;
    const person = profilesById.get(otherUserId) || {};
    return {
      id: call.id, conversationId: call.conversation_id, otherUserId,
      name: profileName(person), avatar: person.avatar_url || '',
      callType: call.call_type === 'video' ? 'video' : 'audio', status: call.status || 'ended', direction,
      label: labels[call.status] || 'Call', time: formatTimeAgo(call.created_at), createdAt: call.created_at,
      answeredAt: call.answered_at, endedAt: call.ended_at,
    };
  });
}
