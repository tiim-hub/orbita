import { useState, useEffect, useRef } from 'preact/hooks';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://' + 'mlndxtyqxwxvxhdhylqp' + '.supabase.co';
const SUPABASE_KEY = 'sb_publishable__3nVzw5UkwYnkrxqc9MSYA_For_ByrD';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const TEXTS = {
  ru: {
    loginTitle: 'Вход в ORBITA',
    regTitle: 'Регистрация в ORBITA',
    callsignPlaceholder: 'Позывной (например: alex)',
    emailPlaceholder: 'Электронная почта',
    passPlaceholder: 'Пароль (от 6 символов)',
    loginBtn: 'Войти',
    regBtn: 'Создать аккаунт',
    toReg: 'Нет аккаунта? Зарегистрироваться',
    toLogin: 'Уже есть аккаунт? Войти',
    searchPlaceholder: 'Поиск по контактам или позывной (::ник)...',
    findBtn: 'Найти',
    saved: 'Избранное',
    tabChats: 'Чаты',
    tabGroups: 'Группы',
    tabChannels: 'Каналы',
    profileTitle: 'Профиль и Настройки',
    statusLabel: 'Статус',
    bioLabel: 'О себе',
    themeLabel: 'Тема оформления',
    langLabel: 'Язык приложения',
    saveBtn: 'Сохранить',
    logoutBtn: 'Выйти',
    msgPlaceholder: 'Сообщение...',
    emptyRadar: 'Нажми на лупу сверху, чтобы найти друга по позывному',
    callActive: 'Голосовой вызов',
    bg: 'Фон'
  },
  en: {
    loginTitle: 'Sign in to ORBITA',
    regTitle: 'Create ORBITA Account',
    callsignPlaceholder: 'Callsign (e.g. alex)',
    emailPlaceholder: 'Email address',
    passPlaceholder: 'Password (min 6 chars)',
    loginBtn: 'Sign In',
    regBtn: 'Register',
    toReg: 'No account? Register',
    toLogin: 'Already have an account? Sign In',
    searchPlaceholder: 'Search contacts or callsign (::nick)...',
    findBtn: 'Find',
    saved: 'Saved',
    tabChats: 'Chats',
    tabGroups: 'Groups',
    tabChannels: 'Channels',
    profileTitle: 'Profile & Settings',
    statusLabel: 'Status',
    bioLabel: 'Bio',
    themeLabel: 'Theme',
    langLabel: 'Language',
    saveBtn: 'Save',
    logoutBtn: 'Log Out',
    msgPlaceholder: 'Message...',
    emptyRadar: 'Tap search above to find a friend by callsign',
    callActive: 'Voice Call',
    bg: 'Background'
  }
};

const THEMES = {
  cosmos: {
    bg: 'radial-gradient(circle at 50% 35%, #172038 0%, #070913 75%)',
    card: 'rgba(255,255,255,0.06)',
    border: 'rgba(255,255,255,0.14)',
    text: '#ffffff',
    subtext: '#94a3b8',
    accent: '#38bdf8',
    msgMe: 'rgba(56,189,248,0.22)',
    msgOther: 'rgba(255,255,255,0.08)'
  },
  dark: {
    bg: '#121214',
    card: '#1e1e22',
    border: '#2e2e34',
    text: '#ffffff',
    subtext: '#a1a1aa',
    accent: '#6366f1',
    msgMe: '#312e81',
    msgOther: '#27272a'
  },
  light: {
    bg: '#f1f5f9',
    card: '#ffffff',
    border: '#cbd5e1',
    text: '#0f172a',
    subtext: '#475569',
    accent: '#0284c7',
    msgMe: '#bae6fd',
    msgOther: '#e2e8f0'
  }
};

