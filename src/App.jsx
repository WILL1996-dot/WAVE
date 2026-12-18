import React, { useEffect, useRef, useState } from 'react';
import './waves-ui-overrides.css';
import AuthScreen from './components/AuthScreen.jsx';
import { getWavesDisplayName, supabase } from './lib/supabase.js';
import {
  addWavesPostComment, createWavesPage, createWavesPost, createWavesReel, createWavesStory, createWavesLiveSession, markWavesStoryViewed, shareWavesPost, toggleWavesSavedPost,
  loadWavesData, loadWavesChats, loadWavesSavedPosts, loadWavesConnectData, loadWavesPages, loadWavesMemberProfile, markWavesNotificationRead, markWavesConversationRead, deleteWavesPost,
  removeWavesFriend, respondWavesFriendRequest, saveWavesProfile, sendWavesFriendRequest,
  sendWavesMessage, toggleWavesPostLike, toggleWavesReelLike, addWavesReelComment, createWavesConversation, saveWavesConnectSwipe,
  markWavesReelViewed, loadWavesUnseenReelCount, markWavesAllNotificationsRead, markWavesFriendRequestsViewed, subscribeWavesPresence, voteWavesMessagePoll, loadWavesCallHistory,
} from './lib/social.js';
import CallRoom from './components/CallRoom.jsx';
import { registerWavesPush, unregisterWavesPush } from './lib/pushNotifications.js';

const PHOTOS = {
  me: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=180&q=85',
  ava: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=180&q=85',
  joy: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=180&q=85',
  dan: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=180&q=85',
  maya: 'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=180&q=85',
  sam: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=180&q=85',
  bella: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=180&q=85',
  kevin: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=180&q=85',
};

const navItems = [
  { id: 'feed', label: 'Feed', icon: 'home', hint: 'Your social world' },
  { id: 'connect', label: 'Connect', icon: 'heart', hint: 'Meet someone new' },
  { id: 'chats', label: 'Chats', icon: 'message', hint: 'Stay close' },
];

function Icon({ name, size = 20, strokeWidth = 1.8, className = '' }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', className, 'aria-hidden': true };
  const paths = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-7h6v7"/></>,
    heart: <path d="M20.8 8.6c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.6 4.6 0 0 1 12 6.3a4.6 4.6 0 0 1 8.8 2.3Z"/>,
    message: <><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-4.5a8.3 8.3 0 0 1-1.4-5A8.5 8.5 0 0 1 12 3h.5a8.5 8.5 0 0 1 8.5 8.5Z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.6-1.4-2.4L7.5 15a8 8 0 0 1 0-1.9l-1.4-1.2 1.4-2.4 1.7.6a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.6 1.4 2.4-1.4 1.2a8 8 0 0 1-.1 1.9Z"/></>,
    more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    image: <><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/></>,
    smile: <><circle cx="12" cy="12" r="9"/><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01"/></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></>,
    phone: <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 2.8a2 2 0 0 1-.6 1.9L7.7 9.7a16 16 0 0 0 6.6 6.6l1.3-1.3a2 2 0 0 1 1.9-.6l2.8.5a2 2 0 0 1 1.7 2Z"/>,
    video: <><rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/></>,
    close: <><path d="m18 6-12 12M6 6l12 12"/></>,
    expand: <><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M3 16v3a2 2 0 0 0 2 2h3"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    mic: <><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8"/></>,
    volume: <><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7m3-10a9 9 0 0 1 0 13"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    bookmark: <path d="M6 4h12v17l-6-4-6 4Z"/>,
    share: <><path d="M12 16V3m0 0L7 8m5-5 5 5"/><path d="M5 13v7h14v-7"/></>,
    comment: <><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5 9 9 0 0 1-4-.9L3 21l1.9-4.5a8.3 8.3 0 0 1-1.4-5A8.5 8.5 0 0 1 12 3h.5a8.5 8.5 0 0 1 8.5 8.5Z"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    sparkle: <><path d="m12 3 1.7 5.3L19 10l-5.3 1.7L12 17l-1.7-5.3L5 10l5.3-1.7Z"/><path d="m19 16 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/></>,
    compass: <><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/></>,
    logout: <><path d="M10 17l5-5-5-5M15 12H3"/><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6"/></>,
    filter: <><path d="M4 6h16M7 12h10m-7 6h4"/></>,
    globe: <><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="10" cy="7" r="4"/><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    user: <><path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="8" r="4"/></>,
    'clapperboard': <><path d="M4 4h16v16H4z"/><path d="m4 9 16-4M8 4l3 5m4-5 3 5"/></>,
    'radio': <><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8a6 6 0 0 1 0 8.4m-8.4 0a6 6 0 0 1 0-8.4m11.3-2.9a10 10 0 0 1 0 14.2m-14.2 0a10 10 0 0 1 0-14.2"/></>,
    'map-pin': <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    'calendar': <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    'bar-chart': <><path d="M4 20V10m8 10V4m8 16v-7"/><path d="M2 20h20"/></>,
  };
  return <svg {...common}>{paths[name] || paths.sparkle}</svg>;
}

function WaveMark({ light = false, small = false }) {
  return <span className={`wave-mark ${light ? 'wave-mark-light' : ''} ${small ? 'wave-mark-small' : ''}`} aria-hidden="true"><svg viewBox="0 0 36 28" fill="none"><path d="M2 14c4.1 0 4.1-8 8.2-8s4.1 16 8.2 16S22.5 6 26.6 6 30.7 14 34 14"/><path d="M2 21c4.1 0 4.1-5 8.2-5s4.1 10 8.2 10 4.1-10 8.2-10 4.1 5 7.4 5" opacity=".62"/></svg></span>;
}

function Avatar({ src, size = 'md', online = false, ring = false, alt = 'Profile' }) {
  return <span className={`avatar avatar-${size} ${ring ? 'avatar-ring' : ''} ${online ? 'avatar-online' : ''}`}><img src={src} alt={alt} /></span>;
}

function Brand({ light = false }) {
  return <div className={`brand ${light ? 'brand-light' : ''}`}><WaveMark light={light} /><span>Waves</span></div>;
}

function TopBar({ active, setActive, user, userEmail, userAvatar, unreadChats = 0, unreadNotifications = 0, onProfile, onSearch, onNotifications }) {
  const [accountOpen, setAccountOpen] = useState(false);
  const accountRef = useRef(null);

  useEffect(() => {
    if (!accountOpen) return undefined;
    const closeOnOutside = event => {
      if (accountRef.current && !accountRef.current.contains(event.target)) setAccountOpen(false);
    };
    const closeOnEscape = event => { if (event.key === 'Escape') setAccountOpen(false); };
    document.addEventListener('pointerdown', closeOnOutside);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [accountOpen]);

  return <header className="topbar">
    <div className="topbar-brand"><Brand /></div>
    <div className="topbar-switcher" role="tablist" aria-label="Waves spaces">
      {navItems.map(item => <button key={item.id} role="tab" aria-selected={active === item.id} className={`top-tab ${active === item.id ? 'active' : ''}`} onClick={() => setActive(item.id)}><Icon name={item.icon} size={18}/><span>{item.label}</span>{item.id === 'chats' && unreadChats > 0 && <b className="tab-count">{unreadChats > 99 ? '99+' : unreadChats}</b>}</button>)}
    </div>
    <div className="topbar-actions">
      <button className="icon-button top-search" aria-label="Search" title="Search Waves" onClick={onSearch}><Icon name="search"/></button>
      <button className="icon-button notification-button unread-icon-wrap" aria-label={`Notifications${unreadNotifications ? `, ${unreadNotifications} unread` : ''}`} title="Notifications" onClick={onNotifications}><Icon name="bell"/>{unreadNotifications > 0 && <b className="icon-unread-count">{unreadNotifications > 99 ? '99+' : unreadNotifications}</b>}</button>
      <div className="account-menu-wrap" ref={accountRef}>
        <button className="top-user" aria-expanded={accountOpen} aria-haspopup="menu" onClick={() => setAccountOpen(value => !value)} title="Account menu">
          <Avatar src={userAvatar || PHOTOS.me} size="sm" alt={`${user} profile photo`}/><span>{user}</span><Icon name="more" size={18}/>
        </button>
        {accountOpen && <div className="account-dropdown" role="menu">
          <div className="account-dropdown-heading"><Avatar src={userAvatar || PHOTOS.me} size="lg"/><span><strong>{user}</strong><small>{userEmail || 'Waves member'}</small></span></div>
          <button role="menuitem" onClick={() => { setAccountOpen(false); onProfile(); }}><Icon name="user" size={17}/> My profile</button>
          <button role="menuitem" onClick={() => { setAccountOpen(false); onProfile(); }}><Icon name="settings" size={17}/> Account settings</button>
        </div>}
      </div>
    </div>
  </header>;
}

const feedNavItems = [
  { id: 'home', label: 'Home', icon: 'home' },
  { id: 'reels', label: 'Reels', icon: 'video' },
  { id: 'friends', label: 'Friends', icon: 'users' },
  { id: 'notifications', label: 'Notifications', icon: 'bell' },
  { id: 'profile', label: 'Profile', icon: 'user' },
];

function FeedNavigation({ section, onSelect, onCreate, unreadReels = 0, unreadFriends = 0, unreadNotifications = 0 }) {
  const [createOpen, setCreateOpen] = useState(false);
  const createRef = useRef(null);
  const actions = [
    { id: 'post', label: 'Create post', icon: 'plus' },
    { id: 'story', label: 'Create story', icon: 'image' },
    { id: 'reel', label: 'Create reel', icon: 'video' },
    { id: 'live', label: 'Go live', icon: 'radio' },
    { id: 'page', label: 'Create or use a Page', icon: 'globe' },
  ];
  useEffect(() => {
    if (!createOpen) return undefined;
    const closeOnOutside = event => {
      if (createRef.current && !createRef.current.contains(event.target)) setCreateOpen(false);
    };
    const closeOnEscape = event => { if (event.key === 'Escape') setCreateOpen(false); };
    document.addEventListener('pointerdown', closeOnOutside, true);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutside, true);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [createOpen]);
  return <nav className="feed-navigation" aria-label="Feed navigation">
    <div className="feed-navigation-inner">
      <div className="feed-navigation-tabs" role="tablist" aria-label="Feed sections">
        {feedNavItems.map(item => <button key={item.id} role="tab" aria-selected={section === item.id} className={`feed-navigation-tab ${section === item.id ? 'active' : ''}`} onClick={() => onSelect(item.id)}>
          <Icon name={item.icon} size={19}/><span>{item.label}</span>{(item.id === 'reels' ? unreadReels : item.id === 'friends' ? unreadFriends : item.id === 'notifications' ? unreadNotifications : 0) > 0 && <b className="feed-tab-count">{Math.min(99, item.id === 'reels' ? unreadReels : item.id === 'friends' ? unreadFriends : unreadNotifications)}</b>}
        </button>)}
      </div>
      <div className="feed-create-wrap" ref={createRef}>
        <button className="feed-create-button" aria-expanded={createOpen} aria-haspopup="menu" aria-controls="waves-feed-create-menu" onClick={() => setCreateOpen(value => !value)}><Icon name="plus" size={18}/><span>Create</span></button>
        {createOpen && <div className="feed-create-menu" id="waves-feed-create-menu" role="menu">
          {actions.map(action => <button key={action.id} role="menuitem" onClick={() => { setCreateOpen(false); onCreate(action.id); }}><span><Icon name={action.icon} size={17}/></span>{action.label}</button>)}
        </div>}
      </div>
    </div>
  </nav>;
}

function SideNav({ active, setActive, onProfile, onSaved, onPages, onExplore, user, userAvatar, username }) {
  return <aside className="left-sidebar">
    <div className="sidebar-section-label">YOUR WAVES</div>
    <div className="side-switcher">
      {navItems.map((item, i) => <button key={item.id} onClick={() => setActive(item.id)} className={`side-nav-item ${active === item.id ? `selected selected-${item.id}` : ''}`}><span className="side-icon"><Icon name={item.icon} size={20}/></span><span className="side-nav-copy"><strong>{item.label}</strong><small>{item.hint}</small></span>{active === item.id && <span className="side-active-dot"/>}</button>)}
    </div>
    <div className="sidebar-divider"/>
    <div className="sidebar-section-label">YOUR SPACE</div>
    <button className="side-link" onClick={onProfile}><span className="side-link-icon"><Icon name="settings" size={18}/></span> My profile</button>
    <button className="side-link" onClick={onPages}><span className="side-link-icon"><Icon name="globe" size={18}/></span> Pages <span className="side-link-plus">+</span></button>
    <button className="side-link" onClick={onSaved}><span className="side-link-icon"><Icon name="bookmark" size={18}/></span> Saved posts</button>
    <button className="side-link" onClick={onExplore}><span className="side-link-icon"><Icon name="compass" size={18}/></span> Explore</button>
    <div className="sidebar-bottom-card">
      <div className="mini-wave"><WaveMark /></div>
      <strong>Good things flow here.</strong>
      <span>Make every connection count.</span>
      <div className="sidebar-card-bars"><i/><i/><i/><i/><i/></div>
    </div>
    <button className="sidebar-profile" onClick={onProfile}><Avatar src={userAvatar || PHOTOS.me} size="md"/><span><strong>{user}</strong><small>{username ? `@${username}` : 'Waves member'}</small></span><Icon name="more" size={18}/></button>
  </aside>;
}

function RightSidebar({ setActive, people = [], onAddFriend, onSeeAllFriends, onSearch }) {
  const suggestions = people.slice(0, 3);
  return <aside className="right-sidebar">
    <button className="right-search-box" type="button" onClick={onSearch}><Icon name="search" size={18}/><span>Search Waves</span></button>
    <section className="right-panel"><div className="panel-heading"><h3>People you may know</h3><button onClick={onSeeAllFriends}>See all</button></div>{suggestions.map((s) => <div className="suggestion-row" key={s.id}><Avatar src={s.photo || PHOTOS.me} size="md"/><div className="suggestion-copy"><strong>{s.name}</strong><small>{s.mutual}</small></div><button className="add-person" aria-label={`Add ${s.name}`} onClick={() => onAddFriend(s)}><Icon name="plus" size={17}/></button></div>)}{!suggestions.length && <small className="feed-demo-note">Suggestions will appear as more people join Waves.</small>}</section>
    <section className="right-panel waves-discovery-panel"><div className="panel-heading"><h3>Keep your Waves active</h3><Icon name="waves" size={18}/></div><p>Share a moment, add a friend or start a conversation. Your activity will appear here as the community grows.</p><button className="feed-outline-action" onClick={() => setActive('connect')}>Discover people <Icon name="arrow" size={15}/></button></section>
    <div className="footer-links">About · Privacy · Terms · Help<br/>© 2026 Waves Social</div>
  </aside>;
}

function StoryRail({ onCreate, onOpenStory, ownStory, stories = [], userAvatar }) {
  const visibleStories = stories.filter(story => story.id !== ownStory?.id);
  const storyMedia = story => {
    if (story.mediaType?.startsWith('video/') && story.mediaUrl) {
      return <video src={story.mediaUrl} muted playsInline autoPlay loop preload="metadata" />;
    }
    return <img src={story.mediaUrl || story.image || PHOTOS.me} alt="" loading="lazy" />;
  };

  return <section className="stories-card" aria-label="Waves stories">
    <div className="stories-head">
      <div><strong>Stories</strong><span>Moments from your Waves circle</span></div>
      <button type="button" onClick={onCreate}>Create story <Icon name="arrow" size={14}/></button>
    </div>
    <div className="stories-list">
      <button type="button" className="story-item story-item-create" onClick={() => ownStory ? onOpenStory({ ...ownStory, name: 'Your story', image: userAvatar || PHOTOS.me }) : onCreate()} aria-label="Create or view your story">
        <span className="story-card-media story-create-media">
          <img src={ownStory?.mediaUrl || userAvatar || PHOTOS.me} alt="Your story" loading="lazy" />
          <i className="story-create-plus"><Icon name="plus" size={21}/></i>
        </span>
        <span className="story-card-caption">{ownStory ? 'Your story' : 'Create story'}</span>
      </button>
      {visibleStories.map(story => (
        <button type="button" className="story-item" key={story.id} onClick={() => onOpenStory(story)} aria-label={`View ${story.name}'s story`}>
          <span className="story-card-media">
            {storyMedia(story)}
            <i className="story-card-shade" />
            <span className="story-card-avatar"><img src={story.image || story.avatar || PHOTOS.me} alt="" /></span>
            <strong className="story-card-name">{story.name}</strong>
          </span>
        </button>
      ))}
      {!visibleStories.length && !ownStory && <button type="button" className="story-item story-item-empty" onClick={onCreate}><span className="story-card-media"><img src={PHOTOS.joy} alt=""/><i className="story-card-shade"/><strong className="story-card-name">Share your first moment</strong></span></button>}
    </div>
  </section>;
}

function CreatePost({ user, userAvatar, onAdd, onCreate, activePage, onClearPage }) {
  const [text, setText] = useState('');
  const [expanded, setExpanded] = useState(false);
  const submit = () => { if (!text.trim()) return; onAdd(text.trim()); setText(''); setExpanded(false); };
  return <section className={`create-post-card ${expanded ? 'composer-expanded' : ''}`}>
    {activePage && <div className="active-page-posting"><Icon name="globe" size={15}/><span>Posting as <strong>{activePage.name}</strong></span><button type="button" onClick={onClearPage}>Switch to personal profile</button></div>}
    <div className="create-post-top"><Avatar src={userAvatar || PHOTOS.me} size="md"/><button className="composer-trigger" onClick={() => setExpanded(true)}>What’s flowing through your mind, {user.split(' ')[0]}?</button></div>
    {expanded && <textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="Share something with your Waves community…" rows={3}/>}
    <div className="composer-actions"><div><button onClick={() => onCreate('post')}><span className="composer-action-icon photo-action"><Icon name="image" size={18}/></span> Photo / Video</button><button onClick={() => setExpanded(true)}><span className="composer-action-icon mood-action"><Icon name="smile" size={18}/></span> Feeling</button></div>{expanded && <button className="small-publish" onClick={submit} disabled={!text.trim()}>Publish</button>}</div>
  </section>;
}

function PostCard({ post, onLike, onComment, onSave, onShare, onDelete, onOpen, isOwner = false }) {
  const [showComments, setShowComments] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsRef = useRef(null);
  useEffect(() => {
    if (!optionsOpen) return undefined;
    const close = event => { if (optionsRef.current && !optionsRef.current.contains(event.target)) setOptionsOpen(false); };
    const escape = event => { if (event.key === 'Escape') setOptionsOpen(false); };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', escape); };
  }, [optionsOpen]);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const submitComment = async () => {
    if (!comment.trim() || busy) return;
    setBusy(true);
    try { await onComment(post.id, comment.trim()); setComment(''); }
    finally { setBusy(false); }
  };
  return <article className="post-card" id={`post-${post.id}`}>
    <div className="post-header"><Avatar src={post.avatar || PHOTOS.me} size="md"/><div className="post-author"><strong>{post.name}</strong><small>{post.handle} <span>·</span> {post.time}</small></div>{onOpen && <button type="button" className="post-open-icon" aria-label="Open post full screen" title="Open post" onClick={() => onOpen(post)}><Icon name="expand" size={17}/></button>}<div className="post-options-wrap" ref={optionsRef}><button className="icon-button post-more" aria-label="Post options" aria-expanded={optionsOpen} onClick={() => setOptionsOpen(value => !value)}><Icon name="more"/></button>{optionsOpen && <div className="post-options-menu"><button onClick={() => { onSave(post.id, post.isSaved); setOptionsOpen(false); }}>{post.isSaved ? 'Remove saved post' : 'Save post'}</button>{isOwner && <button className="post-delete-option" onClick={() => { setOptionsOpen(false); onDelete(post); }}>Delete post</button>}</div>}</div></div>
    {post.text && <p className="post-text">{post.text}</p>}
    {post.mediaUrl && <div className="post-image post-image-open" role="button" tabIndex={0} aria-label="Open post full screen" onClick={() => onOpen?.(post)} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen?.(post); } }}>{post.mediaType?.startsWith('video/') ? <video src={post.mediaUrl} muted playsInline preload="metadata" /> : <img src={post.mediaUrl} alt="Shared post" loading="lazy"/>}<span className="post-open-hint"><Icon name="expand" size={17}/></span></div>}
    <div className="post-reactions"><span><i className="reaction-heart">♥</i><i className="reaction-wow">✦</i> {post.likes || 0} likes</span><span>{post.comments || 0} comments</span></div>
    <div className="post-action-row"><button className={post.liked ? 'action-liked' : ''} onClick={() => onLike(post.id, post.liked)}><Icon name="heart" size={18}/><span>{post.liked ? 'Liked' : 'Like'}</span></button><button onClick={() => setShowComments(v => !v)}><Icon name="comment" size={18}/><span>Comment</span></button><button onClick={() => onShare(post)}><Icon name="share" size={18}/><span>Share</span></button><button className={post.isSaved ? 'action-saved' : 'save-action'} onClick={() => onSave(post.id, post.isSaved)} aria-label={post.isSaved ? 'Unsave post' : 'Save post'}><Icon name="bookmark" size={17}/></button></div>
    {showComments && <div className="inline-comments">
      {(post.commentItems || []).map(item => <div className="comment-preview" key={item.id}><Avatar src={item.avatar || PHOTOS.me} size="xs"/><p><strong>{item.name}</strong> {item.body}</p></div>)}
      {!post.commentItems?.length && <small className="feed-demo-note">No comments yet. Start the conversation.</small>}
      <div className="comment-input"><input value={comment} onChange={e => setComment(e.target.value)} placeholder="Write a comment…" onKeyDown={e => { if (e.key === 'Enter') submitComment(); }}/><button disabled={!comment.trim() || busy} onClick={submitComment}><Icon name="send" size={16}/></button></div>
    </div>}
  </article>;
}

