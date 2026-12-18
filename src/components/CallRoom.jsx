import React, { useState } from 'react';
import { AudioConference, LiveKitRoom, RoomAudioRenderer, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';

export default function CallRoom({ token, serverUrl, callType = 'audio', onClose }) {
  const [callError, setCallError] = useState('');
  const [connectionLost, setConnectionLost] = useState(false);
  const [connected, setConnected] = useState(false);
  const isVideo = callType === 'video';

  return <div className="waves-call-backdrop" role="dialog" aria-modal="true" aria-label={isVideo ? 'Waves video call' : 'Waves audio call'}>
    <div className="waves-call-shell">
      <div className="waves-call-topbar">
        <span className="waves-call-title"><strong>{isVideo ? 'Waves video call' : 'Waves audio call'}</strong><small className={connected ? 'is-connected' : 'is-connecting'}>{connected ? 'Connected' : connectionLost ? 'Connection interrupted' : 'Connecting…'}</small></span>
        <button type="button" onClick={onClose}>End call</button>
      </div>
      {!connected && !connectionLost && !callError && <div className="waves-call-connecting" role="status">Connecting to your Waves call…</div>}
      {callError && <div className="waves-call-error" role="alert">{callError}</div>}
      {connectionLost && <div className="waves-call-connection-lost" role="status">
        <strong>Connection interrupted</strong>
        <span>The call screen will stay open while Waves tries to reconnect. Check your network and permissions.</span>
        <button type="button" onClick={onClose}>End call</button>
      </div>}
      <LiveKitRoom
        token={token}
        serverUrl={serverUrl}
        connect={true}
        video={isVideo}
        audio={true}
        onDisconnected={() => { setConnected(false); setConnectionLost(true); }}
        onConnected={() => { setConnected(true); setConnectionLost(false); setCallError(''); }}
        onError={error => { setCallError(error?.message || 'The call connection failed. Check microphone/camera permission and network access.'); setConnectionLost(true); }}
        className="waves-livekit-room"
        data-lk-theme="default"
      >
        <RoomAudioRenderer />
        {isVideo ? <VideoConference /> : <AudioConference />}
      </LiveKitRoom>
    </div>
  </div>;
}