export function App() {
  const [lang, setLang] = useState('ru');
  const [themeKey, setThemeKey] = useState('cosmos');
  const t = TEXTS[lang];
  const th = THEMES[themeKey];

  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isRegister, setIsRegister] = useState(false);

  const [screen, setScreen] = useState('main');
  const [tab, setTab] = useState('chats');
  const [rotation, setRotation] = useState(0);

  const [contacts, setContacts] = useState([]);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [reactMenuId, setReactMenuId] = useState(null);

  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const fileInputRef = useRef(null);

  const [editStatus, setEditStatus] = useState('');
  const [editBio, setEditBio] = useState('');s
    useEffect(() => {
      if (!user || screen !== 'main' || showSearch) return;
      const timer = setInterval(() => {
        setRotation((r) => (r + 0.15) % 360);
      }, 50);
      return () => clearInterval(timer);
    }, [user, screen, showSearch]);
  
    const [isMuted, setIsMuted] = useState(false);
    const [isCamOn, setIsCamOn] = useState(false);
    const [callVolume, setCallVolume] = useState(80);
    const [callBg, setCallBg] = useState('Без фона');  
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) loadProfile(session.user.id);
    });
  }, []);

  async function loadProfile(userId) {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (data) {
      setUser(data);
      setEditStatus(data.status || 'В сети');
      setEditBio(data.bio || '');
      fetchContacts(userId);
    }
  }

  async function fetchContacts(myId) {
    const { data: msgs } = await supabase
      .from('messages')
      .select('sender_id, receiver_id')
      .or(`sender_id.eq.${myId},receiver_id.eq.${myId}`);

    if (!msgs || msgs.length === 0) {
      setContacts([]);
      return;
    }

    const ids = Array.from(
      new Set(
        msgs
          .map((m) => (m.sender_id === myId ? m.receiver_id : m.sender_id))
          .filter((id) => id !== myId)
      )
    );

    if (ids.length === 0) return;

    const { data: profs } = await supabase.from('profiles').select('*').in('id', ids);
    if (profs) setContacts(profs);
  }

  async function handleAuth(e) {
    e.preventDefault();
    if (isRegister) {
      const clean = username.replace(/^::/, '').trim().toLowerCase();
      if (!clean) return alert('Введи позывной');
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return alert(error.message);
      if (data.user) {
        const { error: err2 } = await supabase
          .from('profiles')
          .insert([{ id: data.user.id, username: clean }]);
        if (err2) return alert('Позывной занят или не отключено подтверждение почты в Supabase');
        loadProfile(data.user.id);
      }
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return alert(error.message);
      if (data.user) loadProfile(data.user.id);
    }
  }

  async function handleSearch(e) {
    e.preventDefault();
    const clean = searchQuery.replace(/^::/, '').trim().toLowerCase();
    if (!clean) return;

    const localFound = contacts.find((c) => c.username.toLowerCase().includes(clean));
    if (localFound) {
      openChat(localFound);
      setShowSearch(false);
      setSearchQuery('');
      return;
    }

    const { data } = await supabase
      .from('profiles')
      .select('*')
      .ilike('username', clean)
      .maybeSingle();

    if (!data) return alert('Пользователь не найден');
    openChat(data);
    setShowSearch(false);
    setSearchQuery('');
  }

  function openChat(person) {
    setActiveChat(person);
    setScreen('chat');
  }

  useEffect(() => {
    if (!activeChat || !user) return;

    async function loadMessages() {
      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${activeChat.id}),and(sender_id.eq.${activeChat.id},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true });
      if (data) setMessages(data);
    }

    loadMessages();

    const channel = supabase
      .channel('orbita-chat-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        if (payload.eventType === 'INSERT') {
          const msg = payload.new;
          if (
            (msg.sender_id === user.id && msg.receiver_id === activeChat.id) ||
            (msg.sender_id === activeChat.id && msg.receiver_id === user.id)
          ) {
            setMessages((prev) => [...prev, msg]);
          }
          fetchContacts(user.id);
        } else if (payload.eventType === 'UPDATE') {
          setMessages((prev) => prev.map((m) => (m.id === payload.new.id ? payload.new : m)));
        }
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [activeChat, user]);

  async function sendTextMessage(e) {
    e.preventDefault();
    if (!text.trim()) return;
    await supabase.from('messages').insert([{
      sender_id: user.id,
      receiver_id: activeChat.id,
      content: text.trim(),
      msg_type: 'text'
    }]);
    setText('');
    fetchContacts(user.id);
  }

  function handlePhotoSelect(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      await supabase.from('messages').insert([{
        sender_id: user.id,
        receiver_id: activeChat.id,
        content: 'Фотография',
        msg_type: 'photo',
        media_data: reader.result
      }]);
      fetchContacts(user.id);
    };
    reader.readAsDataURL(file);
  }
  async function toggleVoice() {
    if (isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        audioChunksRef.current = [];
        recorder.ondataavailable = (e) => audioChunksRef.current.push(e.data);
        recorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          reader.onloadend = async () => {
            await supabase.from('messages').insert([{
              sender_id: user.id,
              receiver_id: activeChat.id,
              content: 'Голосовое сообщение',
              msg_type: 'voice',
              media_data: reader.result
            }]);
            fetchContacts(user.id);
          };
          stream.getTracks().forEach((tr) => tr.stop());
        };
        recorder.start();
        setIsRecording(true);
      } catch {
        alert('Разреши доступ к микрофону в браузере');
      }
    }
  }

  async function setReaction(msgId, emoji) {
    await supabase.from('messages').update({ reaction: emoji }).eq('id', msgId);
    setReactMenuId(null);
  }

  async function saveProfile(e) {
    e.preventDefault();
    await supabase.from('profiles').update({ status: editStatus, bio: editBio }).eq('id', user.id);
    loadProfile(user.id);
    setScreen('main');
  }

  if (!user) {
    return (
      <div style={{ ...s.fullScreen, background: th.bg, color: th.text }}>
        <div style={s.authCenter}>
          <div style={{ ...s.orbLogo, boxShadow: `0 0 35px ${th.accent}` }} />
          <h1 style={{ letterSpacing: 6, fontSize: 28, margin: '12px 0 4px' }}>ORBITA</h1>
          <p style={{ color: th.subtext, fontSize: 13, marginBottom: 20 }}>
            {isRegister ? t.regTitle : t.loginTitle}
          </p>
          <form onSubmit={handleAuth} style={{ ...s.panelCard, background: th.card, borderColor: th.border }}>
            {isRegister && (
              <input
                type="text"
                placeholder={t.callsignPlaceholder}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                style={{ ...s.input, color: th.text, borderColor: th.border }}
                required
              />
            )}
            <input
              type="email"
              placeholder={t.emailPlaceholder}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={{ ...s.input, color: th.text, borderColor: th.border }}
              required
            />
            <input
              type="password"
              placeholder={t.passPlaceholder}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ ...s.input, color: th.text, borderColor: th.border }}
              required
            />
            <button type="submit" style={{ ...s.primaryBtn, background: th.accent }}>
              {isRegister ? t.regBtn : t.loginBtn}
            </button>
            <p
              onClick={() => setIsRegister(!isRegister)}
              style={{ textAlign: 'center', fontSize: 13, color: th.accent, cursor: 'pointer', margin: 0 }}
            >
              {isRegister ? t.toLogin : t.toReg}
            </p>
          </form>
        </div>
      </div>
    );
  }

  if (screen === 'profile') {
    return (
      <div style={{ ...s.fullScreen, background: th.bg, color: th.text, padding: 16 }}>
        <div style={s.topHeader}>
          <button onClick={() => setScreen('main')} style={{ ...s.iconBtn, background: th.card, color: th.text, borderColor: th.border }}>←</button>
          <span style={{ fontWeight: 'bold', fontSize: 16 }}>{t.profileTitle}</span>
          <button onClick={() => { supabase.auth.signOut(); setUser(null); }} style={s.dangerBtn}>{t.logoutBtn}</button>
        </div>

        <div style={{ ...s.panelCard, background: th.card, borderColor: th.border, marginTop: 16, alignSelf: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ ...s.avatarBig, background: th.accent }}>{user.username.slice(0, 2).toUpperCase()}</div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 'bold' }}>::{user.username}</div>
              <div style={{ fontSize: 13, color: th.subtext }}>{user.bio}</div>
            </div>
          </div>
        </div>

        <form onSubmit={saveProfile} style={{ ...s.panelCard, background: th.card, borderColor: th.border, marginTop: 12, alignSelf: 'center' }}>
          <span style={{ fontSize: 12, color: th.subtext }}>{t.statusLabel}</span>
          <input value={editStatus} onChange={(e) => setEditStatus(e.target.value)} style={{ ...s.input, color: th.text, borderColor: th.border }} />

          <span style={{ fontSize: 12, color: th.subtext }}>{t.bioLabel}</span>
          <input value={editBio} onChange={(e) => setEditBio(e.target.value)} style={{ ...s.input, color: th.text, borderColor: th.border }} />

          <span style={{ fontSize: 12, color: th.subtext }}>{t.themeLabel}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            {['cosmos', 'dark', 'light'].map((k) => (
              <button
                type="button"
                key={k}
                onClick={() => setThemeKey(k)}
                style={{
                  flex: 1,
                  padding: '8px 0',
                  borderRadius: 10,
                  border: `1px solid ${themeKey === k ? th.accent : th.border}`,
                  background: themeKey === k ? th.accent : 'transparent',
                  color: themeKey === k ? '#fff' : th.text,
                  fontSize: 12,
                  cursor: 'pointer'
                }}
              >
                {k === 'cosmos' ? 'Космос' : k === 'dark' ? 'Тёмная' : 'Светлая'}
              </button>
            ))}
          </div>

          <span style={{ fontSize: 12, color: th.subtext }}>{t.langLabel}</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" onClick={() => setLang('ru')} style={{ flex: 1, padding: 8, borderRadius: 10, border: `1px solid ${lang === 'ru' ? th.accent : th.border}`, background: lang === 'ru' ? th.accent : 'transparent', color: lang === 'ru' ? '#fff' : th.text, cursor: 'pointer' }}>Русский</button>
            <button type="button" onClick={() => setLang('en')} style={{ flex: 1, padding: 8, borderRadius: 10, border: `1px solid ${lang === 'en' ? th.accent : th.border}`, background: lang === 'en' ? th.accent : 'transparent', color: lang === 'en' ? '#fff' : th.text, cursor: 'pointer' }}>English</button>
          </div>

          <button type="submit" style={{ ...s.primaryBtn, background: th.accent, marginTop: 6 }}>{t.saveBtn}</button>
        </form>
      </div>
    );
  }

  if (screen === 'call' && activeChat) {
    return (
      <div style={{ ...s.fullScreen, background: callBg === 'Космос' ? 'radial-gradient(circle, #1e1b4b, #020617)' : callBg === 'Офис' ? '#1e293b' : '#090d16', color: '#fff', padding: 20, justifyContent: 'space-between' }}>
        <div style={{ textAlign: 'center', marginTop: 20 }}>
          <div style={{ fontSize: 12, color: '#38bdf8', letterSpacing: 2 }}>{t.callActive}</div>
          <h2 style={{ fontSize: 24, margin: '8px 0 4px' }}>::{activeChat.username}</h2>
          <div style={{ fontSize: 13, color: '#94a3b8' }}>{t.bg}: {callBg}</div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 110, height: 110, borderRadius: '50%', background: 'linear-gradient(45deg, #38bdf8, #6366f1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36, fontWeight: 'bold', boxShadow: '0 0 40px rgba(56,189,248,0.4)' }}>
            {isCamOn ? '📹' : activeChat.username.slice(0, 2).toUpperCase()}
          </div>

          <div style={{ width: '100%', maxWidth: 280, background: 'rgba(255,255,255,0.08)', padding: '10px 16px', borderRadius: 16 }}>
            <div style={{ fontSize: 12, marginBottom: 6, display: 'flex', justifyContent: 'space-between' }}>
              <span>🔊 Громкость</span>
              <span>{callVolume}%</span>
            </div>
            <input type="range" min="0" max="100" value={callVolume} onChange={(e) => setCallVolume(e.target.value)} style={{ width: '100%' }} />
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            {['Без фона', 'Космос', 'Офис'].map((bgName) => (
              <button
                key={bgName}
                onClick={() => setCallBg(bgName)}
                style={{ padding: '6px 12px', borderRadius: 20, border: '1px solid rgba(255,255,255,0.2)', background: callBg === bgName ? '#38bdf8' : 'rgba(255,255,255,0.08)', color: callBg === bgName ? '#000' : '#fff', fontSize: 12, cursor: 'pointer' }}
              >
                {bgName}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 16, marginBottom: 20 }}>
          <button onClick={() => setIsMuted(!isMuted)} style={{ ...s.callCtrlBtn, background: isMuted ? '#ef4444' : 'rgba(255,255,255,0.15)' }}>
            {isMuted ? '🔇' : '🎙️'}
          </button>
          <button onClick={() => setIsCamOn(!isCamOn)} style={{ ...s.callCtrlBtn, background: isCamOn ? '#38bdf8' : 'rgba(255,255,255,0.15)' }}>
            📹
          </button>
          <button onClick={() => setScreen('chat')} style={{ ...s.callCtrlBtn, background: '#ef4444' }}>
            📞
          </button>
        </div>
      </div>
    );
  }

  if (screen === 'chat' && activeChat) {
    return (
      <div style={{ ...s.fullScreen, background: th.bg, color: th.text }}>
        <div style={{ ...s.topHeader, padding: '12px 16px', background: th.card, borderBottom: `1px solid ${th.border}` }}>
          <button onClick={() => setScreen('main')} style={{ ...s.iconBtn, background: 'transparent', color: th.text, borderColor: 'transparent' }}>←</button>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 'bold', fontSize: 16 }}>{activeChat.id === user.id ? t.saved : `::${activeChat.username}`}</div>
            <div style={{ fontSize: 12, color: th.accent }}>{activeChat.status || 'В сети'}</div>
          </div>
          {activeChat.id !== user.id && (
            <button onClick={() => setScreen('call')} style={{ ...s.iconBtn, background: th.card, color: th.text, borderColor: th.border }}>📞</button>
          )}
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {messages.map((m) => {
            const isMe = m.sender_id === user.id;
            return (
              <div key={m.id} style={{ display: 'flex', flexDirection: 'column', alignItems: isMe ? 'flex-end' : 'flex-start' }}>
                <div
                  onClick={() => setReactMenuId(reactMenuId === m.id ? null : m.id)}
                  style={{
                    maxWidth: '78%',
                    padding: '10px 14px',
                    borderRadius: 18,
                    background: isMe ? th.msgMe : th.msgOther,
                    border: `1px solid ${th.border}`,
                    cursor: 'pointer',
                    position: 'relative'
                  }}
                >
                  {m.msg_type === 'photo' && m.media_data && (
                    <img src={m.media_data} alt="photo" style={{ maxWidth: '100%', borderRadius: 12, marginBottom: 4, display: 'block' }} />
                  )}
                  {m.msg_type === 'voice' && m.media_data && (
                    <audio controls src={m.media_data} style={{ height: 34, maxWidth: 210 }} />
                  )}
                  {m.msg_type === 'text' && <span>{m.content}</span>}

                  <div style={{ fontSize: 10, color: th.subtext, textAlign: 'right', marginTop: 4 }}>
                    {isMe ? '✓✓' : ''}
                  </div>

                  {m.reaction && (
                    <span style={{ position: 'absolute', bottom: -10, right: 8, background: th.card, border: `1px solid ${th.border}`, borderRadius: 12, padding: '1px 6px', fontSize: 12 }}>
                      {m.reaction}
                    </span>
                  )}
                </div>

                {reactMenuId === m.id && (
                  <div style={{ display: 'flex', gap: 6, background: th.card, border: `1px solid ${th.border}`, padding: '4px 10px', borderRadius: 20, marginTop: 4 }}>
                    {['❤️', '👍', '🔥', '😂'].map((em) => (
                      <button key={em} onClick={() => setReaction(m.id, em)} style={{ background: 'none', border: 'none', fontSize: 16, cursor: 'pointer' }}>
                        {em}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={sendTextMessage} style={{ padding: 10, background: th.card, borderTop: `1px solid ${th.border}`, display: 'flex', gap: 8, alignItems: 'center' }}>
          <input type="file" accept="image/*" ref={fileInputRef} onChange={handlePhotoSelect} style={{ display: 'none' }} />
          <button type="button" onClick={() => fileInputRef.current.click()} style={{ ...s.roundBtn, background: 'transparent', borderColor: th.border, color: th.text }}>📷</button>
          <button type="button" onClick={toggleVoice} style={{ ...s.roundBtn, background: isRecording ? '#ef4444' : 'transparent', borderColor: th.border, color: th.text }}>
            {isRecording ? '⏹' : '🎙️'}
          </button>
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t.msgPlaceholder}
            style={{ ...s.input, flex: 1, borderRadius: 24, color: th.text, borderColor: th.border }}
          />
          <button type="submit" style={{ ...s.roundBtn, background: th.accent, border: 'none', color: '#fff', fontWeight: 'bold' }}>↑</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ ...s.fullScreen, background: th.bg, color: th.text, padding: '14px 16px' }}>
      <div style={s.topHeader}>
        <button onClick={() => setScreen('profile')} style={{ ...s.profilePill, background: th.card, borderColor: th.border, color: th.text }}>
          <div style={{ ...s.avatarSmall, background: th.accent }}>{user.username.slice(0, 2).toUpperCase()}</div>
          <span style={{ fontSize: 13, fontWeight: 'bold' }}>::{user.username}</span>
        </button>

        <button onClick={() => setShowSearch(!showSearch)} style={{ ...s.iconBtn, background: th.card, borderColor: th.border, color: th.text }}>
          🔍
        </button>
      </div>

      {showSearch && (
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <input
            type="text"
            placeholder={t.searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{ ...s.input, flex: 1, color: th.text, borderColor: th.border }}
            autoFocus
          />
          <button type="submit" style={{ ...s.primaryBtn, padding: '0 16px', background: th.accent }}>{t.findBtn}</button>
        </form>
      )}

      <div style={s.radarWrapper}>
        <div style={{ ...s.orbitRing, width: 250, height: 250, borderColor: th.border }} />
        <div style={{ ...s.orbitRing, width: 170, height: 170, borderColor: th.border }} />

        <button onClick={() => openChat(user)} style={{ ...s.centerCore, background: th.accent }}>
          <span style={{ fontSize: 16 }}>★</span>
          <span style={{ fontSize: 9 }}>{t.saved}</span>
        </button>

        {contacts.map((person, idx) => {
          const baseAngle = (idx / Math.max(contacts.length, 1)) * 360 + rotation;
          const rad = (baseAngle * Math.PI) / 180;
          const radius = idx % 2 === 0 ? 105 : 75;
          const x = Math.cos(rad) * radius;
          const y = Math.sin(rad) * radius;
          const isOnline = person.status === 'В сети';

          return (
            <button
              key={person.id}
              onClick={() => openChat(person)}
              style={{ ...s.planetItem, transform: `translate(${x}px, ${y}px)`, color: th.text }}
            >
              <div style={{ ...s.planetCircle, background: th.card, borderColor: isOnline ? '#22c55e' : th.border }}>
                {person.username.slice(0, 2).toUpperCase()}
                {isOnline && <span style={s.onlineDot} />}
              </div>
              <span style={{ ...s.planetLabel, background: th.card }}>::{person.username}</span>
            </button>
          );
        })}
      </div>

      <div style={s.bentoSection}>
        {contacts.length === 0 ? (
          <div style={{ ...s.panelCard, background: th.card, borderColor: th.border, textAlign: 'center', fontSize: 13, color: th.subtext }}>
            {t.emptyRadar}
          </div>
        ) : (
          <div style={s.bentoGrid}>
            {contacts.slice(0, 4).map((c) => (
              <button
                key={c.id}
                onClick={() => openChat(c)}
                style={{ ...s.bentoCard, background: th.card, borderColor: th.border, color: th.text }}
              >
                <div style={{ fontWeight: 'bold', fontSize: 14 }}>::{c.username}</div>
                <div style={{ fontSize: 11, color: th.subtext, marginTop: 4 }}>{c.status || 'Не в сети'}</div>
              </button>
            ))}
          </div>
        )}

        <div style={{ ...s.bottomTabs, background: th.card, borderColor: th.border }}>
          {['chats', 'groups', 'channels'].map((item) => (
            <button
              key={item}
              onClick={() => setTab(item)}
              style={{
                flex: 1,
                padding: '10px 0',
                borderRadius: 20,
                border: 'none',
                background: tab === item ? th.accent : 'transparent',
                color: tab === item ? '#fff' : th.subtext,
                fontWeight: 'bold',
                fontSize: 13,
                cursor: 'pointer'
              }}
            >
              {item === 'chats' ? t.tabChats : item === 'groups' ? t.tabGroups : t.tabChannels}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const s = {
  fullScreen: { width: '100vw', height: '100dvh', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, -apple-system, sans-serif', boxSizing: 'border-box', overflow: 'hidden' },
  authCenter: { flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 20 },
  orbLogo: { width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, #38bdf8, #6366f1)' },
  panelCard: { width: '100%', maxWidth: 380, padding: 18, borderRadius: 20, border: '1px solid', display: 'flex', flexDirection: 'column', gap: 10, boxSizing: 'border-box' },
  input: { padding: '11px 14px', borderRadius: 12, background: 'rgba(0,0,0,0.2)', border: '1px solid', outline: 'none', fontSize: 14 },
  primaryBtn: { padding: '12px', borderRadius: 12, border: 'none', color: '#fff', fontWeight: 'bold', fontSize: 14, cursor: 'pointer' },
  dangerBtn: { padding: '8px 12px', borderRadius: 14, background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.4)', color: '#ef4444', fontSize: 12, cursor: 'pointer' },
  topHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' },
  profilePill: { display: 'flex', alignItems: 'center', gap: 8, padding: '5px 12px 5px 5px', borderRadius: 30, border: '1px solid', cursor: 'pointer' },
  avatarSmall: { width: 30, height: 30, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12, fontWeight: 'bold' },
  avatarBig: { width: 56, height: 56, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 20, fontWeight: 'bold' },
  iconBtn: { width: 38, height: 38, borderRadius: '50%', border: '1px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, cursor: 'pointer' },
  radarWrapper: { flex: 1, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 260 },
  orbitRing: { position: 'absolute', borderRadius: '50%', border: '1px solid' },
  centerCore: { width: 64, height: 64, borderRadius: '50%', border: 'none', color: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', cursor: 'pointer', zIndex: 2, boxShadow: '0 0 25px rgba(56,189,248,0.35)' },
  planetItem: { position: 'absolute', background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', zIndex: 3 },
  planetCircle: { width: 44, height: 44, borderRadius: '50%', border: '2px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: 13, position: 'relative' },
  onlineDot: { position: 'absolute', bottom: 0, right: 0, width: 10, height: 10, borderRadius: '50%', background: '#22c55e', border: '2px solid #070913' },
  planetLabel: { fontSize: 11, padding: '2px 8px', borderRadius: 10, marginTop: 4 },
  bentoSection: { display: 'flex', flexDirection: 'column', gap: 10, width: '100%', maxWidth: 420, margin: '0 auto' },
  bentoGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 },
  bentoCard: { padding: 12, borderRadius: 16, border: '1px solid', textAlign: 'left', cursor: 'pointer' },
  bottomTabs: { display: 'flex', padding: 4, borderRadius: 24, border: '1px solid' },
  roundBtn: { width: 40, height: 40, borderRadius: '50%', border: '1px solid', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, cursor: 'pointer' },
  callCtrlBtn: { width: 56, height: 56, borderRadius: '50%', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer' }
};