function PostFullscreenViewer({ post, onClose, onLike, onComment, onSave, onShare }) {
  const [comment, setComment] = useState('');
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!post) return undefined;
    const close = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [post, onClose]);
  if (!post) return null;
  const submit = async () => {
    if (!comment.trim() || busy) return;
    setBusy(true);
    try { await onComment(post.id, comment.trim()); setComment(''); }
    finally { setBusy(false); }
  };
  return <div className="post-fullscreen-backdrop" role="dialog" aria-modal="true" aria-label="Post viewer" onClick={onClose}>
    <button className="post-fullscreen-close" type="button" aria-label="Close post" onClick={onClose}><Icon name="close" size={23}/></button>
    <article className="post-fullscreen-panel" onClick={event => event.stopPropagation()}>
      <div className="post-fullscreen-media">
        {post.mediaUrl
          ? (post.mediaType?.startsWith('video/') ? <video src={post.mediaUrl} controls autoPlay playsInline /> : <img src={post.mediaUrl} alt="Post media" />)
          : <div className="post-fullscreen-text-only">{post.text || 'Waves post'}</div>}
      </div>
      <div className="post-fullscreen-details">
        <div className="post-fullscreen-author"><Avatar src={post.avatar || PHOTOS.me} size="md"/><span><strong>{post.name}</strong><small>{post.handle} · {post.time}</small></span></div>
        {post.text && <p className="post-fullscreen-caption">{post.text}</p>}
        <div className="post-fullscreen-actions">
          <button type="button" className={post.liked ? 'is-liked' : ''} onClick={() => onLike(post.id, post.liked)}><Icon name="heart" size={21}/><span>{post.likes || 0}</span></button>
          <button type="button" onClick={() => setCommentsOpen(value => !value)}><Icon name="comment" size={21}/><span>{post.comments || 0}</span></button>
          <button type="button" onClick={() => onShare(post)}><Icon name="share" size={21}/><span>Share</span></button>
          <button type="button" className={post.isSaved ? 'is-saved' : ''} onClick={() => onSave(post.id, post.isSaved)}><Icon name="bookmark" size={21}/><span>{post.isSaved ? 'Saved' : 'Save'}</span></button>
        </div>
        {commentsOpen && <div className="post-fullscreen-comments">
          {(post.commentItems || []).map(item => <div className="comment-preview" key={item.id}><Avatar src={item.avatar || PHOTOS.me} size="xs"/><p><strong>{item.name}</strong> {item.body}</p></div>)}
          <div className="comment-input"><input value={comment} onChange={event => setComment(event.target.value)} placeholder="Write a comment…" onKeyDown={event => event.key === 'Enter' && submit()}/><button type="button" disabled={!comment.trim() || busy} onClick={submit}><Icon name="send" size={16}/></button></div>
        </div>}
      </div>
    </article>
  </div>;
}

function PeopleYouMayKnowStrip({ people = [], sent = [], onAddFriend, onViewProfile, onSeeAll }) {
  const [dismissed, setDismissed] = useState([]);
  const visible = people.filter(person => person?.id && !dismissed.includes(person.id)).slice(0, 8);
  if (!visible.length) return null;
  return <section className="waves-people-strip feed-inline-people-strip">
    <div className="waves-people-strip-head">
      <div><span className="welcome-eyebrow">GROW YOUR CIRCLE</span><h2><Icon name="users" size={18}/> People you may know</h2></div>
      <button type="button" onClick={onSeeAll}>See all <Icon name="arrow" size={14}/></button>
    </div>
    <div className="waves-people-strip-track">
      {visible.map(person => {
        const requestSent = sent.includes(person.id);
        return <article className="waves-person-card" key={person.id}>
          <button type="button" className="waves-person-card-photo" onClick={() => onViewProfile?.(person.id)} aria-label={`View ${person.name}'s profile`}><Avatar src={person.photo || PHOTOS.me} size="xl"/></button>
          <button type="button" className="waves-person-card-name" onClick={() => onViewProfile?.(person.id)}>{person.name}</button>
          <small>{person.mutual || 'Suggested for you'}</small>
          <div className="waves-person-card-actions">
            <button type="button" className="waves-person-add" disabled={requestSent} onClick={() => onAddFriend?.(person)}>{requestSent ? 'Request sent' : 'Add friend'}</button>
            <button type="button" className="waves-person-dismiss" onClick={() => setDismissed(items => [...items, person.id])}>Remove</button>
          </div>
        </article>;
      })}
    </div>
  </section>;
}

function FriendsView({ data = { requests: [], friends: [], suggestions: [], sent: [] }, onAccept, onDecline, onAdd, onRemove, onNotice, onViewProfile, onOpenRequests }) {
  const [friendsTab, setFriendsTab] = useState('requests');
  const requests = data.requests || [];
  const friends = data.friends || [];
  const suggestions = data.suggestions || [];
  const sent = data.sent || [];
  const profileButton = person => <button type="button" className="member-name-button" onClick={() => onViewProfile?.(person.id)}>{person.name}</button>;
  useEffect(() => { if (friendsTab === 'requests') onOpenRequests?.(); }, [friendsTab]);
  return <div className="feed-section-page friends-page">
    <div className="feed-section-heading"><div><span className="welcome-eyebrow">YOUR CIRCLE</span><h1>Friends</h1><p>Build your circle on Waves. Friend connections are separate from Connect matches.</p></div><span className="feed-section-icon"><Icon name="users" size={23}/></span></div>
    <div className="friends-tabs"><button className={friendsTab === 'requests' ? 'selected' : ''} onClick={() => setFriendsTab('requests')}>Friend requests <b>{requests.length}</b></button><button className={friendsTab === 'suggestions' ? 'selected' : ''} onClick={() => setFriendsTab('suggestions')}>People you may know</button><button className={friendsTab === 'friends' ? 'selected' : ''} onClick={() => setFriendsTab('friends')}>Your friends <b>{friends.length}</b></button></div>
    {friendsTab === 'requests' ? <section className="friends-list-panel"><div className="panel-title-row"><h2>Requests for you</h2><span>{requests.length} pending</span></div>{requests.length ? requests.map(person => <div className="friend-row" key={person.id}><button className="member-avatar-button" onClick={() => onViewProfile?.(person.userId)}><Avatar src={person.photo || PHOTOS.me} size="lg"/></button><div className="friend-row-copy">{profileButton({...person, id: person.userId})}<small>{person.mutual} · Requested {person.since}</small></div><div className="friend-row-actions"><button className="friend-primary" onClick={() => onAccept(person)}>Confirm</button><button className="friend-secondary" onClick={() => onDecline(person)}>Delete</button></div></div>) : <div className="feed-empty-state"><Icon name="check" size={23}/><strong>You’re all caught up</strong><span>No pending friend requests.</span></div>}</section> : friendsTab === 'suggestions' ? <section className="friends-list-panel"><div className="panel-title-row"><h2>People you may know</h2><span>Waves members</span></div>{suggestions.length ? suggestions.map(person => <div className="friend-row" key={person.id}><button className="member-avatar-button" onClick={() => onViewProfile?.(person.id)}><Avatar src={person.photo || PHOTOS.me} size="lg"/></button><div className="friend-row-copy">{profileButton(person)}<small>{person.mutual}</small></div><div className="friend-row-actions"><button className="friend-primary" disabled={sent.includes(person.id)} onClick={() => onAdd(person)}>{sent.includes(person.id) ? 'Request sent' : 'Add friend'}</button></div></div>) : <div className="feed-empty-state"><Icon name="users" size={23}/><strong>No suggestions right now</strong><span>New Waves members will appear here.</span></div>}</section> : <section className="friends-list-panel"><div className="panel-title-row"><h2>Your friends</h2><span>{friends.length} friends</span></div>{friends.length ? friends.map(person => <div className="friend-row" key={person.id}><button className="member-avatar-button" onClick={() => onViewProfile?.(person.id)}><Avatar src={person.photo || PHOTOS.me} size="lg" online={person.online}/></button><div className="friend-row-copy">{profileButton(person)}<small>Connected on Waves</small></div><div className="friend-row-actions"><button className="friend-secondary" onClick={() => onViewProfile?.(person.id)}>View profile</button><button className="friend-secondary" onClick={() => onRemove(person)}>Remove friend</button></div></div>) : <div className="feed-empty-state"><Icon name="users" size={23}/><strong>Your circle is waiting</strong><span>Accept or send friend requests to build your circle.</span></div>}</section>}
  </div>;
}

