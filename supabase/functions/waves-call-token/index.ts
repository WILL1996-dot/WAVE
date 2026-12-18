import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'npm:@supabase/supabase-js@2';
import { AccessToken } from 'npm:livekit-server-sdk@2.20.2';
import { SignJWT, importPKCS8 } from 'npm:jose@5.9.6';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});
const RING_TIMEOUT_SECONDS = 45;

serve(async request => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const livekitUrl = Deno.env.get('LIVEKIT_URL');
    const livekitApiKey = Deno.env.get('LIVEKIT_API_KEY');
    const livekitApiSecret = Deno.env.get('LIVEKIT_API_SECRET');
    if (!supabaseUrl || !anonKey || !serviceKey) {
      return json({ error: 'The Waves calling function is missing Supabase server configuration.' }, 500);
    }
    if (!livekitUrl || !livekitApiKey || !livekitApiSecret) {
      return json({ error: 'Calling is not configured yet. Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET to Supabase Edge Function secrets.' }, 503);
    }

    const authorization = request.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return json({ error: 'Sign in to use Waves calling.' }, 401);
    const callerClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: authData, error: authError } = await callerClient.auth.getUser();
    if (authError || !authData.user) return json({ error: 'Your Waves session is invalid or expired. Sign in again.' }, 401);
    const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || '');
    const userId = authData.user.id;

    if (action === 'start') {
      const conversationId = String(body.conversationId || '');
      const participantId = String(body.participantId || '');
      const callType = body.callType === 'video' ? 'video' : 'audio';
      if (!conversationId || !participantId || participantId === userId) {
        return json({ error: 'Choose a valid one-to-one conversation participant.' }, 400);
      }
      const { data: members, error: membersError } = await admin.from('conversation_participants')
        .select('user_id').eq('conversation_id', conversationId).in('user_id', [userId, participantId]);
      if (membersError) throw membersError;
      const memberIds = new Set((members || []).map((row: { user_id: string }) => row.user_id));
      if (!memberIds.has(userId) || !memberIds.has(participantId)) {
        return json({ error: 'You can only call someone in a conversation you both belong to.' }, 403);
      }
      const { data: activeCalls, error: activeError } = await admin.from('call_sessions')
        .select('id, caller_id, callee_id, created_at').in('status', ['ringing', 'accepted'])
        .or(`caller_id.eq.${userId},callee_id.eq.${userId},caller_id.eq.${participantId},callee_id.eq.${participantId}`).limit(1);
      if (activeError) throw activeError;
      if (activeCalls?.length) return json({ error: 'One of the members is already in a Waves call. Try again after that call ends.' }, 409);

      const roomName = `waves-${crypto.randomUUID()}`;
      const { data: callSession, error: insertError } = await admin.from('call_sessions').insert({
        conversation_id: conversationId, caller_id: userId, callee_id: participantId,
        room_name: roomName, call_type: callType, status: 'ringing',
      }).select('id, room_name, call_type, status, created_at').single();
      if (insertError) throw insertError;

      await createCallNotification(admin, participantId, userId, callSession.id, 'incoming_call', `Incoming ${callType} call`);
      // FCM is optional during browser-only development. When the mobile app
      // has registered an FCM token, this sends a high-priority device alert.
      try {
        await sendCallPush(admin, participantId, {
          kind: 'incoming_call', callSessionId: callSession.id, callerId: userId,
          callType, title: callType === 'video' ? 'Incoming video call' : 'Incoming audio call',
          body: 'A Waves member is calling you.',
        });
      } catch (pushError) {
        console.warn('Incoming call push could not be delivered:', pushError?.message || pushError);
      }

      return json({ callSessionId: callSession.id, callType, status: callSession.status, createdAt: callSession.created_at, ringTimeoutSeconds: RING_TIMEOUT_SECONDS });
    }

    const callSessionId = String(body.callSessionId || '');
    if (!callSessionId) return json({ error: 'Call session is missing.' }, 400);
    const { data: session, error: sessionError } = await admin.from('call_sessions')
      .select('id, conversation_id, caller_id, callee_id, room_name, call_type, status, created_at, answered_at')
      .eq('id', callSessionId).single();
    if (sessionError) throw sessionError;
    if (session.caller_id !== userId && session.callee_id !== userId) return json({ error: 'You are not a participant in this call.' }, 403);

    if (action === 'join') {
      if (session.callee_id !== userId) return json({ error: 'Only the invited member can accept this call.' }, 403);
      if (session.status === 'ringing' && callAgeSeconds(session.created_at) >= RING_TIMEOUT_SECONDS) {
        await markCallMissed(admin, session);
        return json({ error: 'This call has expired. It has been recorded as a missed call.' }, 410);
      }
      if (session.status === 'ringing') {
        const { data: updated, error: updateError } = await admin.from('call_sessions')
          .update({ status: 'accepted', answered_at: new Date().toISOString() })
          .eq('id', callSessionId).eq('status', 'ringing').select('id').maybeSingle();
        if (updateError) throw updateError;
        if (!updated) return json({ error: 'This call was already answered, declined or ended.' }, 409);
      } else if (session.status !== 'accepted') return json({ error: 'This call is no longer available.' }, 409);
      await createCallNotification(admin, session.caller_id, userId, session.id, 'call_accepted', 'Your Waves call was answered');
      try { await sendCallPush(admin, session.caller_id, { kind: 'call_accepted', callSessionId: session.id, title: 'Call answered', body: 'Your Waves call was answered.' }); } catch (pushError) { console.warn('Call accepted push failed:', pushError?.message || pushError); }
      return json({ ...(await issueToken(userId, session.room_name, session.call_type)), callSessionId, callType: session.call_type });
    }

    if (action === 'caller_join') {
      if (session.caller_id !== userId) return json({ error: 'Only the caller can join as the calling member.' }, 403);
      if (session.status !== 'accepted') return json({ error: 'The other member has not accepted the call yet.' }, 409);
      return json({ ...(await issueToken(userId, session.room_name, session.call_type)), callSessionId, callType: session.call_type });
    }

    if (action === 'decline') {
      if (session.callee_id !== userId) return json({ error: 'Only the invited member can decline this call.' }, 403);
      if (session.status !== 'ringing') return json({ error: 'This call is no longer ringing.' }, 409);
      const { error: updateError } = await admin.from('call_sessions').update({ status: 'declined', ended_at: new Date().toISOString() }).eq('id', callSessionId).eq('status', 'ringing');
      if (updateError) throw updateError;
      await createCallNotification(admin, session.caller_id, userId, session.id, 'call_declined', 'Your Waves call was declined');
      try { await sendCallPush(admin, session.caller_id, { kind: 'call_declined', callSessionId: session.id, title: 'Call declined', body: 'Your Waves call was declined.' }); } catch (pushError) { console.warn('Call declined push failed:', pushError?.message || pushError); }
      return json({ ok: true, status: 'declined' });
    }

    if (action === 'missed' || action === 'expire') {
      if (session.status !== 'ringing') return json({ ok: true, status: session.status });
      if (callAgeSeconds(session.created_at) < RING_TIMEOUT_SECONDS) return json({ error: `A call can only be marked missed after ${RING_TIMEOUT_SECONDS} seconds.` }, 409);
      await markCallMissed(admin, session);
      return json({ ok: true, status: 'missed' });
    }

    if (action === 'end') {
      if (!['ringing', 'accepted'].includes(session.status)) return json({ ok: true, status: session.status });
      const { error: updateError } = await admin.from('call_sessions').update({ status: 'ended', ended_at: new Date().toISOString() }).eq('id', callSessionId).in('status', ['ringing', 'accepted']);
      if (updateError) throw updateError;
      const otherUser = session.caller_id === userId ? session.callee_id : session.caller_id;
      await createCallNotification(admin, otherUser, userId, session.id, 'call_ended', 'A Waves call has ended');
      try { await sendCallPush(admin, otherUser, { kind: 'call_ended', callSessionId: session.id, title: 'Call ended', body: 'Your Waves call has ended.' }); } catch (pushError) { console.warn('Call ended push failed:', pushError?.message || pushError); }
      return json({ ok: true, status: 'ended' });
    }

    return json({ error: 'Unsupported call action.' }, 400);
  } catch (error) {
    console.error('Waves call token function:', error);
    return json({ error: error?.message || 'The call could not be started.' }, 500);
  }
});