function ReelsView({ onCreate, createdReels = [], onLike, onComment, onShare, onView, requestedReelId, onViewProfile, onAddFriend, onExit, onSearch, friendsData = {}, currentUserId }) {
  const [current, setCurrent] = useState(0);
  const [commentOpen, setCommentOpen] = useState(false);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const touchY = useRef(null);
  const wheelLock = useRef(0);
  const videoRef = useRef(null);
  const reels = createdReels;
  const reel = reels[current] || null;

  useEffect(() => { if (current >= reels.length) setCurrent(Math.max(0, reels.length - 1)); }, [reels.length, current]);
  useEffect(() => { if (reel?.id) onView?.(reel.id); setPaused(false); setCommentOpen(false); setComment(''); }, [reel?.id]);
  useEffect(() => {
    if (!requestedReelId || !reels.length) return;
    const targetIndex = reels.findIndex(item => item.id === requestedReelId);
    if (targetIndex >= 0) setCurrent(targetIndex);
  }, [requestedReelId, reels]);
  useEffect(() => {
    const onKey = event => {
      if (event.key === 'ArrowDown') { event.preventDefault(); setCurrent(value => Math.min(reels.length - 1, value + 1)); }
      if (event.key === 'ArrowUp') { event.preventDefault(); setCurrent(value => Math.max(0, value - 1)); }
      if (event.key === 'Escape') onExit?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reels.length, onExit]);

  const move = direction => setCurrent(value => Math.max(0, Math.min(reels.length - 1, value + direction)));
  const onTouchStart = event => { touchY.current = event.touches?.[0]?.clientY ?? null; };
  const onTouchEnd = event => {
    if (touchY.current == null) return;
    const delta = (event.changedTouches?.[0]?.clientY ?? touchY.current) - touchY.current;
    if (Math.abs(delta) > 55) move(delta < 0 ? 1 : -1);
    touchY.current = null;
  };
  const onWheel = event => {
    const now = Date.now();
    if (Math.abs(event.deltaY) < 18 || now - wheelLock.current < 600) return;
    wheelLock.current = now;
    move(event.deltaY > 0 ? 1 : -1);
  };
  const togglePlayback = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) { video.play().catch(() => {}); setPaused(false); }
    else { video.pause(); setPaused(true); }
  };
  const submitComment = async () => {
    if (!comment.trim() || !reel || busy) return;
    setBusy(true);
    try { await onComment(reel.id, comment.trim()); setComment(''); }
    finally { setBusy(false); }
  };

  return <div className="feed-section-page reels-page reels-fullscreen" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onWheel={onWheel}>
    <div className="reels-fullscreen-topbar">
      <button type="button" onClick={onExit} aria-label="Back to Feed"><Icon name="arrow" size={21}/></button>
      <strong>Reels</strong>
      <span className="reels-top-count">{reels.length ? `${current + 1} / ${reels.length}` : ''}</span>
      <button type="button" onClick={onSearch} aria-label="Search Waves"><Icon name="search" size={21}/></button>
    </div>
    {reel ? <>
      <article className="reel-fullscreen-stage" key={reel.id}>
        {reel.mediaUrl ? <video ref={videoRef} className="reel-fullscreen-video" src={reel.mediaUrl} playsInline autoPlay loop muted={muted} onClick={togglePlayback} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} /> : <div className="reel-no-media"><Icon name="video" size={44}/><strong>Waves Reel</strong><span>This Reel has no video attached.</span></div>}
        <div className="reel-fullscreen-shade"/>
        {paused && <button type="button" className="reel-play-overlay" onClick={togglePlayback} aria-label="Play Reel"><span>▶</span></button>}
        <div className="reel-fullscreen-right-actions">
          <button type="button" className={reel.liked ? 'reel-liked' : ''} onClick={() => onLike(reel.id, reel.liked)}><Icon name="heart" size={29}/><small>{reel.likes || 'Like'}</small></button>
          <button type="button" onClick={() => setCommentOpen(value => !value)}><Icon name="comment" size={29}/><small>{reel.comments || '0'}</small></button>
          <button type="button" onClick={() => onShare?.({ ...reel, shareKind: 'reel', text: reel.caption || '' })}><Icon name="share" size={29}/><small>Share</small></button>
          <button type="button" onClick={() => setMuted(value => !value)} aria-label={muted ? 'Unmute Reel' : 'Mute Reel'}><Icon name={muted ? 'mic' : 'volume'} size={25}/><small>{muted ? 'Sound off' : 'Sound on'}</small></button>
        </div>
        <div className="reel-fullscreen-copy">
          <button type="button" className="reel-creator-link" onClick={() => reel.ownerId && onViewProfile?.(reel.ownerId)}>
            <Avatar src={reel.avatar || reel.image || PHOTOS.me} size="sm"/><strong>{reel.creator || 'Waves member'}</strong>
          </button>
          {reel.ownerId && reel.ownerId !== currentUserId && (() => {
            const alreadyFriend = (friendsData.friends || []).some(person => person.id === reel.ownerId);
            const requestSent = (friendsData.sent || []).includes(reel.ownerId);
            return <button type="button" className="reel-add-friend" disabled={alreadyFriend || requestSent} onClick={() => onAddFriend?.({ id: reel.ownerId, name: reel.creator || 'Waves member', photo: reel.avatar || '' })}>{alreadyFriend ? 'Friends' : requestSent ? 'Request sent' : 'Add friend'}</button>;
          })()}
          {reel.caption && <p>{reel.caption}</p>}
          <small><Icon name="music" size={14}/> {reel.audio || 'Original audio'}</small>
        </div>
        <div className="reel-fullscreen-dots"><span>{current + 1}</span><i/> <span>{reels.length}</span></div>
        <button type="button" className="reel-next-zone reel-prev-zone" onClick={() => move(-1)} disabled={current === 0} aria-label="Previous Reel"/>
        <button type="button" className="reel-next-zone reel-next-zone-button" onClick={() => move(1)} disabled={current >= reels.length - 1} aria-label="Next Reel"/>
      </article>
      {commentOpen && <div className="reel-comments-sheet" onClick={event => event.stopPropagation()}>
        <div className="reel-comments-sheet-head"><strong>Comments</strong><button type="button" onClick={() => setCommentOpen(false)}><Icon name="close"/></button></div>
        <div className="comment-input"><input value={comment} onChange={event => setComment(event.target.value)} placeholder="Write a comment…" onKeyDown={event => event.key === 'Enter' && submitComment()}/><button type="button" disabled={!comment.trim() || busy} onClick={submitComment}><Icon name="send" size={16}/></button></div>
      </div>}
    </> : <div className="feed-empty-state reel-empty"><Icon name="video" size={28}/><strong>No Reels yet</strong><span>Share the first short video with your Waves community.</span><button className="primary-button" onClick={onCreate}><Icon name="plus" size={16}/> Create your first Reel</button></div>}
  </div>;
}

function NotificationsView({ notifications = [], onNavigate, onRead, onOpen }) {
  useEffect(() => { onOpen?.(); }, []);
  return <div className="feed-section-page notifications-page">
    <div className="feed-section-heading"><div><span className="welcome-eyebrow">UPDATES</span><h1>Notifications</h1><p>Important activity from your friends, posts and Pages.</p></div><span className="feed-section-icon"><Icon name="bell" size={23}/></span></div>
    <section className="notification-list-panel"><div className="panel-title-row"><h2>Recent</h2><span>{notifications.filter(item => !item.isRead).length} unread</span></div>
      {notifications.length ? notifications.map(item => <button key={item.id} className={`feed-notification-row ${item.isRead ? '' : 'unread'}`} onClick={() => { onRead(item.id); onNavigate(item); }}><Avatar src={item.photo || PHOTOS.me} size="lg"/><span className="feed-notification-copy"><strong>{item.title}</strong><small>{item.time}</small></span>{!item.isRead && <span className="notification-unread-dot"/>}</button>) : <div className="feed-empty-state"><Icon name="bell" size={23}/><strong>You’re all caught up</strong><span>New activity will appear here.</span></div>}
    </section>
  </div>;
}

function StoryViewer({ story, onClose }) {
  useEffect(() => {
    if (!story) return undefined;
    const close = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [story, onClose]);
  if (!story) return null;
  return <div className="modal-backdrop story-viewer-backdrop" onClick={onClose}>
    <div className="story-viewer-card" onClick={event => event.stopPropagation()}>
      {story.mediaType?.startsWith('video/') && story.mediaUrl
        ? <video className="story-viewer-video" src={story.mediaUrl} controls playsInline autoPlay />
        : <img className="story-viewer-image" src={story.mediaUrl || story.image || PHOTOS.me} alt="Story" />}
      <div className="story-viewer-shade"/>
      <button className="story-viewer-close" onClick={onClose} aria-label="Close story"><Icon name="close"/></button>
      <div className="story-viewer-name"><Avatar src={story.image || story.avatar || PHOTOS.me} size="sm"/><strong>{story.name}</strong><small>Waves story</small></div>
      {story.text && <p>{story.text}</p>}
      <span className="story-viewer-caption">Available for 24 hours</span>
    </div>
  </div>;
}

function PagesView({ pages = [], posts = [], onCreate, onUsePage, onPostPage, onShare, onLike, onComment, onSave, onDelete, ownProfileId }) {
  const [selectedPageId, setSelectedPageId] = useState(null);
  const selectedPage = pages.find(page => page.id === selectedPageId) || null;
  const pagePosts = posts.filter(post => post.pageId === selectedPageId);
  if (selectedPage) return <div className="feed-section-page pages-directory-page">
    <div className="pages-back-row"><button className="feed-outline-action" onClick={() => setSelectedPageId(null)}>← All Pages</button><button className="feed-outline-action" onClick={() => onUsePage(selectedPage)} disabled={!selectedPage.canPost}>{selectedPage.canPost ? 'Use this Page' : 'View only'}</button></div>
    <section className="public-page-header"><div className="public-page-cover"><Icon name="globe" size={32}/></div><div className="public-page-info"><span className="welcome-eyebrow">WAVES PAGE · {selectedPage.category || 'COMMUNITY'}</span><h1>{selectedPage.name}</h1><p>{selectedPage.description || 'A Page on Waves.'}</p><small>{selectedPage.is_public ? 'Public Page' : 'Private Page'}</small></div>{selectedPage.canPost && <button className="primary-button" onClick={() => onPostPage(selectedPage)}>Create Page post</button>}</section>
    <div className="feed-filter-row"><div><strong>Page posts</strong><span> · {pagePosts.length} posts</span></div></div>
    {pagePosts.length ? pagePosts.map(post => <PostCard key={post.id} post={post} onLike={onLike} onComment={onComment} onSave={onSave} onShare={onShare} onDelete={onDelete} isOwner={post.authorId === ownProfileId}/>) : <div className="feed-empty-state"><Icon name="file-text" size={26}/><strong>This Page has no posts yet</strong><span>When this Page publishes updates, they will appear here.</span>{selectedPage.canPost && <button className="primary-button" onClick={() => onPostPage(selectedPage)}>Publish the first post</button>}</div>}
  </div>;
  return <div className="feed-section-page pages-directory-page"><div className="feed-section-heading"><div><span className="welcome-eyebrow">YOUR COMMUNITIES</span><h1>Pages</h1><p>View your Pages and discover public Waves Pages.</p></div><button className="primary-button" onClick={onCreate}><Icon name="plus" size={16}/> Create Page</button></div>
    {pages.length ? <div className="pages-directory-grid">{pages.map(page => <article className="waves-page-card" key={page.id}><div className="waves-page-card-banner"><Icon name="globe" size={26}/></div><div className="waves-page-card-body"><span>{page.category || 'Community'}{page.canPost ? ' · You manage this Page' : ' · Public Page'}</span><h3>{page.name}</h3><p>{page.description || 'A Page on Waves.'}</p><div><button className="feed-secondary-button" onClick={() => setSelectedPageId(page.id)}>View Page</button>{page.canPost && <button className="primary-button" onClick={() => onUsePage(page)}>Use Page</button>}</div></div></article>)}</div> : <div className="feed-empty-state"><Icon name="globe" size={27}/><strong>No Pages yet</strong><span>Create your first Page. Public Pages will also appear here after they are created.</span><button className="primary-button" onClick={onCreate}>Create a Page</button></div>}
  </div>;
}

function FeedView({ user, posts, setActive, section, setSection, profile, onSave, onLogout, onCreate, onNotice, onSearch, ownStory, stories, createdReels, friendsData, notifications, onPublishPost, onLikePost, onCommentPost, onAcceptFriend, onDeclineFriend, onAddFriend, onRemoveFriend, onReadNotification, onOpenNotifications, onOpenFriendRequests, onViewReel, onLikeReel, onCommentReel, onSavePost, onSharePost, onViewStory, onDeletePost, onViewProfile, sharedReelId, profileStats, savedPosts = [], pages = [], onCreatePage, onUsePage, onPostPage, activePage, onClearPage }) {
  const [storyToView, setStoryToView] = useState(null);
  const [postToView, setPostToView] = useState(null);
  const addPost = text => onPublishPost({ text });
  if (section === 'reels') return <ReelsView onCreate={() => onCreate('reel')} createdReels={createdReels} onLike={onLikeReel} onComment={onCommentReel} onShare={onSharePost} onView={onViewReel} requestedReelId={sharedReelId} onViewProfile={onViewProfile} onAddFriend={onAddFriend} onExit={() => setSection('home')} onSearch={onSearch} friendsData={friendsData} currentUserId={profile?.id}/>;
  if (section === 'pages') return <PagesView pages={pages} posts={posts} onCreate={onCreatePage} onUsePage={onUsePage} onPostPage={onPostPage} onShare={onSharePost} onLike={onLikePost} onComment={onCommentPost} onSave={onSavePost} onDelete={onDeletePost} ownProfileId={profile?.id}/>;
  if (section === 'friends') return <FriendsView data={friendsData} onAccept={onAcceptFriend} onDecline={onDeclineFriend} onAdd={onAddFriend} onRemove={onRemoveFriend} onNotice={onNotice} onViewProfile={onViewProfile} onOpenRequests={onOpenFriendRequests}/>;
  if (section === 'notifications') return <NotificationsView notifications={notifications} onNavigate={item => { if (item.target === 'connect') setActive('connect'); else setSection(item.target); if (item.entityId && item.entityType === 'post') window.setTimeout(() => document.getElementById(`post-${item.entityId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 220); }} onRead={onReadNotification} onOpen={onOpenNotifications}/>;
  if (section === 'profile') return <ProfileView user={user} userEmail={profile?.email} profile={profile} onSave={onSave} onLogout={onLogout} setActive={setActive} stats={profileStats}/>;
  if (section === 'saved') return <div className="feed-section-page"><div className="feed-section-heading"><div><span className="welcome-eyebrow">YOUR COLLECTION</span><h1>Saved posts</h1><p>Posts you have bookmarked on Waves.</p></div></div>{savedPosts.length ? savedPosts.map(post => <PostCard key={post.id} post={post} onLike={onLikePost} onComment={onCommentPost} onSave={onSavePost} onShare={onSharePost} onDelete={onDeletePost} isOwner={post.authorId === profile?.id}/>) : <div className="feed-empty-state"><Icon name="bookmark" size={24}/><strong>No saved posts yet</strong><span>Use the Save action on a post to keep it here.</span></div>}</div>;
  return <>
    <StoryViewer story={storyToView} onClose={() => setStoryToView(null)}/>
    <PostFullscreenViewer post={postToView} onClose={() => setPostToView(null)} onLike={onLikePost} onComment={onCommentPost} onSave={onSavePost} onShare={onSharePost}/>
    <div className="feed-layout">
      <main className="feed-column">
        <div className="feed-welcome"><div><span className="welcome-eyebrow">YOUR WAVES · TODAY</span><h1>Your world, in flow.</h1><p>Catch up with the people and moments that matter.</p></div><div className="welcome-wave-art"><WaveMark/></div></div>
        <CreatePost user={user} userAvatar={profile?.avatar_url} onAdd={addPost} onCreate={onCreate} activePage={activePage} onClearPage={onClearPage}/>
        <StoryRail onCreate={() => onCreate('story')} onOpenStory={story => { setStoryToView(story); if (story?.id) onViewStory(story.id); }} ownStory={ownStory} stories={stories} userAvatar={profile?.avatar_url}/>
        <div className="feed-filter-row"><div><strong>Your feed</strong><span> · Latest from your circle</span></div><span className="feed-sorting-label">Newest first</span></div>
        {posts.length ? posts.map((post, index) => <React.Fragment key={post.id}>
          <PostCard post={post} onLike={onLikePost} onComment={onCommentPost} onSave={onSavePost} onShare={onSharePost} onDelete={onDeletePost} onOpen={setPostToView} isOwner={post.authorId === profile?.id}/>
          {index === 0 && (friendsData.suggestions || []).length > 0 && <PeopleYouMayKnowStrip people={friendsData.suggestions} sent={friendsData.sent || []} onAddFriend={onAddFriend} onViewProfile={onViewProfile} onSeeAll={() => setSection('friends')}/>}
        </React.Fragment>) : <div className="feed-empty-state"><Icon name="waves" size={27}/><strong>Your Feed is ready</strong><span>There are no posts to show yet. Create the first post or add friends to start seeing updates.</span><button className="primary-button" onClick={() => onCreate('post')}><Icon name="plus" size={16}/> Create a post</button></div>}
        {posts.length > 0 && <div className="feed-end"><span/><p>You’re all caught up</p><small>Come back soon for more good things.</small><span/></div>}
      </main>
      <div className="feed-right-mobile-note"><button onClick={() => setActive('connect')}>Meet new people <Icon name="arrow" size={16}/></button></div>
    </div>
  </>;
}

function FeedCreateModal({ mode, user, userAvatar, pages = [], activePage, onClose, onPost, onStory, onReel, onPage, onLive, onUsePage }) {
  const [text, setText] = useState('');
  const [pageName, setPageName] = useState('');
  const [pageMode, setPageMode] = useState('create');
  const [category, setCategory] = useState('Community');
  const [audience, setAudience] = useState('Friends');
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [liveReady, setLiveReady] = useState(false);
  useEffect(() => {
    if (!file) { setPreviewUrl(''); return; }
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  }, [file]);
  const title = ({ post: 'Create post', story: 'Create story', reel: 'Create reel', live: 'Go live', page: 'Create or use a Page' })[mode] || 'Create';
  const accept = mode === 'reel' ? 'video/*' : 'image/*,video/*';
  const publish = () => {
    if (mode === 'post') onPost({ text: text.trim(), mediaUrl: previewUrl, mediaType: file?.type || '', file, audience });
    if (mode === 'story') onStory({ text: text.trim(), fileName: file?.name || '', mediaUrl: previewUrl, mediaType: file?.type || '', file, audience });
    if (mode === 'reel') onReel({ text: text.trim(), fileName: file?.name || '', mediaUrl: previewUrl, mediaType: file?.type || '', file, audience });
    if (mode === 'page') onPage({ name: pageName.trim(), category, description: text.trim() });
  };
  const canPublish = mode === 'page' ? pageMode === 'create' && pageName.trim().length > 1 : mode === 'live' ? false : Boolean(text.trim() || file);
  return <div className="modal-backdrop feed-create-backdrop" onClick={onClose}><div className="feed-create-modal" role="dialog" aria-modal="true" aria-label={title} onClick={e => e.stopPropagation()}>
    <div className="feed-create-modal-head"><div><span className="welcome-eyebrow">WAVES FEED</span><h2>{title}</h2></div><button className="modal-close" onClick={onClose} aria-label="Close"><Icon name="close"/></button></div>
    {mode === 'live' ? <div className="live-setup-panel"><div className="live-preview-screen"><Icon name="video" size={34}/><strong>{liveReady ? 'Live studio preview is ready' : 'Set up your live session'}</strong><span>{liveReady ? 'Your camera and microphone setup UI is ready for integration.' : 'Choose a title and audience before starting a broadcast.'}</span></div><label>Live video title<input value={text} onChange={e => setText(e.target.value)} placeholder="What are you going live about?"/></label><label>Audience<select value={audience} onChange={e => setAudience(e.target.value)}><option>Public</option><option>Friends</option><option>Only me</option></select></label><button className="primary-button" disabled={!text.trim()} onClick={() => { if (!liveReady) setLiveReady(true); else { onLive?.({ text: text.trim(), audience }); onClose(); } }}>{liveReady ? 'Save live session draft' : 'Prepare live session'}</button><p className="feed-demo-note">This saves the live-session details in Waves. Camera, microphone, participant streaming and live audio need a configured WebRTC provider before broadcasting can start.</p></div> : mode === 'page' ? <div className="page-create-panel"><div className="page-mode-tabs"><button className={pageMode === 'create' ? 'selected' : ''} onClick={() => setPageMode('create')}>Create a new Page</button><button className={pageMode === 'existing' ? 'selected' : ''} onClick={() => setPageMode('existing')}>Use an existing Page</button></div>{pageMode === 'create' ? <><div className="page-choice-card"><span><Icon name="globe" size={20}/></span><div><strong>Create a new Page</strong><small>Build a presence for a business, creator or community.</small></div></div><label>Page name<input value={pageName} onChange={e => setPageName(e.target.value)} placeholder="Enter your Page name"/></label><label>Category<select value={category} onChange={e => setCategory(e.target.value)}><option>Community</option><option>Business</option><option>Creator</option><option>Public figure</option><option>Organization</option></select></label><label>Description<textarea rows={3} value={text} onChange={e => setText(e.target.value)} placeholder="Describe what this Page is about"/></label></> : pages.length ? <div className="existing-page-list">{pages.map(page => <div className="existing-page-row" key={page.id}><div><strong>{page.name}</strong><small>{page.category} · Managed by you</small></div><button onClick={() => onUsePage(page)}>Use Page</button></div>)}</div> : <div className="existing-page-empty"><Icon name="globe" size={28}/><strong>No connected Pages found</strong><span>Create a Page first, or your Pages will appear here after Page access is connected to your Waves account.</span></div>}</div> : <div className="feed-compose-panel"><div className="feed-compose-user"><Avatar src={userAvatar || PHOTOS.me} size="md"/><div><strong>{mode === 'post' && activePage ? activePage.name : user}</strong><small>{mode === 'post' && activePage ? 'Posting as Page' : 'Your personal profile'}</small><select value={audience} onChange={e => setAudience(e.target.value)}><option>Public</option><option>Friends</option><option>Only me</option></select></div></div><textarea autoFocus value={text} onChange={e => setText(e.target.value)} rows={4} placeholder={mode === 'story' ? 'Add text to your story…' : mode === 'reel' ? 'Write a caption for your reel…' : 'What’s on your mind?'}/><label className="media-upload-tile"><Icon name="image" size={20}/><strong>{file ? file.name : mode === 'reel' ? 'Choose a video' : 'Add photos or videos'}</strong><small>{mode === 'reel' ? 'Select a video from your device' : 'Choose media from your device'}</small><input type="file" accept={accept} onChange={e => setFile(e.target.files?.[0] || null)}/></label>{previewUrl && <div className="feed-upload-preview">{file?.type.startsWith('video/') ? <video src={previewUrl} controls/> : <img src={previewUrl} alt="Upload preview"/>}</div>}</div>}
    <div className="feed-create-modal-footer"><button className="feed-secondary-button" onClick={onClose}>Cancel</button>{mode !== 'live' && !(mode === 'page' && pageMode === 'existing') && <button className="primary-button" disabled={!canPublish} onClick={() => { publish(); onClose(); }}>{mode === 'page' ? 'Create Page' : mode === 'story' ? 'Share story' : mode === 'reel' ? 'Share reel' : 'Publish'}</button>}</div>
  </div></div>;
}
function ConnectView({ profiles = [], matches = [], likesSent = 0, onSwipe, onMessage, onNotice }) {
  const [index, setIndex] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [cityFilter, setCityFilter] = useState('');
  const [interestFilter, setInterestFilter] = useState('');
  const [lastAction, setLastAction] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('discover');
  const [touchStart, setTouchStart] = useState(null);
  const filteredProfiles = profiles.filter(person => {
    const cityMatch = !cityFilter.trim() || (person.city || '').toLowerCase().includes(cityFilter.trim().toLowerCase());
    const interestMatch = !interestFilter.trim() || (person.interests || []).some(value => value.toLowerCase().includes(interestFilter.trim().toLowerCase()));
    return cityMatch && interestMatch;
  });
  useEffect(() => { setIndex(0); }, [cityFilter, interestFilter, profiles.length]);
  const person = filteredProfiles[index] || null;
  const move = async action => {
    if (!person || busy) return;
    setBusy(true);
    setLastAction(action);
    try {
      const result = await onSwipe(person, action);
      if (result?.matched) onNotice?.(`You and ${person.name} liked each other. It's a Connect match!`);
      setIndex(value => value + 1);
      window.setTimeout(() => setLastAction(''), 450);
    } catch (error) {
      onNotice?.(`Your Connect action could not be saved: ${error.message}`);
      setLastAction('');
    } finally { setBusy(false); }
  };
  const onTouchStart = event => { event.stopPropagation(); setTouchStart(event.touches[0].clientX); };
  const onTouchEnd = event => { event.stopPropagation(); if (touchStart === null) return; const delta = event.changedTouches[0].clientX - touchStart; if (Math.abs(delta) > 65) move(delta > 0 ? 'like' : 'pass'); setTouchStart(null); };
  return <div className="connect-view">
    <div className="connect-heading"><div><span className="welcome-eyebrow">FIND YOUR PEOPLE</span><h1>Make a connection.</h1><p>Discover Waves members and choose who you want to connect with.</p></div><div className="connect-header-actions"><span className="likes-counter"><Icon name="heart" size={16}/> {likesSent} likes sent</span><button className="filter-button" onClick={() => setShowFilters(value => !value)}><Icon name="filter" size={17}/> Filters</button></div></div>
    <div className="friends-tabs connect-tabs"><button className={tab === 'discover' ? 'selected' : ''} onClick={() => setTab('discover')}>Discover people <b>{filteredProfiles.length}</b></button><button className={tab === 'matches' ? 'selected' : ''} onClick={() => setTab('matches')}>Your matches <b>{matches.length}</b></button></div>
    {showFilters && tab === 'discover' && <div className="filter-panel"><label>City<input value={cityFilter} onChange={event => setCityFilter(event.target.value)} placeholder="Filter by city"/></label><label>Interest<input value={interestFilter} onChange={event => setInterestFilter(event.target.value)} placeholder="e.g. Music"/></label><button onClick={() => { setCityFilter(''); setInterestFilter(''); }}>Clear filters</button></div>}
    {tab === 'matches' ? <section className="friends-list-panel"><div className="panel-title-row"><h2>Mutual likes</h2><span>{matches.length} matches</span></div>{matches.length ? matches.map(match => <div className="friend-row" key={match.matchId}><Avatar src={match.photo || PHOTOS.me} size="lg"/><div className="friend-row-copy"><strong>{match.name}</strong><small>{match.city || 'Waves member'} · Matched {formatMatchDate(match.matchedAt)}</small></div><div className="friend-row-actions"><button className="friend-primary" onClick={() => onMessage(match)}>Message</button></div></div>) : <div className="feed-empty-state"><Icon name="heart" size={23}/><strong>No matches yet</strong><span>When you and another member like each other, your match will appear here.</span></div>}</section> : person ? <div className="connect-content"><div className="discover-card-wrap"><div className="discover-topline"><span><i/> DISCOVERING ON WAVES</span><span>{index + 1} OF {filteredProfiles.length}</span></div><div className="discover-card" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <img className="discover-photo" src={person.photo || PHOTOS.me} alt={`${person.name}'s profile`} key={person.id}/><div className="discover-shade"/><div className={`swipe-feedback ${lastAction}`}>{lastAction === 'like' ? 'LIKE' : lastAction === 'pass' ? 'NOPE' : lastAction === 'super' ? 'SUPER LIKE' : ''}</div>
      <div className="discover-card-top"><span className="profile-badge"><Icon name="sparkle" size={13}/> WAVES MEMBER</span></div>
      <div className="discover-card-info"><div className="profile-name-line"><h2>{person.name}</h2></div><p className="profile-location"><Icon name="globe" size={14}/> {person.city || 'Waves community'}</p><p className="profile-bio">{person.bio || 'A new member of the Waves community.'}</p><div className="interest-chips">{(person.interests || []).map(tag => <span key={tag}>{tag}</span>)}</div></div>
    </div><div className="swipe-actions"><button className="swipe-control pass-control" disabled={busy} onClick={() => move('pass')} aria-label="Pass"><Icon name="close" size={25}/></button><button className="swipe-control super-control" disabled={busy} onClick={() => move('super')} aria-label="Super like"><Icon name="sparkle" size={21}/></button><button className="swipe-control like-control" disabled={busy} onClick={() => move('like')} aria-label="Like"><Icon name="heart" size={25}/></button></div><p className="swipe-hint">Swipe right to like · Swipe left to pass</p></div>
      <div className="connect-side-info"><div className="connect-side-card"><div className="side-card-icon"><Icon name="heart" size={21}/></div><h3>Real connections start here.</h3><p>Your Connect choices are saved to your Waves account. A match happens only when both members like each other.</p><div className="connect-stat-row"><div><strong>{likesSent}</strong><span>Likes sent</span></div><div><strong>{matches.length}</strong><span>Matches</span></div></div></div><div className="connect-tip"><span className="tip-icon"><Icon name="sparkle" size={16}/></span><p><strong>Discovery privacy</strong><br/>You can turn off Connect visibility in your profile settings.</p></div></div></div> : <div className="feed-empty-state reel-empty"><Icon name="users" size={28}/><strong>No new profiles to show</strong><span>Try changing your filters, or check back when more members join. Your Connect choices are private.</span><button className="feed-outline-action" onClick={() => { setCityFilter(''); setInterestFilter(''); }}>Clear filters</button></div>}
  </div>;
}

function formatMatchDate(value) {
  if (!value) return 'recently';
  return new Date(value).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function ChatMessage({ message, currentUserId, onVotePoll, onViewProfile }) {
  const metadata = message.metadata || {};
  const votes = message.pollVotes || [];
  const myVote = votes.find(vote => vote.voter_id === currentUserId)?.option_index;
  const options = Array.isArray(metadata.options) ? metadata.options : [];
  const vote = index => onVotePoll?.(message.id, index);
  return <div className="message-rich-content">
    {message.text && message.messageType !== 'poll' && message.messageType !== 'event' && message.messageType !== 'location' && message.messageType !== 'contact' && <div className="message-bubble">{message.text}</div>}
    {message.messageType === 'location' && <div className="chat-shared-card"><div className="chat-shared-card-icon"><Icon name="map-pin"/></div><div><strong>Shared location</strong><small>{metadata.latitude?.toFixed?.(5)}, {metadata.longitude?.toFixed?.(5)}</small><a href={`https://www.google.com/maps?q=${metadata.latitude},${metadata.longitude}`} target="_blank" rel="noreferrer">Open in Google Maps</a></div></div>}
    {message.messageType === 'contact' && <button type="button" className="chat-shared-card chat-shared-contact" onClick={() => metadata.id && onViewProfile?.(metadata.id)}><Avatar src={metadata.avatar || PHOTOS.me} size="md"/><div><strong>{metadata.displayName || 'Waves member'}</strong><small>{metadata.username ? `@${metadata.username}` : 'Shared Waves contact'}</small><small>View Waves profile</small></div><Icon name="arrow" size={16}/></button>}
    {message.messageType === 'poll' && <div className="chat-poll-card"><strong>{metadata.question || 'Poll'}</strong><small>{votes.length} vote{votes.length === 1 ? '' : 's'}</small>{options.map((option, index) => { const count = votes.filter(item => item.option_index === index).length; return <button key={`${index}-${option}`} className={`chat-poll-option ${myVote === index ? 'selected' : ''}`} onClick={() => vote(index)}><span>{option}</span><b>{count}</b></button>; })}<small>You can change your vote.</small></div>}
    {message.messageType === 'event' && <div className="chat-event-card"><span className="welcome-eyebrow">WAVES EVENT</span><strong>{metadata.title || 'Event invitation'}</strong>{metadata.description && <p>{metadata.description}</p>}{metadata.startsAt && <small><Icon name="calendar" size={14}/> {new Date(metadata.startsAt).toLocaleString()}</small>}{metadata.location && <small><Icon name="map-pin" size={14}/> {metadata.location}</small>}</div>}
    {message.mediaUrl && <div className="message-attachment">{message.messageType === 'video' || message.mediaType?.startsWith('video/') ? <video src={message.mediaUrl} controls playsInline/> : message.messageType === 'image' || message.mediaType?.startsWith('image/') ? <img src={message.mediaUrl} alt="Message attachment"/> : message.messageType === 'audio' || message.mediaType?.startsWith('audio/') ? <audio src={message.mediaUrl} controls/> : <a href={message.mediaUrl} target="_blank" rel="noreferrer" download><Icon name="file-text" size={17}/> Open or download attachment</a>}</div>}
  </div>;
}

function useWavesCallTone(active, tone = 'ring') {
  useEffect(() => {
    if (!active) return undefined;
    let context;
    let interval;
    let vibration;
    const beep = () => {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        if (!context) context = new AudioContextClass();
        if (context.state === 'suspended') context.resume().catch(() => {});
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = tone === 'outgoing' ? 425 : 520;
        gain.gain.setValueAtTime(0.0001, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.045, context.currentTime + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.38);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.4);
      } catch (error) {
        console.debug('Waves ringtone is unavailable in this browser:', error?.message);
      }
    };
    beep();
    interval = window.setInterval(beep, tone === 'outgoing' ? 1900 : 1450);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([350, 180, 350]);
      vibration = window.setInterval(() => navigator.vibrate([350, 180, 350]), 2600);
    }
    const resumeAudio = () => { if (context?.state === 'suspended') context.resume().catch(() => {}); };
    window.addEventListener('pointerdown', resumeAudio);
    return () => {
      window.clearInterval(interval);
      if (vibration) window.clearInterval(vibration);
      if (navigator.vibrate) navigator.vibrate(0);
      window.removeEventListener('pointerdown', resumeAudio);
      if (context && context.state !== 'closed') context.close().catch(() => {});
    };
  }, [active, tone]);
}

function CallHistoryRows({ items = [], onCallAgain }) {
  if (!items.length) return <div className="chat-list-empty"><strong>No calls yet</strong><span>Your incoming, outgoing and missed calls will appear here.</span></div>;
  return <div className="chat-list call-history-list">{items.map(item => {
    const missed = item.status === 'missed' || item.status === 'declined';
    const icon = item.callType === 'video' ? 'video' : 'phone';
    return <div className="call-history-row" key={item.id}>
      <Avatar src={item.avatar} size="lg" />
      <div className="call-history-person"><strong>{item.name}</strong><span className={missed ? 'call-history-missed' : ''}>{item.direction === 'incoming' ? 'Incoming' : 'Outgoing'} {item.callType} · {item.label}</span><small>{item.time}</small></div>
      <button className="call-history-action" type="button" title={`Call ${item.name} again`} aria-label={`Call ${item.name} again`} onClick={() => onCallAgain?.(item)}><Icon name={icon} size={18}/></button>
    </div>;
  })}</div>;
}

function ChatView({ chats, setChats, selectedChat, setSelectedChat, friends = [], callHistory = [], onCallAgain, onSendMessage, onNewMessage, onSelectChat, onCall, onStartChat, onViewProfile, onSendStructuredMessage, onVotePoll, userContact, currentUserId }) {
  const [search, setSearch] = useState('');
  const [listTab, setListTab] = useState('messages');
  const [mobileShowConversation, setMobileShowConversation] = useState(false);
  const [message, setMessage] = useState('');
  const [attachment, setAttachment] = useState(null);
  const [attachmentMenuOpen, setAttachmentMenuOpen] = useState(false);
  const [contactPickerOpen, setContactPickerOpen] = useState(false);
  const fileInputRef = useRef(null);
  const attachmentMenuRef = useRef(null);
  const current = chats.find(c => c.id === selectedChat) || null;
  const filtered = chats.filter(c => c.name.toLowerCase().includes(search.toLowerCase()));
  const filteredFriends = friends.filter(person => person.name.toLowerCase().includes(search.toLowerCase()));
  const filteredCalls = callHistory.filter(item => item.name.toLowerCase().includes(search.toLowerCase()));
  useEffect(() => {
    if (!attachmentMenuOpen) return undefined;
    const outside = event => { if (attachmentMenuRef.current && !attachmentMenuRef.current.contains(event.target)) setAttachmentMenuOpen(false); };
    const escape = event => { if (event.key === 'Escape') setAttachmentMenuOpen(false); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [attachmentMenuOpen]);
  useEffect(() => {
    if (!contactPickerOpen) return undefined;
    const outside = event => { if (attachmentMenuRef.current && !attachmentMenuRef.current.contains(event.target)) setContactPickerOpen(false); };
    const escape = event => { if (event.key === 'Escape') setContactPickerOpen(false); };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [contactPickerOpen]);
  const sendMessage = async () => {
    if ((!message.trim() && !attachment) || !current) return;
    const outgoing = message.trim(); const file = attachment;
    setMessage(''); setAttachment(null);
    try { await onSendStructuredMessage(current.id, outgoing, file); }
    catch (error) { setMessage(outgoing); setAttachment(file); }
  };
  const sendStructured = async (type, metadata, body = '') => {
    if (!current) return;
    setAttachmentMenuOpen(false);
    try { await onSendStructuredMessage(current.id, body, null, type, metadata); }
    catch (error) { /* Parent displays the Supabase error. */ }
  };
  const shareLocation = () => {
    setAttachmentMenuOpen(false);
    if (!navigator.geolocation) { window.alert('Location sharing is not supported by this browser.'); return; }
    navigator.geolocation.getCurrentPosition(
      position => sendStructured('location', { latitude: position.coords.latitude, longitude: position.coords.longitude, accuracy: position.coords.accuracy }),
      error => window.alert(error.code === 1 ? 'Allow location access in your browser to share your location.' : 'Your location could not be retrieved. Try again.'),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  };
  const shareContact = () => { setAttachmentMenuOpen(false); setContactPickerOpen(true); };
  const shareFriendContact = friend => { setContactPickerOpen(false); sendStructured('contact', { id: friend.id, displayName: friend.name, username: friend.username || '', avatar: friend.photo || '' }); };
  const createPoll = () => {
    const question = window.prompt('What is the poll question?');
    if (!question?.trim()) return;
    const raw = window.prompt('Enter 2–6 options, separated by commas.');
    if (!raw) return;
    const options = raw.split(',').map(item => item.trim()).filter(Boolean).slice(0, 6);
    if (options.length < 2) { window.alert('A poll needs at least two options.'); return; }
    sendStructured('poll', { question: question.trim(), options });
  };
  const createEvent = () => {
    const title = window.prompt('Event title:');
    if (!title?.trim()) return;
    const startsAt = window.prompt('Event date/time (for example: 2026-12-31T18:00):');
    if (startsAt && Number.isNaN(new Date(startsAt).getTime())) { window.alert('Please enter a valid date and time.'); return; }
    const location = window.prompt('Event location (optional):') || '';
    const description = window.prompt('Event details (optional):') || '';
    sendStructured('event', { title: title.trim(), startsAt: startsAt || null, location, description });
  };
  useEffect(() => { if (current?.id) onSelectChat?.(current.id); }, [current?.id]);
  return <div className={`chat-view ${mobileShowConversation ? 'mobile-conversation' : ''}`}>
    <div className="chat-list-panel">
      <div className="chat-list-heading"><div><span className="welcome-eyebrow">YOUR INBOX</span><h1>Chats <span className="chat-total">{chats.length}</span></h1></div><button className="compose-chat" onClick={onNewMessage} aria-label="Start new conversation"><Icon name="plus" size={19}/></button></div>
      <div className="chat-search"><Icon name="search" size={17}/><input value={search} onChange={e => setSearch(e.target.value)} placeholder={listTab === 'friends' ? 'Search friends' : 'Search conversations'}/></div>
      <div className="chat-filter-tabs">
        <button className={listTab === 'messages' ? 'selected' : ''} onClick={() => setListTab('messages')}>Messages <span>{chats.length}</span></button>
        <button className={listTab === 'friends' ? 'selected' : ''} onClick={() => setListTab('friends')}>Friends <span>{friends.length}</span></button>
        <button className={listTab === 'calls' ? 'selected' : ''} onClick={() => setListTab('calls')}>Calls</button>
      </div>
      {listTab === 'messages' && <div className="chat-list">{filtered.map(c => <button key={c.id} className={`chat-list-item ${selectedChat === c.id ? 'active' : ''}`} onClick={() => {setSelectedChat(c.id); setMobileShowConversation(true); setChats(prev => prev.map(x => x.id === c.id ? {...x, unread:0} : x)); onSelectChat?.(c.id);}}><Avatar src={c.avatar || PHOTOS.me} size="lg" online={c.online}/><span className="chat-item-copy"><strong>{c.name}</strong><small>{c.preview}</small></span><span className="chat-item-meta"><small>{c.time}</small>{c.unread > 0 && <b>{c.unread > 99 ? '99+' : c.unread}</b>}</span></button>)}{!filtered.length && <div className="chat-list-empty">No conversations yet. Choose Friends to start a chat.</div>}</div>}
      {listTab === 'friends' && <div className="chat-list chat-friends-list">{filteredFriends.map(friend => <div key={friend.id} className="chat-friend-entry"><button className="chat-friend-start" onClick={() => { onStartChat?.(friend); setMobileShowConversation(true); }}><Avatar src={friend.photo || PHOTOS.me} size="lg" online={friend.online}/><span className="chat-item-copy"><strong>{friend.name}</strong><small>{friend.online ? 'Active now' : 'Start a conversation'}</small></span><span className="chat-friend-message-label">Message</span></button><button className="chat-friend-profile" aria-label={`View ${friend.name}'s profile`} onClick={() => onViewProfile?.(friend.id)}><Icon name="user" size={17}/></button></div>)}{!filteredFriends.length && <div className="chat-list-empty">No friends found. Add friends in Feed → Friends first.</div>}</div>}
      {listTab === 'calls' && <CallHistoryRows items={filteredCalls} onCallAgain={onCallAgain}/>}
      <button className="new-message-button" onClick={listTab === 'messages' ? onNewMessage : () => setListTab('friends')}><Icon name="plus" size={17}/> {listTab === 'messages' ? 'New message' : 'Find people'}</button>
    </div>
    <div className="conversation-panel">{current ? <><div className="conversation-header"><button className="mobile-chat-back" aria-label="Back to chats" onClick={() => { setMobileShowConversation(false); setSelectedChat(null); }}>‹</button><button className="conversation-person conversation-profile-button" onClick={() => current.recipientId && onViewProfile?.(current.recipientId)}><Avatar src={current.avatar || PHOTOS.me} size="md" online={current.online}/><span><strong>{current.name}</strong><small>{current.online ? 'Active now' : 'View profile'}</small></span></button><div className="conversation-actions"><button className="icon-button" aria-label="Audio call" title="Start an audio call" onClick={() => onCall('audio', current.id, current.recipientId)}><Icon name="phone"/></button><button className="icon-button" aria-label="Video call and screen share" title="Start a video call (screen sharing is available in the call controls)" onClick={() => onCall('video', current.id, current.recipientId)}><Icon name="video"/></button></div></div><div className="conversation-date"><span/>MESSAGES<span/></div><div className="message-stream">{current.messages.map((m, i) => <div key={m.id || i} className={`message-line ${m.from === 'me' ? 'mine' : ''}`}>{m.from !== 'me' && <Avatar src={current.avatar || PHOTOS.me} size="xs"/>}<div className="message-content"><ChatMessage message={m} currentUserId={currentUserId} onVotePoll={onVotePoll} onViewProfile={onViewProfile}/><small>{m.time} {m.from === 'me' && <span className="read-check">✓✓</span>}</small></div></div>)}</div><div className="chat-compose"><div className="chat-attachment-wrap" ref={attachmentMenuRef}><input ref={fileInputRef} type="file" accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip" hidden onChange={event => setAttachment(event.target.files?.[0] || null)}/><button className="chat-attach" aria-label="Share content" title="Share photo, document, location, contact, poll or event" onClick={() => setAttachmentMenuOpen(value => !value)}><Icon name="plus" size={20}/></button>{attachmentMenuOpen && <div className="chat-attachment-menu" role="menu"><button onClick={() => { setAttachmentMenuOpen(false); fileInputRef.current?.click(); }}><Icon name="image"/> Photo, video or document</button><button onClick={shareLocation}><Icon name="map-pin"/> Share my location</button><button onClick={shareContact}><Icon name="user"/> Share my Waves contact</button><button onClick={createPoll}><Icon name="bar-chart"/> Create a poll</button><button onClick={createEvent}><Icon name="calendar"/> Create an event</button></div>}{contactPickerOpen && <div className="chat-contact-picker" role="dialog" aria-label="Choose a Waves contact"><div className="chat-contact-picker-head"><strong>Share a friend’s profile</strong><button type="button" onClick={() => setContactPickerOpen(false)} aria-label="Close contact picker"><Icon name="close" size={15}/></button></div>{friends.length ? friends.map(friend => <button type="button" className="chat-contact-choice" key={friend.id} onClick={() => shareFriendContact(friend)}><Avatar src={friend.photo || PHOTOS.me} size="sm" online={friend.online}/><span><strong>{friend.name}</strong><small>{friend.username ? `@${friend.username}` : 'Waves friend'}</small></span><Icon name="arrow" size={15}/></button>) : <p className="chat-contact-empty">Add a friend before sharing their contact.</p>}</div>}</div><div className="chat-compose-input"><input value={message} onChange={e => setMessage(e.target.value)} placeholder={attachment ? attachment.name : 'Write a message…'} onKeyDown={e => e.key === 'Enter' && sendMessage()}/><button aria-label="Add emoji" title="Emoji picker is part of the next chat-editor pass" onClick={() => onCall('emoji')}><Icon name="smile" size={18}/></button><button aria-label="Audio attachment" title="Attach an audio recording" onClick={() => { if (fileInputRef.current) { fileInputRef.current.accept = 'audio/*'; fileInputRef.current.click(); } }}><Icon name="mic" size={18}/></button></div><button className="send-message" onClick={sendMessage} disabled={!message.trim() && !attachment} aria-label="Send message"><Icon name="send" size={19}/></button></div></> : <div className="empty-chat"><Icon name="message" size={28}/><strong>No conversation selected</strong><span>Choose an existing chat or select a friend from the Friends tab to begin.</span><button className="primary-button" onClick={() => setListTab('friends')}>Find a friend</button></div>}</div>
  </div>;
}

function IncomingCallPrompt({ call, onAccept, onDecline }) {
  useWavesCallTone(true, 'incoming');
  const caller = call.caller || {};
  const label = caller.display_name || [caller.first_name, caller.last_name].filter(Boolean).join(' ') || 'A Waves member';
  return <div className="modal-backdrop incoming-call-backdrop"><section className="incoming-call-card" role="dialog" aria-modal="true" aria-label="Incoming Waves call"><div className="incoming-call-pulse"><Icon name={call.call_type === 'video' ? 'video' : 'phone'} size={30}/></div><span className="welcome-eyebrow">INCOMING {String(call.call_type || 'audio').toUpperCase()} CALL</span><h2>{label}</h2><p>Waves is ringing. Accept to connect.</p><div className="incoming-call-actions"><button className="call-decline-button" onClick={onDecline}>Decline</button><button className="call-accept-button" onClick={onAccept}>Accept</button></div></section></div>;
}

function OutgoingCallPrompt({ call, onCancel }) {
  useWavesCallTone(true, 'outgoing');
  return <div className="modal-backdrop incoming-call-backdrop"><section className="incoming-call-card outgoing-call-card" role="dialog" aria-modal="true" aria-label="Outgoing Waves call"><div className="incoming-call-pulse outgoing-call-pulse"><Icon name={call.callType === 'video' ? 'video' : 'phone'} size={30}/></div><span className="welcome-eyebrow">OUTGOING {String(call.callType || 'audio').toUpperCase()} CALL</span><h2>{call.recipientName || 'Waves member'}</h2><p>Calling… Waiting for them to answer.</p><div className="outgoing-call-status"><span/> Ringing on Waves</div><div className="incoming-call-actions"><button className="call-decline-button" onClick={onCancel}>Cancel call</button></div></section></div>;
}

function ProfileView({ user, userEmail, profile, onSave, onLogout, setActive, stats = {} }) {
  const [displayName, setDisplayName] = useState(profile?.display_name || user || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [city, setCity] = useState(profile?.city || '');
  const [interests, setInterests] = useState(Array.isArray(profile?.interests) ? profile.interests.join(', ') : (profile?.interests || ''));
  const [connectEnabled, setConnectEnabled] = useState(profile?.connect_enabled !== false);
  const [showActiveStatus, setShowActiveStatus] = useState(profile?.show_active_status !== false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [coverPreview, setCoverPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const avatarInput = useRef(null);
  const coverInput = useRef(null);
  useEffect(() => {
    setDisplayName(profile?.display_name || user || ''); setUsername(profile?.username || '');
    setBio(profile?.bio || ''); setCity(profile?.city || '');
    setInterests(Array.isArray(profile?.interests) ? profile.interests.join(', ') : (profile?.interests || ''));
    setConnectEnabled(profile?.connect_enabled !== false);
    setShowActiveStatus(profile?.show_active_status !== false);
  }, [profile?.display_name, profile?.username, profile?.bio, profile?.city, JSON.stringify(profile?.interests || []), profile?.connect_enabled, user]);
  useEffect(() => { if (!avatarFile) { setAvatarPreview(''); return undefined; } const url = URL.createObjectURL(avatarFile); setAvatarPreview(url); return () => URL.revokeObjectURL(url); }, [avatarFile]);
  useEffect(() => { if (!coverFile) { setCoverPreview(''); return undefined; } const url = URL.createObjectURL(coverFile); setCoverPreview(url); return () => URL.revokeObjectURL(url); }, [coverFile]);
  const save = async () => {
    setSaving(true);
    try {
      const saved = await onSave({ display_name: displayName, username, bio, city, interests, connect_enabled: connectEnabled, show_active_status: showActiveStatus, avatarFile, coverFile });
      if (saved !== false) { setAvatarFile(null); setCoverFile(null); }
    } catch (error) {
      window.alert(`Profile could not be saved: ${error.message || 'Please try again.'}`);
    } finally { setSaving(false); }
  };
  const signOut = async () => {
    if (signingOut || !onLogout) return;
    if (!window.confirm('Sign out of your Waves account on this device?')) return;
    setSigningOut(true);
    try { await onLogout(); } catch (error) { window.alert(`Sign out failed: ${error.message || 'Please try again.'}`); } finally { setSigningOut(false); }
  };
  return <div className="profile-view"><div className="profile-cover" style={coverPreview || profile?.cover_url ? { backgroundImage: `linear-gradient(0deg,rgba(24,12,48,.18),rgba(24,12,48,.08)),url("${coverPreview || profile.cover_url}")` } : undefined}><div className="cover-overlay"/><span className="profile-cover-label">YOUR WAVES PROFILE</span><button type="button" className="edit-cover" onClick={() => coverInput.current?.click()}><Icon name="image" size={15}/>{coverFile ? 'Change cover' : 'Edit cover photo'}</button><input ref={coverInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={event => setCoverFile(event.target.files?.[0] || null)}/></div><div className="profile-main-card"><div className="profile-main-head"><div className="profile-avatar-editor"><Avatar src={avatarPreview || profile?.avatar_url || PHOTOS.me} size="xxl" ring/><button type="button" onClick={() => avatarInput.current?.click()}>Change photo</button><input ref={avatarInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={event => setAvatarFile(event.target.files?.[0] || null)}/></div><div className="profile-title-block"><h1>{displayName || user}</h1><span>{username ? `@${username}` : (userEmail || 'Waves member')} · Waves member</span><p><Icon name="map-pin" size={14}/> {city || 'Add your location'}</p></div><button className="primary-button profile-save" disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save profile'}</button></div><div className="profile-stats"><div><strong>{stats.friends ?? 0}</strong><span>Friends</span></div><div><strong>{stats.posts ?? 0}</strong><span>Posts</span></div><div><strong>{stats.matches ?? 0}</strong><span>Connect matches</span></div></div><div className="profile-edit-grid"><section><h3>About you</h3><label>Display name<input value={displayName} onChange={event => setDisplayName(event.target.value)} placeholder="Your name" maxLength={80}/></label><label>Username<input value={username} onChange={event => setUsername(event.target.value.replace(/^@/, ''))} placeholder="Choose a username" maxLength={24}/><small>3–24 letters, numbers, dots or underscores.</small></label><label>Bio<textarea rows={4} value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell your Waves community about yourself" maxLength={500}/></label><label>Location<input value={city} onChange={e => setCity(e.target.value)} placeholder="City, Country" maxLength={100}/></label><label>Interests<input value={interests} onChange={e => setInterests(e.target.value)} placeholder="Music, Travel, Technology"/></label></section><section className="profile-completion"><div className="completion-ring"><strong>Profile</strong></div><div><h3>Discovery privacy</h3><p>Choose whether your profile appears in Connect discovery. This does not affect your Feed or friend list.</p></div><label className="connect-visibility-toggle"><input type="checkbox" checked={connectEnabled} onChange={event => setConnectEnabled(event.target.checked)}/> Show me on Connect</label><label className="connect-visibility-toggle active-status-toggle"><input type="checkbox" checked={showActiveStatus} onChange={event => setShowActiveStatus(event.target.checked)}/> Show when I am active</label><small className="active-status-help">When disabled, accepted friends will not see your active status. You will still be able to see theirs.</small><button onClick={() => setActive('connect')}>Preview discovery profile <Icon name="arrow" size={15}/></button></section></div>
    <section className="profile-account-actions"><div><span className="welcome-eyebrow">ACCOUNT</span><h3>Account access</h3><p>Signed in as {userEmail || 'your Waves account'}.</p><small>Sign out of Waves on this device. Your profile and content will remain saved.</small></div><button className="profile-signout-button" onClick={signOut} disabled={signingOut}><Icon name="logout" size={17}/> {signingOut ? 'Signing out…' : 'Sign out of Waves'}</button></section>
  </div></div>;
}

function StartChatModal({ friends = [], onClose, onChoose }) {
  return <div className="modal-backdrop" onClick={onClose}><div className="start-chat-modal" role="dialog" aria-modal="true" aria-label="Start a conversation" onClick={event => event.stopPropagation()}>
    <div className="feed-create-modal-head"><div><span className="welcome-eyebrow">YOUR CIRCLE</span><h2>New message</h2></div><button className="modal-close" onClick={onClose}><Icon name="close"/></button></div>
    {friends.length ? <div className="start-chat-friend-list">{friends.map(friend => <button key={friend.id} onClick={() => onChoose(friend)}><Avatar src={friend.photo || PHOTOS.me} size="md"/><span><strong>{friend.name}</strong><small>Start a private conversation</small></span><Icon name="arrow" size={17}/></button>)}</div> : <div className="feed-empty-state"><Icon name="users" size={24}/><strong>Add a friend first</strong><span>You can start a private chat with people after accepting or sending a friend request.</span></div>}
  </div></div>;
}

function MemberProfileModal({ memberId, onClose, onMessage }) {
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadWavesMemberProfile(memberId).then(value => { if (active) setMember(value); }).catch(err => { if (active) setError(err.message || 'Could not load this profile.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [memberId]);
  useEffect(() => { const close = event => { if (event.key === 'Escape') onClose(); }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close); }, [onClose]);
  return <div className="modal-backdrop member-profile-backdrop" onClick={onClose}><section className="member-profile-modal" role="dialog" aria-modal="true" aria-label="Waves member profile" onClick={event => event.stopPropagation()}>
    <button className="modal-close" onClick={onClose} aria-label="Close profile"><Icon name="close"/></button>
    {loading ? <div className="feed-empty-state"><strong>Loading profile…</strong></div> : error ? <div className="feed-empty-state"><strong>Profile unavailable</strong><span>{error}</span></div> : member ? <>
      <div className="member-profile-cover" style={member.cover_url ? { backgroundImage: `url("${member.cover_url}")` } : undefined}/>
      <div className="member-profile-body"><Avatar src={member.avatar_url || PHOTOS.me} size="xxl" ring/><h2>{member.display_name || [member.first_name,member.last_name].filter(Boolean).join(' ') || 'Waves member'}</h2><p>{member.username ? `@${member.username}` : 'Waves member'}</p>{member.city && <span className="member-profile-city"><Icon name="map-pin" size={14}/> {member.city}</span>}{member.bio && <p className="member-profile-bio">{member.bio}</p>}{Array.isArray(member.interests) && member.interests.length > 0 && <div className="interest-chips">{member.interests.map(tag => <span key={tag}>{tag}</span>)}</div>}<div className="member-profile-actions"><button className="primary-button" onClick={() => onMessage(member)}>Message</button><button className="feed-secondary-button" onClick={onClose}>Close</button></div></div>
    </> : null}
  </section></div>;
}

function SharePostModal({ target, onClose, onNotice }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { const close = event => { if (event.key === 'Escape') onClose(); }; document.addEventListener('keydown', close); return () => document.removeEventListener('keydown', close); }, [onClose]);
  if (!target) return null;
  const baseUrl = (import.meta.env.VITE_APP_URL || window.location.origin).replace(/\/$/, '');
  const kind = target.shareKind || 'post';
  const shareUrl = `${baseUrl}/?${kind === 'reel' ? 'reel' : 'post'}=${encodeURIComponent(target.id)}`;
  const shareText = String(target.text || target.caption || `See this ${kind} on Waves.`).slice(0, 500);
  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedText = encodeURIComponent(shareText);
  const options = [
    { id:'facebook', label:'Facebook', icon:'f', url:`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
    { id:'whatsapp', label:'WhatsApp', icon:'wa', url:`https://wa.me/?text=${encodeURIComponent(`${shareText}\n${shareUrl}`)}` },
    { id:'telegram', label:'Telegram', icon:'tg', url:`https://t.me/share/url?url=${encodedUrl}&text=${encodedText}` },
    { id:'x', label:'X', icon:'𝕏', url:`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedText}` },
    { id:'linkedin', label:'LinkedIn', icon:'in', url:`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}` },
    { id:'email', label:'Email', icon:'@', url:`mailto:?subject=${encodeURIComponent('A Waves post for you')}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}` },
  ];
  const copyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(shareUrl);
      else { const input = document.createElement('textarea'); input.value = shareUrl; input.style.position = 'fixed'; input.style.opacity = '0'; document.body.appendChild(input); input.select(); const success = document.execCommand('copy'); input.remove(); if (!success) throw new Error('Clipboard access is unavailable.'); }
      setCopied(true); onNotice?.('Waves link copied. You can paste it into any app.');
    } catch (error) { onNotice?.(`Could not copy link: ${error.message}`); }
  };
  const openNativeShare = async () => {
    if (!navigator.share) { await copyLink(); return; }
    try { await navigator.share({ title:`Waves ${kind} by ${target.name || target.creator || 'a member'}`, text:shareText, url:shareUrl }); }
    catch (error) { if (error?.name !== 'AbortError') onNotice?.(`Share failed: ${error.message}`); }
  };
  return <div className="modal-backdrop share-modal-backdrop" onClick={onClose}><section className="share-modal" role="dialog" aria-modal="true" aria-label="Share on Waves" onClick={event => event.stopPropagation()}>
    <div className="share-modal-heading"><div><span className="welcome-eyebrow">SPREAD THE WAVES</span><h2>Share {kind === 'reel' ? 'this Reel' : 'this post'}</h2></div><button className="modal-close" onClick={onClose} aria-label="Close share options"><Icon name="close"/></button></div>
    <div className="share-link-box"><span>{shareUrl}</span><button className="primary-button" onClick={copyLink}><Icon name="copy" size={16}/>{copied ? 'Copied' : 'Copy link'}</button></div>
    <div className="share-destinations">{options.map(option => <button key={option.id} className={`share-destination share-${option.id}`} onClick={() => option.id === 'email' ? window.location.href = option.url : window.open(option.url, '_blank', 'noopener,noreferrer')}><span>{option.icon}</span><strong>{option.label}</strong></button>)}</div>
    <button className="share-native-button" onClick={openNativeShare}><Icon name="share" size={17}/> More sharing options on this device</button>
    <p className="share-disclaimer">People can open the link if your Waves website is deployed and the post is visible to their account.</p>
  </section></div>;
}

function MatchModal({ match, onClose, setActive }) {
  if (!match) return null;
  return <div className="modal-backdrop" onClick={onClose}><div className="match-modal" onClick={e => e.stopPropagation()}><button className="modal-close" onClick={onClose}><Icon name="close"/></button><div className="match-sparkles">✦ ✧ ✦</div><div className="match-avatars"><Avatar src={PHOTOS.me} size="xl"/><span>♥</span><Avatar src={match.photo} size="xl"/></div><div className="match-wordmark"><WaveMark/><span>It's a connection!</span></div><h2>You and {match.name}<br/>are flowing together.</h2><p>Say hello and see where the conversation goes.</p><button className="primary-button match-message" onClick={() => {onClose(); setActive('chats');}}>Send a message <Icon name="arrow" size={17}/></button><button className="match-later" onClick={onClose}>Keep discovering</button></div></div>;
}

function SearchModal({ onClose, setActive }) {
  const [query, setQuery] = useState('');
  return <div className="modal-backdrop" onClick={onClose}><div className="search-modal" onClick={e => e.stopPropagation()}><div className="search-modal-head"><Icon name="search" size={20}/><input autoFocus value={query} onChange={e => setQuery(e.target.value)} placeholder="Search people, posts and conversations…"/><button onClick={onClose}><Icon name="close"/></button></div><div className="search-suggestions"><span className="welcome-eyebrow">QUICK EXPLORE</span>{['People near you','Trending posts','Your conversations'].map((s,i)=><button key={s} onClick={()=>{setActive(i===2?'chats':i===0?'connect':'feed');onClose();}}><span>{s}</span><Icon name="arrow" size={16}/></button>)}</div></div></div>;
}

export default function App() {
  const [authView, setAuthView] = useState('loading');
  const [user, setUser] = useState('');
  const [userId, setUserId] = useState(null);
  const [userEmail, setUserEmail] = useState('');
  const [active, setActive] = useState('feed');
  const [feedSection, setFeedSection] = useState('home');
  const [createMode, setCreateMode] = useState(null);
  const [posts, setPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [connectData, setConnectData] = useState({ candidates: [], matches: [], likesSent: 0 });
  const [myStory, setMyStory] = useState(null);
  const [stories, setStories] = useState([]);
  const [createdReels, setCreatedReels] = useState([]);
  const [pages, setPages] = useState([]);
  const [activePage, setActivePage] = useState(null);
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [friendsData, setFriendsData] = useState({ requests: [], friends: [], suggestions: [], sent: [] });
  const [notifications, setNotifications] = useState([]);
  const [unseenReels, setUnseenReels] = useState(0);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState(0);
  const [presenceMap, setPresenceMap] = useState({});
  const [incomingCall, setIncomingCall] = useState(null);
  const [outgoingCall, setOutgoingCall] = useState(null);
  const [callRoom, setCallRoom] = useState(null);
  const [callHistory, setCallHistory] = useState([]);
  const [match, setMatch] = useState(null);
  const [showSearch, setShowSearch] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [memberProfileId, setMemberProfileId] = useState(null);
  const [shareTarget, setShareTarget] = useState(null);
  const [sharedPostId, setSharedPostId] = useState(() => new URLSearchParams(window.location.search).get('post'));
  const [sharedReelId, setSharedReelId] = useState(() => new URLSearchParams(window.location.search).get('reel'));
  const [notice, setNotice] = useState('');
  const [profile, setProfile] = useState({ bio: '', city: '', interests: [], avatar_url: null });
  const [touchStart, setTouchStart] = useState(null);
  const [socialLoading, setSocialLoading] = useState(false);
  const appRef = useRef(null);
  const memberRef = useRef(null);
  const activeConversationRef = useRef(null);
  const incomingCallRef = useRef(null);
  const outgoingCallRef = useRef(null);
  const joinedCallIdsRef = useRef(new Set());
  incomingCallRef.current = incomingCall;
  outgoingCallRef.current = outgoingCall;
  activeConversationRef.current = active === 'chats' ? selectedChat : null;
  const profileStats = { friends: friendsData.friends.length, posts: posts.filter(post => post.authorId === userId).length, matches: connectData.matches.length };

  const applySocialData = (data, authUser = null) => {
    // Only replace a section when its query succeeded. A temporary database or
    // migration error must not erase already-loaded items from the UI state.
    if (data.profile !== undefined) {
      setProfile({ ...(data.profile || {}), email: authUser?.email || userEmail });
      if (data.profile?.display_name) setUser(data.profile.display_name);
    }
    if (data.posts !== undefined) setPosts(data.posts || []);
    if (data.stories !== undefined) {
      setStories(data.stories || []);
      setMyStory((data.stories || []).find(story => story.ownerId === authUser?.id) || null);
    }
    if (data.reels !== undefined) setCreatedReels(data.reels || []);
    if (data.friends !== undefined) setFriendsData(data.friends || { requests: [], friends: [], suggestions: [], sent: [] });
    if (data.notifications !== undefined) setNotifications(data.notifications || []);
    if (data.unseenReels !== undefined) setUnseenReels(Number(data.unseenReels || 0));
    if (data.unreadNotifications !== undefined) setUnreadNotificationsCount(Number(data.unreadNotifications || 0));
    if (data.pages !== undefined) setPages(data.pages || []);
    if (data.savedPosts !== undefined) setSavedPosts(data.savedPosts || []);
    if (data.connect !== undefined) setConnectData(data.connect || { candidates: [], matches: [], likesSent: 0 });
  };

  const refreshCallHistory = async (memberId = userId) => {
    if (!memberId) return;
    try {
      const history = await loadWavesCallHistory(memberId);
      setCallHistory(history);
    } catch (error) {
      console.warn('Waves call history could not be loaded:', error?.message || error);
    }
  };

  const handleWavesPush = async notification => {
    const payload = notification?.data || {};
    const kind = payload.kind || payload.type || '';
    const callSessionId = payload.callSessionId || payload.call_session_id;
    if (kind === 'incoming_call' && callSessionId) {
      try {
        const { data: call, error } = await supabase.from('call_sessions')
          .select('id, conversation_id, caller_id, callee_id, call_type, status, created_at')
          .eq('id', callSessionId).eq('callee_id', userId).maybeSingle();
        if (error) throw error;
        if (call?.status === 'ringing') {
          const caller = await loadWavesMemberProfile(call.caller_id).catch(() => null);
          setIncomingCall(current => current?.id ? current : { ...call, caller });
          setActive('chats');
        }
      } catch (error) {
        console.warn('Incoming call push could not be opened:', error?.message || error);
      }
    }
    if (kind === 'missed_call' || kind === 'call_declined' || kind === 'call_accepted') {
      await refreshCallHistory(userId);
    }
  };

  // Register native Android/iOS push tokens so incoming calls can alert a device
  // while Waves is in the background. Web browsers continue to use Realtime.
  useEffect(() => {
    if (!userId || authView !== 'app') return undefined;
    let mounted = true;
    let removeListeners = () => {};
    registerWavesPush(userId, handleWavesPush)
      .then(cleanup => {
        if (!mounted) cleanup?.();
        else removeListeners = cleanup || removeListeners;
      })
      .catch(error => console.warn('Waves native push registration:', error?.message || error));
    return () => {
      mounted = false;
      removeListeners();
    };
  }, [userId, authView]);

  const refreshSocialData = async (authUser = null) => {
    if (!userId && !authUser?.id) return [];
    const id = authUser?.id || userId;
    setSocialLoading(true);
    const warnings = [];
    try {
      const data = await loadWavesData(id, authUser);
      applySocialData(data, authUser);
      warnings.push(...(data.loadWarnings || []));
      try {
        const nextChats = await loadWavesChats(id);
        setChats(nextChats);
        setSelectedChat(current => current && nextChats.some(chat => chat.id === current) ? current : null);
      } catch (chatError) {
        console.error('[Waves] Chats could not be loaded:', chatError);
        warnings.push({ section: 'Chats', message: chatError?.message || 'Unknown database error' });
        // Keep any already-loaded chat list visible; a read error is not a delete.

      }
      try { await refreshCallHistory(id); }
      catch (callHistoryError) { warnings.push({ section: 'Call history', message: callHistoryError?.message || 'Unknown database error' }); }
      if (warnings.length) {
        const sections = [...new Set(warnings.map(item => item.section))].join(', ');
        setNotice(`Some Waves sections could not be refreshed (${sections}). Your saved records have not been deleted. Check SQL migration status and the browser console for details.`);
      } else {
        setNotice('');
      }
      return warnings;
    } catch (error) {
      console.error('Waves data refresh failed:', error);
      setNotice(`Waves could not refresh your account data: ${error.message || 'Unknown database error'}. Your saved records have not been deleted. Please do not delete or rerun database migrations.`);
      return [{ section: 'Account data', message: error?.message || 'Unknown database error' }];
    } finally {
      setSocialLoading(false);
    }
  };

  const enterWithUser = async authUser => {
    if (!authUser?.id) {
      setAuthView('login');
      return;
    }
    memberRef.current = authUser;
    setUserId(authUser.id);
    setUserEmail(authUser.email || '');
    setUser(getWavesDisplayName(authUser));
    setAuthView('app');
    const loadWarnings = await refreshSocialData(authUser);
    if (!loadWarnings?.length) setNotice('Welcome back to Waves. Your account is connected.');
  };

  // Restore the single Waves session when the page is refreshed.
  useEffect(() => {
    let mounted = true;
    if (!supabase) {
      setAuthView('login');
      return () => { mounted = false; };
    }
    supabase.auth.getSession().then(async ({ data, error }) => {
      if (!mounted) return;
      if (error) {
        setAuthView('login');
        setNotice('We could not restore your session. Please sign in again.');
        return;
      }
      if (data.session?.user) await enterWithUser(data.session.user);
      else setAuthView('login');
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        memberRef.current = null;
        setUser(''); setUserId(null); setUserEmail('');
        setProfile({ bio: '', city: '', interests: [], avatar_url: null });
        setPosts([]); setSavedPosts([]); setConnectData({ candidates: [], matches: [], likesSent: 0 }); setStories([]); setMyStory(null); setCreatedReels([]); setPages([]); setActivePage(null); setChats([]);
        setFriendsData({ requests: [], friends: [], suggestions: [], sent: [] }); setNotifications([]); setUnseenReels(0); setUnreadNotificationsCount(0); setPresenceMap({}); setIncomingCall(null); setOutgoingCall(null); setCallRoom(null); setCallHistory([]);
        setActive('feed'); setFeedSection('home'); setAuthView('login');
      }
      if (event === 'PASSWORD_RECOVERY') setAuthView('recover');
    });
    return () => { mounted = false; subscription.unsubscribe(); };
    // Session restoration is intentionally performed once on application mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Open a shared Waves post or Reel when a member follows a deep link.
  useEffect(() => {
    if (authView !== 'app') return;
    if (sharedPostId && posts.length) {
      setActive('feed'); setFeedSection('home');
      const timer = window.setTimeout(() => document.getElementById(`post-${sharedPostId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 350);
      return () => window.clearTimeout(timer);
    }
    if (sharedReelId && createdReels.length) { setActive('feed'); setFeedSection('reels'); }
  }, [authView, sharedPostId, sharedReelId, posts.length, createdReels.length]);

  const joinAcceptedOutgoingCall = async call => {
    if (!call?.id || joinedCallIdsRef.current.has(call.id)) return;
    joinedCallIdsRef.current.add(call.id);
    try {
      const { data, error } = await supabase.functions.invoke('waves-call-token', { body: { action: 'caller_join', callSessionId: call.id } });
      if (error) throw error;
      if (!data?.token || !data?.serverUrl) throw new Error('The calling service did not return a LiveKit token.');
      setOutgoingCall(null);
      setCallRoom({ token: data.token, serverUrl: data.serverUrl, callType: data.callType || call.call_type, callSessionId: call.id });
      refreshCallHistory(userId);
    } catch (error) {
      joinedCallIdsRef.current.delete(call.id);
      setNotice(`Your call was accepted, but Waves could not connect: ${error.message}`);
    }
  };

  // Poll call state as a fallback for missed Realtime events or mobile app resumes.
  useEffect(() => {
    if (!supabase || !userId || authView !== 'app' || (!outgoingCall?.id && !incomingCall?.id)) return undefined;
    let active = true;
    const checkCallState = async () => {
      const call = outgoingCallRef.current || incomingCallRef.current;
      if (!call?.id) return;
      const { data: row, error } = await supabase.from('call_sessions')
        .select('id, conversation_id, caller_id, callee_id, call_type, status, created_at, answered_at, ended_at')
        .eq('id', call.id).maybeSingle();
      if (error || !row || !active) return;
      if (row.caller_id === userId && row.status === 'accepted') {
        await joinAcceptedOutgoingCall(row);
      } else if (row.caller_id === userId && ['declined', 'missed', 'ended'].includes(row.status)) {
        setOutgoingCall(current => current?.id === row.id ? null : current);
        setNotice(row.status === 'missed' ? 'No answer. Your missed call has been saved.' : row.status === 'declined' ? 'Your call was declined.' : 'The call ended.');
        await refreshCallHistory(userId);
      } else if (row.callee_id === userId && ['missed', 'declined', 'ended'].includes(row.status)) {
        setIncomingCall(current => current?.id === row.id ? null : current);
        await refreshCallHistory(userId);
      }
    };
    checkCallState();
    const timer = window.setInterval(checkCallState, 3000);
    const onVisible = () => { if (document.visibilityState === 'visible') checkCallState(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [userId, authView, outgoingCall?.id, incomingCall?.id]);

  // Recover a still-ringing invitation if the member opened Waves after the caller started it.
  useEffect(() => {
    if (!supabase || !userId || authView !== 'app') return undefined;
    let active = true;
    const loadPendingCall = async () => {
      const cutoff = new Date(Date.now() - 55_000).toISOString();
      const { data, error } = await supabase.from('call_sessions')
        .select('id, conversation_id, caller_id, callee_id, call_type, status, created_at')
        .eq('callee_id', userId).eq('status', 'ringing').gte('created_at', cutoff)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      if (error) { console.warn('Pending call lookup failed:', error.message); return; }
      if (!active || !data || incomingCallRef.current?.id) return;
      try {
        const caller = await loadWavesMemberProfile(data.caller_id);
        if (active) setIncomingCall(data.status === 'ringing' ? { ...data, caller } : null);
      } catch { if (active) setIncomingCall(data); }
    };
    loadPendingCall();
    return () => { active = false; };
  }, [userId, authView]);

  // Keep the outgoing screen open while ringing; after 45 seconds, save a missed call.
  useEffect(() => {
    if (!outgoingCall?.id) return undefined;
    const sessionId = outgoingCall.id;
    const timer = window.setTimeout(async () => {
      if (outgoingCallRef.current?.id !== sessionId) return;
      try {
        const { data, error } = await supabase.functions.invoke('waves-call-token', { body: { action: 'missed', callSessionId: sessionId } });
        if (error) throw error;
        if (outgoingCallRef.current?.id === sessionId) {
          setOutgoingCall(null);
          setNotice(data?.status === 'missed' ? 'No answer. Your missed call has been saved.' : 'The call has ended.');
          await refreshCallHistory(userId);
        }
      } catch (error) {
        setNotice(`Call status could not be saved: ${error.message}`);
      }
    }, 45_000);
    return () => window.clearTimeout(timer);
  }, [outgoingCall?.id, userId]);

  // Subscribe to the social tables so Feed, friend activity and inbox update live.
  useEffect(() => {
    if (!supabase || !userId || authView !== 'app') return undefined;
    let activeSubscription = true;
    const channel = supabase.channel(`waves-social-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_likes' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'post_comments' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_requests' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'stories' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reels' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'connect_matches' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'connect_swipes' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reel_likes' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'reel_comments' }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `recipient_id=eq.${userId}` }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, payload => { if (activeSubscription) { const conversationId = payload.new?.conversation_id; if (conversationId && activeConversationRef.current === conversationId && payload.new?.sender_id !== userId) markWavesConversationRead(conversationId, userId).finally(() => loadWavesChats(userId).then(setChats).catch(console.error)); else loadWavesChats(userId).then(setChats).catch(console.error); } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'message_poll_votes' }, () => { if (activeSubscription) loadWavesChats(userId).then(setChats).catch(console.error); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'friend_request_views', filter: `viewer_id=eq.${userId}` }, () => { if (activeSubscription) refreshSocialData(); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'call_sessions' }, async payload => {
        if (!activeSubscription) return;
        const row = payload.new || {};
        if (!row.id) return;
        if (payload.eventType === 'INSERT' && row.callee_id === userId && row.status === 'ringing') {
          try {
            const caller = await loadWavesMemberProfile(row.caller_id);
            if (activeSubscription) setIncomingCall(current => current?.id ? current : { ...row, caller });
          } catch (error) {
            console.warn('Incoming call details unavailable:', error.message);
            if (activeSubscription) setIncomingCall(current => current?.id ? current : row);
          }
        }
        if (payload.eventType === 'UPDATE') {
          if (row.caller_id === userId && outgoingCallRef.current?.id === row.id) {
            if (row.status === 'accepted') {
              joinAcceptedOutgoingCall(row);
            } else if (['declined', 'missed', 'ended'].includes(row.status)) {
              setOutgoingCall(null);
              const message = row.status === 'missed' ? 'No answer. Your missed call has been saved.' : row.status === 'declined' ? 'Your call was declined.' : 'The call was cancelled or ended.';
              setNotice(message);
              refreshCallHistory(userId);
            }
          }
          if (row.callee_id === userId && incomingCallRef.current?.id === row.id && ['missed', 'ended', 'declined'].includes(row.status)) {
            setIncomingCall(null);
            setNotice(row.status === 'missed' ? 'You missed a Waves call.' : 'The caller ended the call.');
            refreshCallHistory(userId);
          }
          if (row.caller_id === userId || row.callee_id === userId) refreshCallHistory(userId);
        }
      })
      .subscribe();
    return () => { activeSubscription = false; supabase.removeChannel(channel); };
  }, [userId, authView]);

  // Private Realtime Presence: the user controls whether friends can see them online.
  useEffect(() => {
    if (!supabase || !userId || authView !== 'app') return undefined;
    const friendIds = (friendsData.friends || []).map(friend => friend.id);
    return subscribeWavesPresence(userId, friendIds, profile?.show_active_status !== false, setPresenceMap);
  }, [userId, authView, profile?.show_active_status, friendsData.friends.map(friend => friend.id).join(',')]);

  useEffect(() => {
    setFriendsData(current => ({ ...current, friends: (current.friends || []).map(friend => ({ ...friend, online: Boolean(presenceMap[friend.id]) })) }));
    setChats(current => current.map(chat => ({ ...chat, online: Boolean(presenceMap[chat.recipientId]) })));
  }, [presenceMap]);

  const onAuthenticated = async authUser => {
    await enterWithUser(authUser);
  };

  const logout = async () => {
    if (!supabase) { setAuthView('login'); setActive('feed'); setFeedSection('home'); return; }
    try { await unregisterWavesPush(userId); } catch (pushError) { console.warn('Could not unregister Waves device push token:', pushError?.message || pushError); }
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw error;
    // Do not wait for the auth-state callback before returning the UI to login.
    memberRef.current = null;
    setUser(''); setUserId(null); setUserEmail('');
    setProfile({ bio: '', city: '', interests: [], avatar_url: null, cover_url: null });
    setPosts([]); setSavedPosts([]); setConnectData({ candidates: [], matches: [], likesSent: 0 }); setStories([]); setMyStory(null); setCreatedReels([]); setPages([]); setActivePage(null); setChats([]); setSelectedChat(null);
    setFriendsData({ requests: [], friends: [], suggestions: [], sent: [] }); setNotifications([]); setUnseenReels(0); setUnreadNotificationsCount(0); setPresenceMap({}); setIncomingCall(null); setOutgoingCall(null); setCallRoom(null); setCallHistory([]);
    setActive('feed'); setFeedSection('home'); setAuthView('login');
  };
  const openProfile = () => { setActive('feed'); setFeedSection('profile'); };
  const viewMemberProfile = memberId => setMemberProfileId(memberId);
  const switchTab = id => { setActive(id); if (id === 'feed' && !feedSection) setFeedSection('home'); };
  useEffect(() => { if (active !== 'chats' && selectedChat) setSelectedChat(null); }, [active]);
  const handleTouchStart = e => { setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY }); };
  const handleTouchEnd = e => {
    if (!touchStart) return;
    const dx = e.changedTouches[0].clientX - touchStart.x;
    const dy = e.changedTouches[0].clientY - touchStart.y;
    if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      const order = ['feed', 'connect', 'chats'];
      const current = order.indexOf(active);
      const next = dx < 0 ? Math.min(2, current + 1) : Math.max(0, current - 1);
      setActive(order[next]);
    }
    setTouchStart(null);
  };

  if (authView === 'loading') return <div className="auth-loading"><span className="auth-loading-mark">〰</span><strong>Waves</strong><small>Restoring your account…</small></div>;
  if (authView !== 'app') return <AuthScreen initialStep={authView === 'recover' ? 'new-password' : 'login'} onAuthenticated={onAuthenticated}/>;

  const publishFeedPost = async payload => {
    try {
      const post = await createWavesPost({ userId, text: payload.text, audience: payload.audience, file: payload.file, pageId: activePage?.id || null });
      setPosts(current => [post, ...current.filter(item => item.id !== post.id)]); setFeedSection('home'); setNotice('Your post has been published to Waves.');
    } catch (error) { console.error(error); setNotice(`Your post could not be published: ${error.message}`); }
  };
  const deletePost = async post => {
    if (!post?.id || !window.confirm('Delete this post from Waves? This cannot be undone.')) return;
    const previousPosts = posts;
    setPosts(current => current.filter(item => item.id !== post.id));
    try {
      await deleteWavesPost(post.id);
      setSavedPosts(current => current.filter(item => item.id !== post.id));
      setNotice('Your post has been deleted.');
    } catch (error) {
      setPosts(previousPosts);
      setNotice(`Post could not be deleted: ${error.message}`);
    }
  };

  const swipeConnect = async (person, action) => {
    const result = await saveWavesConnectSwipe(person.id, action);
    const next = await loadWavesConnectData(userId, friendsData.friends);
    setConnectData(next);
    if (result.matched) {
      setMatch({ name: person.name, photo: person.photo, id: person.id });
    }
    return result;
  };

  const markChatRead = async conversationId => {
    try {
      await markWavesConversationRead(conversationId, userId);
      setChats(current => current.map(chat => chat.id === conversationId ? { ...chat, unread: 0 } : chat));
    } catch (error) { console.warn('Conversation read marker could not be saved:', error.message); }
  };

  const handleChatUtility = kind => {
    const messages = {
      emoji: 'The message emoji picker will be added in a later chat-editor update.',
      'voice-message': 'Voice-message recording is not included in this update. Use the audio attachment option to send an existing recording.',
    };
    setNotice(messages[kind] || 'This chat feature is not available yet.');
  };

  const startWavesCall = async (callType, conversationId, recipientId) => {
    if (!conversationId || !recipientId) { setNotice('Open a one-to-one conversation before starting a call.'); return; }
    if (outgoingCallRef.current || callRoom) { setNotice('Finish your current call before starting another one.'); return; }
    try {
      const { data, error } = await supabase.functions.invoke('waves-call-token', { body: { action: 'start', conversationId, participantId: recipientId, callType } });
      if (error) throw error;
      if (!data?.callSessionId) throw new Error(data?.error || 'The server did not create a call session.');
      const chat = chats.find(item => item.id === conversationId);
      const friend = friendsData.friends.find(item => item.id === recipientId);
      setOutgoingCall({ id: data.callSessionId, conversationId, recipientId, callType, recipientName: chat?.name || friend?.name || 'Waves member', startedAt: data.createdAt || new Date().toISOString() });
      setNotice(`Calling ${chat?.name || friend?.name || 'your friend'}…`);
      await refreshCallHistory(userId);
    } catch (error) { setNotice(`Could not start ${callType} call: ${error.message || 'Check the calling function and LiveKit secrets.'}`); }
  };

  const respondToCall = async (action, call = incomingCall) => {
    if (!call?.id) return;
    try {
      const { data, error } = await supabase.functions.invoke('waves-call-token', { body: { action, callSessionId: call.id } });
      if (error) throw error;
      if (action === 'join') {
        if (!data?.token || !data?.serverUrl) throw new Error(data?.error || 'The call token was not returned.');
        setCallRoom({ token: data.token, serverUrl: data.serverUrl, callType: data.callType || call.call_type, callSessionId: call.id });
        setNotice('Connecting your call…');
      }
      setIncomingCall(null);
      await refreshCallHistory(userId);
    } catch (error) { setNotice(`Call action failed: ${error.message}`); }
  };

  const cancelOutgoingCall = async () => {
    const call = outgoingCallRef.current;
    if (!call?.id) return;
    setOutgoingCall(null);
    try {
      const { error } = await supabase.functions.invoke('waves-call-token', { body: { action: 'end', callSessionId: call.id } });
      if (error) throw error;
      setNotice('Call cancelled.');
      await refreshCallHistory(userId);
    } catch (error) { setNotice(`Call could not be cancelled: ${error.message}`); }
  };

  const endWavesCall = async () => {
    const sessionId = callRoom?.callSessionId;
    setCallRoom(null);
    if (sessionId) {
      try {
        const { error } = await supabase.functions.invoke('waves-call-token', { body: { action: 'end', callSessionId: sessionId } });
        if (error) throw error;
        setNotice('Call ended.');
        await refreshCallHistory(userId);
      } catch (error) { setNotice(`Call ended, but its history could not be updated: ${error.message}`); }
    }
  };

  const callAgain = item => {
    if (!item?.conversationId || !item?.otherUserId) { setNotice('This call record has no linked conversation. Open the person’s chat to call again.'); return; }
    startWavesCall(item.callType || 'audio', item.conversationId, item.otherUserId);
  };

  const togglePostLike = async (postId, isLiked) => {
    setPosts(current => current.map(post => post.id === postId ? { ...post, liked: !isLiked, likes: Math.max(0, (post.likes || 0) + (isLiked ? -1 : 1)) } : post));
    try { await toggleWavesPostLike(postId, userId, isLiked); }
    catch (error) { setPosts(current => current.map(post => post.id === postId ? { ...post, liked: isLiked, likes: Math.max(0, (post.likes || 0) + (isLiked ? 1 : -1)) } : post)); setNotice(`Like could not be saved: ${error.message}`); }
  };
  const addPostComment = async (postId, body) => {
    try {
      const comment = await addWavesPostComment(postId, userId, body);
      setPosts(current => current.map(post => post.id === postId ? { ...post, comments: (post.comments || 0) + 1, commentItems: [...(post.commentItems || []).filter(item => item.id !== comment.id), comment] } : post));
    } catch (error) { setNotice(`Comment could not be saved: ${error.message}`); throw error; }
  };
  const toggleSavedPost = async (postId, isSaved) => {
    setPosts(current => current.map(post => post.id === postId ? { ...post, isSaved: !isSaved } : post));
    try {
      await toggleWavesSavedPost(postId, userId, isSaved);
      if (isSaved) setSavedPosts(current => current.filter(post => post.id !== postId));
      else { const saved = posts.find(post => post.id === postId); if (saved) setSavedPosts(current => [ { ...saved, isSaved: true }, ...current.filter(post => post.id !== postId) ]); }
    } catch (error) { setPosts(current => current.map(post => post.id === postId ? { ...post, isSaved } : post)); setNotice(`Post bookmark could not be saved: ${error.message}`); }
  };
  const openSharePost = async post => {
    setShareTarget({ ...post, shareKind: post.shareKind || 'post' });
    if (post.shareKind === 'reel') return;
    try {
      await shareWavesPost(post.id, userId);
      setPosts(current => current.map(item => item.id === post.id ? { ...item, shares: (item.shares || 0) + 1 } : item));
    } catch (error) { setNotice(`The share window opened, but the share count could not be saved: ${error.message}`); }
  };
  const viewStory = async storyId => {
    try { await markWavesStoryViewed(storyId, userId); }
    catch (error) { console.warn('Story view could not be recorded:', error.message); }
  };
  const prepareLiveSession = async (payload) => {
    try {
      const session = await createWavesLiveSession({ userId, title: payload.text, audience: payload.audience });
      setNotice(`Live session “${session.title}” is saved as a draft. Camera, microphone and broadcast streaming still need a live-video provider connection.`);
    } catch (error) { setNotice(`Live session could not be saved: ${error.message}`); }
  };

  const toggleReelLike = async (reelId, isLiked) => {
    setCreatedReels(current => current.map(reel => reel.id === reelId ? { ...reel, liked: !isLiked, likes: Math.max(0, Number(reel.likes || 0) + (isLiked ? -1 : 1)) } : reel));
    try { await toggleWavesReelLike(reelId, userId, isLiked); }
    catch (error) { setCreatedReels(current => current.map(reel => reel.id === reelId ? { ...reel, liked: isLiked, likes: Math.max(0, Number(reel.likes || 0) + (isLiked ? 1 : -1)) } : reel)); setNotice(`Reel like could not be saved: ${error.message}`); }
  };
  const commentOnReel = async (reelId, body) => {
    try { await addWavesReelComment(reelId, userId, body); setCreatedReels(current => current.map(reel => reel.id === reelId ? { ...reel, comments: String(Number(reel.comments || 0) + 1) } : reel)); }
    catch (error) { setNotice(`Reel comment could not be saved: ${error.message}`); throw error; }
  };

  const finishCreate = async (mode, payload) => {
    if (mode === 'post') { await publishFeedPost(payload); return; }
    if (mode === 'story') {
      try { const story = await createWavesStory({ userId, text: payload.text, audience: payload.audience, file: payload.file }); setStories(current => [story, ...current.filter(item => item.id !== story.id)]); setMyStory(story); setNotice('Your Story is live for 24 hours.'); }
      catch (error) { setNotice(`Story could not be published: ${error.message}`); }
    }
    if (mode === 'reel') {
      try { const reel = await createWavesReel({ userId, text: payload.text, audience: payload.audience, file: payload.file }); setCreatedReels(current => [reel, ...current.filter(item => item.id !== reel.id)]); setFeedSection('reels'); setNotice('Your Reel has been published.'); }
      catch (error) { setNotice(`Reel could not be published: ${error.message}`); }
    }
    if (mode === 'page') {
      try {
        const page = await createWavesPage({ userId, ...payload });
        const refreshedPages = await loadWavesPages(userId);
        setPages(refreshedPages);
        setActivePage(page);
        setFeedSection('pages'); setActive('feed');
        setNotice(`${page.name} has been created. Open it in Pages to view it or publish as the Page.`);
      } catch (error) { setNotice(`Page could not be created: ${error.message}`); }
    }
    if (mode === 'live') { await prepareLiveSession(payload); }
  };
  const saveProfile = async values => {
    try {
      const next = await saveWavesProfile(userId, values);
      setProfile(current => ({ ...current, ...next, email: userEmail }));
      setUser(next.display_name || user);
      setNotice('Your profile has been saved to Waves.');
      try {
        const refreshedConnect = await loadWavesConnectData(userId, friendsData.friends);
        setConnectData(refreshedConnect);
      } catch (refreshError) {
        console.warn('Profile saved, but Connect discovery did not refresh:', refreshError.message);
      }
      return true;
    } catch (error) {
      setNotice(`Profile could not be saved: ${error.message}`);
      return false;
    }
  };
  const acceptFriend = async request => {
    try { await respondWavesFriendRequest(request.id, 'accepted'); await refreshSocialData(); setNotice(`${request.name} is now your Waves friend.`); }
    catch (error) { setNotice(`Friend request could not be accepted: ${error.message}`); }
  };
  const declineFriend = async request => {
    try { await respondWavesFriendRequest(request.id, 'declined'); await refreshSocialData(); setNotice('Friend request declined.'); }
    catch (error) { setNotice(`Friend request could not be declined: ${error.message}`); }
  };
  const addFriend = async person => {
    try { await sendWavesFriendRequest(person.id); await refreshSocialData(); setNotice(`Friend request sent to ${person.name}.`); }
    catch (error) { setNotice(`Friend request could not be sent: ${error.message}`); }
  };
  const removeFriend = async person => {
    try { await removeWavesFriend(userId, person.id); await refreshSocialData(); setNotice(`${person.name} was removed from your friends.`); }
    catch (error) { setNotice(`Friend could not be removed: ${error.message}`); }
  };
  const readNotification = async id => {
    try { const wasUnread = notifications.some(item => item.id === id && !item.isRead); await markWavesNotificationRead(id); setNotifications(items => items.map(item => item.id === id ? { ...item, isRead: true } : item)); if (wasUnread) setUnreadNotificationsCount(count => Math.max(0, count - 1)); }
    catch (error) { setNotice(`Notification could not be updated: ${error.message}`); }
  };
  const sendChatMessage = async (conversationId, text, file = null, messageType = 'text', metadata = {}) => {
    try {
      await sendWavesMessage(conversationId, userId, text, file, messageType, metadata);
      const syncedChats = await loadWavesChats(userId);
      setChats(syncedChats);
    } catch (error) { setNotice(`Message could not be sent: ${error.message}`); throw error; }
  };

  const votePoll = async (messageId, optionIndex) => {
    try { await voteWavesMessagePoll(messageId, optionIndex); setChats(await loadWavesChats(userId)); }
    catch (error) { setNotice(`Your poll vote could not be saved: ${error.message}`); }
  };

  const markAllNotificationsRead = async () => {
    try { await markWavesAllNotificationsRead(); setNotifications(items => items.map(item => ({ ...item, isRead: true }))); setUnreadNotificationsCount(0); }
    catch (error) { console.warn('Notifications could not be marked as read:', error.message); }
  };

  const markFriendRequestsViewed = async () => {
    const unreadIds = (friendsData.requests || []).filter(request => request.isUnread).map(request => request.id);
    if (!unreadIds.length) return;
    try { await markWavesFriendRequestsViewed(unreadIds); setFriendsData(current => ({ ...current, unreadRequests: 0, requests: current.requests.map(request => ({ ...request, isUnread: false })) })); }
    catch (error) { console.warn('Friend requests could not be marked as viewed:', error.message); }
  };

  const markReelViewed = async reelId => {
    try { await markWavesReelViewed(reelId, userId); const count = await loadWavesUnseenReelCount(); setUnseenReels(count); }
    catch (error) { console.warn('Reel view could not be recorded:', error.message); }
  };
  const startChat = async friend => {
    try {
      const conversationId = await createWavesConversation(userId, friend.id);
      const nextChats = await loadWavesChats(userId);
      setChats(nextChats);
      setSelectedChat(conversationId);
      setActive('chats'); setShowNewChat(false);
    } catch (error) { setNotice(`Conversation could not be started: ${error.message}`); }
  };

  return <div className={`app-shell ${active === 'feed' && feedSection === 'reels' ? 'reels-mode' : ''}`} ref={appRef} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
    <TopBar active={active} setActive={switchTab} user={user} userEmail={userEmail} userAvatar={profile?.avatar_url} onProfile={openProfile} unreadChats={chats.reduce((sum, chat) => sum + (chat.unread || 0), 0)} unreadNotifications={unreadNotificationsCount} onSearch={() => setShowSearch(true)} onNotifications={() => { setActive('feed'); setFeedSection('notifications'); markAllNotificationsRead(); }}/>
    {active === 'feed' && <FeedNavigation section={feedSection} onSelect={next => { setFeedSection(next); if (next === 'notifications') markAllNotificationsRead(); }} onCreate={setCreateMode} unreadReels={unseenReels} unreadFriends={friendsData.unreadRequests || 0} unreadNotifications={unreadNotificationsCount}/>}
    {notice && <button className="notice-toast" onClick={() => setNotice('')}><Icon name="check" size={16}/>{notice}<Icon name="close" size={14}/></button>}
    {socialLoading && <div className="social-sync-indicator" role="status">Syncing Waves…</div>}
    <div className={`app-body ${active === 'feed' ? 'has-feed-navigation' : ''}`}><SideNav active={active} setActive={switchTab} onProfile={openProfile} onSaved={() => { setActive('feed'); setFeedSection('saved'); }} onPages={() => { setActive('feed'); setFeedSection('pages'); }} onExplore={() => setActive('connect')} user={user} userAvatar={profile?.avatar_url} username={profile?.username}/><main className={`main-stage stage-${active}`}>
      {active === 'feed' && <FeedView user={user} posts={posts} setActive={setActive} section={feedSection} setSection={setFeedSection} profile={profile} onSave={saveProfile} onLogout={logout} onCreate={setCreateMode} onNotice={setNotice} onSearch={() => setShowSearch(true)} ownStory={myStory} stories={stories} createdReels={createdReels} friendsData={friendsData} notifications={notifications} onPublishPost={publishFeedPost} onLikePost={togglePostLike} onCommentPost={addPostComment} onAcceptFriend={acceptFriend} onDeclineFriend={declineFriend} onAddFriend={addFriend} onRemoveFriend={removeFriend} onReadNotification={readNotification} onOpenNotifications={markAllNotificationsRead} onOpenFriendRequests={markFriendRequestsViewed} onViewReel={markReelViewed} onLikeReel={toggleReelLike} onCommentReel={commentOnReel} onSavePost={toggleSavedPost} onSharePost={openSharePost} onViewStory={viewStory} onDeletePost={deletePost} onViewProfile={viewMemberProfile} pages={pages} sharedReelId={sharedReelId} onCreatePage={() => setCreateMode('page')} onUsePage={page => { setActivePage(page.canPost === false ? null : page); setFeedSection('home'); setNotice(page.canPost === false ? `You are viewing ${page.name}.` : `You are now posting as ${page.name}.`); }} onPostPage={page => { setActivePage(page); setCreateMode('post'); }} profileStats={profileStats} savedPosts={savedPosts} activePage={activePage} onClearPage={() => { setActivePage(null); setNotice('You are now posting from your personal profile.'); }}/>}
      {active === 'connect' && <ConnectView profiles={connectData.candidates} matches={connectData.matches} likesSent={connectData.likesSent} onSwipe={swipeConnect} onMessage={startChat} onNotice={setNotice}/>}
      {active === 'chats' && <ChatView chats={chats} setChats={setChats} selectedChat={selectedChat} setSelectedChat={setSelectedChat} friends={friendsData.friends} callHistory={callHistory} onCallAgain={callAgain} onSendMessage={sendChatMessage} onNewMessage={() => setShowNewChat(true)} onSelectChat={markChatRead} onCall={(kind, conversationId, recipientId) => ['audio','video'].includes(kind) ? startWavesCall(kind, conversationId, recipientId) : handleChatUtility(kind)} onStartChat={startChat} onViewProfile={viewMemberProfile} onSendStructuredMessage={sendChatMessage} onVotePoll={votePoll} currentUserId={userId} userContact={{ id: userId, name: profile?.display_name || user, username: profile?.username || '', avatar: profile?.avatar_url || '' }}/>}
      {active === 'profile' && <ProfileView user={user} userEmail={userEmail} profile={profile} onSave={saveProfile} onLogout={logout} setActive={id => id === 'connect' ? setActive('connect') : openProfile()} stats={profileStats}/>}
    </main><RightSidebar people={friendsData.suggestions} onAddFriend={addFriend} onSearch={() => setShowSearch(true)} onSeeAllFriends={() => { setActive('feed'); setFeedSection('friends'); }} setActive={id => id === 'friends' ? (setActive('feed'), setFeedSection('friends')) : setActive(id)}/></div>
    <nav className="mobile-bottom-nav waves-mobile-bottom-nav" aria-label="Main navigation">{navItems.map(item => <button key={item.id} onClick={() => setActive(item.id)} className={active === item.id ? 'active' : ''}><Icon name={item.icon} size={21}/><span>{item.label}</span>{item.id === 'chats' && <i/>}</button>)}</nav>
    {match && <MatchModal match={match} onClose={() => setMatch(null)} setActive={setActive}/>}
    {showSearch && <SearchModal onClose={() => setShowSearch(false)} setActive={setActive}/>}
    {showNewChat && <StartChatModal friends={friendsData.friends} onClose={() => setShowNewChat(false)} onChoose={startChat}/>}
    {memberProfileId && <MemberProfileModal memberId={memberProfileId} onClose={() => setMemberProfileId(null)} onMessage={member => { setMemberProfileId(null); startChat({ id: member.id, name: member.display_name || 'Waves member', photo: member.avatar_url || '' }); }}/>}
    {shareTarget && <SharePostModal target={shareTarget} onClose={() => setShareTarget(null)} onNotice={setNotice}/> }
    {incomingCall && !callRoom && <IncomingCallPrompt call={incomingCall} onAccept={() => respondToCall('join')} onDecline={() => respondToCall('decline')}/> }
    {outgoingCall && !callRoom && <OutgoingCallPrompt call={outgoingCall} onCancel={cancelOutgoingCall}/> }
    {callRoom && <CallRoom {...callRoom} onClose={endWavesCall}/> }
    {createMode && <FeedCreateModal mode={createMode} user={user} userAvatar={profile?.avatar_url} pages={pages} activePage={activePage} onClose={() => setCreateMode(null)} onPost={data => finishCreate('post', data)} onStory={data => finishCreate('story', data)} onReel={data => finishCreate('reel', data)} onPage={data => finishCreate('page', data)} onLive={data => finishCreate('live', data)} onUsePage={page => { setActivePage(page); setNotice(`You are now using ${page.name}.`); setCreateMode(null); }}/>}
  </div>;
}