function callAgeSeconds(value: string) {
  return Math.max(0, (Date.now() - new Date(value).getTime()) / 1000);
}

async function createCallNotification(admin: any, recipientId: string, actorId: string, callId: string, kind: string, message: string) {
  const { error } = await admin.from('notifications').insert({ recipient_id: recipientId, actor_id: actorId, kind, entity_type: 'call_session', entity_id: callId, message });
  if (error) console.warn('Call notification could not be saved:', error.message);
}

async function markCallMissed(admin: any, session: any) {
  const now = new Date().toISOString();
  const { data: updated, error } = await admin.from('call_sessions').update({ status: 'missed', ended_at: now })
    .eq('id', session.id).eq('status', 'ringing').select('id').maybeSingle();
  if (error) throw error;
  if (updated) {
    await createCallNotification(admin, session.caller_id, session.callee_id, session.id, 'missed_call', 'Your call was not answered');
    await createCallNotification(admin, session.callee_id, session.caller_id, session.id, 'missed_call', 'You missed a Waves call');
    try {
      await Promise.all([
        sendCallPush(admin, session.caller_id, { kind: 'missed_call', callSessionId: session.id, title: 'Missed call', body: 'Your Waves call was not answered.' }),
        sendCallPush(admin, session.callee_id, { kind: 'missed_call', callSessionId: session.id, title: 'Missed call', body: 'You missed a Waves call.' }),
      ]);
    } catch (pushError) { console.warn('Missed call push failed:', pushError?.message || pushError); }
  }
}

async function issueToken(identity: string, roomName: string, callType: string) {
  const apiKey = Deno.env.get('LIVEKIT_API_KEY')!;
  const apiSecret = Deno.env.get('LIVEKIT_API_SECRET')!;
  const token = new AccessToken(apiKey, apiSecret, { identity, ttl: '30m' });
  token.addGrant({ roomJoin: true, room: roomName, canPublish: true, canSubscribe: true, canPublishData: true });
  return { token: await token.toJwt(), serverUrl: Deno.env.get('LIVEKIT_URL'), callType };
}

async function sendCallPush(admin: any, userId: string, payload: Record<string, string>) {
  const raw = Deno.env.get('FCM_SERVICE_ACCOUNT_JSON');
  if (!raw) {
    console.info('FCM_SERVICE_ACCOUNT_JSON is not configured; the call can still ring through Waves Realtime while the app is open.');
    return;
  }
  const { data: rows, error } = await admin.from('device_push_tokens').select('token, platform').eq('user_id', userId);
  if (error) throw error;
  if (!rows?.length) return;

  const account = JSON.parse(raw);
  if (!account.project_id || !account.client_email || !account.private_key) throw new Error('FCM service account JSON is missing project_id, client_email or private_key.');
  const privateKey = await importPKCS8(String(account.private_key).replace(/\\n/g, '\n'), 'RS256');
  const assertion = await new SignJWT({ scope: 'https://www.googleapis.com/auth/firebase.messaging' })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(account.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(privateKey);
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }),
  });
  const tokenJson = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenJson.access_token) throw new Error(tokenJson.error_description || tokenJson.error || 'Could not authorize with Firebase Cloud Messaging.');

  const data = Object.fromEntries(Object.entries(payload).map(([key, value]) => [key, String(value)]));
  const results = await Promise.all(rows.map(async (row: { token: string; platform: string }) => {
    const message: any = {
      message: {
        token: row.token,
        notification: { title: payload.title || 'Waves', body: payload.body || 'You have a new Waves notification.' },
        data,
        android: {
          priority: 'HIGH', ttl: '60s',
          notification: { channel_id: 'waves_calls', sound: 'default', tag: payload.callSessionId || 'waves-call' },
        },
        apns: {
          headers: { 'apns-priority': '10', 'apns-push-type': 'alert' },
          payload: { aps: { alert: { title: payload.title || 'Waves', body: payload.body || 'You have a new Waves notification.' }, sound: 'default' } },
        },
      },
    };
    const response = await fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
      method: 'POST', headers: { Authorization: `Bearer ${tokenJson.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
    });
    if (!response.ok) {
      const body = await response.text();
      console.warn(`FCM delivery to ${row.platform} failed:`, body);
    }
    return response.ok;
  }));
  if (results.some(Boolean)) console.info(`Waves call push sent to ${results.filter(Boolean).length} device(s).`);
}
