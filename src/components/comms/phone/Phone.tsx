import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  BatteryFull,
  Bell,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  House,
  LockKeyhole,
  Monitor,
  Moon,
  PhoneCall,
  Signal,
  Smartphone,
  Sparkles,
  Sun,
  Tablet,
  VolumeX,
  Watch,
  X,
  type LucideIcon,
} from 'lucide-react';
import { contactName, formatTime, previewMessage, TOPICS } from '@/engine/game/communications';
import { getGameSeason, getTimePeriod } from '@/engine/world/rpgSceneRenderer';
import type { AppId, CommsState, Device, DeviceProps, Message } from '../types';
import { IslandSky, type SkyTheme } from './IslandSky';
import { withBase } from '@/engine/world/assetUrl';
import { Notes, PhoneSettings, FIRST_ROOM } from './PhoneTools';
import { dock, folderTile, getLayout, goTo, TILES, type AppTile, type Shortcut } from './launcher';
import './phone.css';

const devices: [Device, string, LucideIcon][] = [
  ['phone', '手机', Smartphone],
  ['watch', '手表', Watch],
  ['tablet', '平板', Tablet],
  ['desktop', '电脑', Monitor],
];

type Notice = { app: AppId; title: string; body: string; at: number; id: string; thread?: string };
function unreadSummary(messages: Message[], muted: string[]) {
  const silenced = new Set(muted);
  const latest = new Map<string, Message>();
  let count = 0;
  for (const m of messages) {
    if (m.read || m.from === 'me' || silenced.has(m.thread)) continue;
    count++;
    if ((latest.get(m.thread)?.at ?? -Infinity) <= m.at) latest.set(m.thread, m);
  }
  return { count, latest };
}

function notices(c: CommsState, latest: Map<string, Message>): Notice[] {
  const feed: Notice[] = [];
  for (const m of latest.values()) {
    const group = c.groups.find((g) => g.id === m.thread);
    const who = contactName(c, m.from);
    feed.push({
      app: 'chat',
      thread: m.thread,
      title: group?.name ?? who,
      body: (group ? who + ' · ' : '') + (m.text || m.attachment?.title || '收到新消息'),
      at: m.at,
      id: m.id,
    });
  }
  for (const m of c.mail) {
    if (!m.read)
      feed.push({ app: 'mail', title: '新邮件', body: m.subject, at: m.at, id: m.id, thread: m.id });
  }
  for (const a of c.appointments) {
    if (a.status === 'pending' || (a.status === 'accepted' && a.at >= c.now && a.at <= c.now + 60)) {
      feed.push({
        app: 'calendar',
        title: a.status === 'pending' ? '待回复的约定' : '即将开始',
        body: a.title,
        at: a.at,
        id: a.id,
      });
    }
  }
  return feed.sort((a, b) => b.at - a.at);
}

function Tile({ tile, badge = 0, onClick }: { tile: AppTile; badge?: number; onClick: () => void }) {
  const [name, Icon, color] = tile;
  return (
    <button type="button" aria-label={name} className="isle-tile" onClick={onClick}>
      <span className="isle-glyph" style={{ '--accent': color } as CSSProperties}>
        <Icon strokeWidth={2.1} />
        {badge > 0 && <i>{badge > 99 ? '99+' : badge}</i>}
      </span>
      <span>{name}</span>
    </button>
  );
}

function QuickReply({ p, thread }: { p: DeviceProps; thread: string }) {
  const [topic, set] = useState<'thanks' | 'chat' | 'memory'>();
  if (!topic)
    return (
      <button className="isle-quick" type="button" onClick={() => set('chat')}>
        快速回复
      </button>
    );
  return (
    <div className="isle-tray">
      <section>
        <div className="isle-tray-label">
          <strong>回复 {contactName(p.c, thread)}</strong>
          <button type="button" aria-label="取消快速回复" onClick={() => set(undefined)}>
            <X size={17} />
          </button>
        </div>
        <div className="isle-tray-actions">
          {(['chat', 'thanks', 'memory'] as const).map((item) => (
            <button key={item} type="button" aria-pressed={item === topic} onClick={() => set(item)}>
              {TOPICS[item]}
            </button>
          ))}
        </div>
        <div className="isle-quick-text">{previewMessage(topic, 'warm')}</div>
        <button
          className="isle-quick"
          type="button"
          onClick={() => {
            p.send({ type: 'read', thread });
            p.send({ type: 'send', thread, topic, tone: 'warm' });
            set(undefined);
            p.open('chat', thread);
          }}
        >
          发送给 {contactName(p.c, thread)}
        </button>
      </section>
    </div>
  );
}

function HomeGrid({ p, badge }: { p: DeviceProps; badge: (key: Shortcut) => number }) {
  const [folder, setFolder] = useState('');
  const [page, setPage] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const { visible, folders } = getLayout(p.c.prefs);
  const count = p.device === 'tablet' ? 24 : 12;
  const pages = Math.ceil(visible.length / count);
  const current = Math.min(page, pages - 1);
  const appIcon = (key: Shortcut) => (
    <Tile key={key} tile={TILES[key]} badge={badge(key)} onClick={() => goTo(p, key)} />
  );
  return (
    <>
      <div
        className="isle-grid-panel"
        onTouchStart={(e) => {
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchCancel={() => {
          touch.current = null;
        }}
        onTouchEnd={(e) => {
          if (!touch.current) return;
          const dx = e.changedTouches[0].clientX - touch.current.x,
            dy = e.changedTouches[0].clientY - touch.current.y;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy))
            setPage(Math.max(0, Math.min(pages - 1, current + (dx < 0 ? 1 : -1))));
          touch.current = null;
        }}
      >
        <div className="isle-grid" key={current}>
          {visible
            .slice(current * count, (current + 1) * count)
            .map((item) =>
              'app' in item ? (
                appIcon(item.app)
              ) : (
                <Tile
                  key={'folder-' + item.folder}
                  tile={folderTile(item.folder)}
                  badge={folders[item.folder].reduce((n, key) => n + badge(key), 0)}
                  onClick={() => setFolder(item.folder)}
                />
              )
            )}
        </div>
      </div>
      {pages > 1 && (
        <nav className="isle-pages" aria-label="桌面分页">
          <button type="button" onClick={() => setPage((current + pages - 1) % pages)} aria-label="上一页">
            <ChevronLeft size={14} />
          </button>
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={'桌面第 ' + (i + 1) + ' 页'}
              aria-current={i === current ? 'page' : undefined}
              onClick={() => setPage(i)}
            >
              <i />
            </button>
          ))}
          <button type="button" onClick={() => setPage((current + 1) % pages)} aria-label="下一页">
            <ChevronRight size={14} />
          </button>
        </nav>
      )}
      <div className="isle-dock">{dock.map(appIcon)}</div>
      {folder && folders[folder] && (
        <div className="isle-folder" onClick={() => setFolder('')}>
          <section onClick={(e) => e.stopPropagation()}>
            <div>
              <b>{folder}</b>
              <button type="button" aria-label="收起文件夹" onClick={() => setFolder('')}>
                <X size={19} />
              </button>
            </div>
            <div className="isle-grid">{folders[folder].map(appIcon)}</div>
          </section>
        </div>
      )}
    </>
  );
}

export function Phone(props: DeviceProps) {
  const { gs, c, device, app, thread, close, open, switchDevice, children } = props;
  const [tray, setTray] = useState(false);
  const [badImage, setBadImage] = useState('');
  useEffect(() => {
    setTray(false);
  }, [app, thread, device]);
  const watch = device === 'watch';
  const onHome = app === 'home';
  const locked = app === 'lock';
  const scene = locked || onHome;
  const prefs = c.prefs;
  const clock = [Math.floor(gs.timeOfDayMinutes / 60), gs.timeOfDayMinutes % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
  const period = getTimePeriod(gs.timeOfDayMinutes);
  const wet = gs.week % 3 === 1;
  const SeasonIcon = wet ? CloudRain : period === 'night' ? Moon : Sun;
  const season = getGameSeason(gs.week);
  const auto: SkyTheme = period === 'night' ? 'night' : period === 'sunset' ? 'dusk' : 'day';
  const theme: SkyTheme =
    prefs.wallpaper === 'auto'
      ? auto
      : prefs.wallpaper === 'day' || prefs.wallpaper === 'night'
        ? prefs.wallpaper
        : 'dusk';
  const photo =
    gs.week > 12 && prefs.wallpaper === FIRST_ROOM.id
      ? FIRST_ROOM
      : c.photos.find((pic) => pic.id === prefs.wallpaper && pic.src);
  const oldRoom = photo === FIRST_ROOM;
  const { count: unread, latest } = useMemo(
    () => unreadSummary(c.messages, prefs.muted),
    [c.messages, prefs.muted]
  );
  const mail = c.mail.filter((m) => !m.read).length;
  const pending = c.appointments.filter((a) => a.status === 'pending').length;
  const badge = (key: Shortcut) =>
    key === 'chat' ? unread : key === 'mail' ? mail : key === 'calendar' ? pending : 0;
  const alerts = notices(c, latest);
  const glance = alerts.find((n) => n.app === 'chat') ?? alerts[0];
  const isCalling = !!c.activeCall && app !== 'calls';
  const openNotice = (n: Notice) => {
    setTray(false);
    open(n.app, n.thread);
  };
  const shortcut = (id: Shortcut) => (
    <Tile key={id} tile={TILES[id]} badge={badge(id)} onClick={() => goTo(props, id)} />
  );
  const date = (
    <span className="isle-date">
      <SeasonIcon size={14} />
      {season.label} · 第 {gs.week} 周
    </span>
  );
  const notice = (n: Notice) => {
    const [, Icon, color] = TILES[n.app];
    return (
      <button type="button" key={n.app + ':' + n.id} className="isle-notice" onClick={() => openNotice(n)}>
        <span style={{ background: color }}>
          <Icon size={18} />
        </span>
        <span>
          <span>
            <b>{n.title}</b>
            <small>{formatTime(n.at)}</small>
          </span>
          <span>{n.body}</span>
        </span>
      </button>
    );
  };
  const alarmButton = (
    <button
      type="button"
      className="isle-bell"
      aria-label="通知中心"
      aria-expanded={tray}
      onClick={() => setTray(!tray)}
    >
      <Bell size={17} />
      {alerts.length > 0 && <i />}
    </button>
  );
  const title = devices.find(([id]) => id === device)?.[1] ?? '手机';
  return (
    <div
      className={
        'isle-assembly isle-' +
        device +
        (prefs.largeText ? ' isle-large' : '') +
        (!scene ? ' isle-running' : '')
      }
      role="dialog"
      aria-modal="true"
      aria-label={'星屿' + title}
    >
      <div className="isle-case">
        <div className="isle-screen">
          {scene && (
            <>
              {photo && photo.src !== badImage ? (
                <img
                  className="isle-photo-bg"
                  src={withBase(photo.src)}
                  alt=""
                  onError={() => setBadImage(photo.src)}
                />
              ) : (
                <IslandSky theme={theme} rain={wet && (locked || prefs.wallpaper === 'auto')} />
              )}
              <div className={'isle-shade' + (locked ? ' isle-nightshade' : '')} />
            </>
          )}
          <div className="isle-status">
            <button
              type="button"
              className="isle-status-time"
              aria-label="查看日历"
              onClick={() => {
                setTray(false);
                open('calendar');
              }}
            >
              {scene ? (
                <>
                  <Sparkles size={12} /> 星屿
                </>
              ) : (
                clock
              )}
            </button>
            {prefs.dnd && <Moon size={12} aria-label="免打扰" />}
            {prefs.silent && <VolumeX size={13} aria-label="静音" />}
            <span className="isle-sensor" />
            <Signal size={14} />
            <BatteryFull size={18} />
            <button
              type="button"
              aria-label={'关闭' + title}
              title={'关闭' + title + '  ·  Esc'}
              onClick={close}
            >
              <X size={18} />
            </button>
          </div>
          {isCalling && (
            <button
              type="button"
              className="isle-call"
              onClick={() => {
                setTray(false);
                open('calls');
              }}
            >
              <PhoneCall size={15} />
              {contactName(c, c.activeCall!.person)}
              {c.activeCall?.status === 'ringing' ? ' 来电' : ' · 返回通话'}
              <ChevronRight size={14} />
            </button>
          )}
          {locked && (
            <div className="isle-lock">
              <button
                className="isle-lock-top"
                type="button"
                onClick={() => open('home')}
                aria-label="解锁到桌面"
              >
                <LockKeyhole size={17} />
                <time>{clock}</time>
                {date}
              </button>
              <div className="isle-lock-alerts">
                {oldRoom && <span className="isle-muted">那时还没有机柜，桌上只有一台旧电脑。</span>}
                {prefs.dnd && (
                  <span className="isle-muted">
                    <Moon size={15} /> 免打扰
                  </span>
                )}
                {!prefs.dnd && alerts.slice(0, 2).map(notice)}
              </div>
              <div className="isle-lock-foot">
                {alarmButton}
                <button type="button" className="isle-unlock" onClick={() => open('home')}>
                  轻触解锁 <ChevronRight size={16} />
                </button>
                <button
                  type="button"
                  className="isle-round"
                  aria-label="打开相机"
                  onClick={() => props.launch('camera')}
                >
                  <Camera size={18} />
                </button>
              </div>
            </div>
          )}
          {onHome && (
            <div className="isle-home">
              <div className="isle-clock-row">
                <button
                  type="button"
                  className="isle-clock"
                  title="日历与约定"
                  onClick={() => open('calendar')}
                >
                  <time>{clock}</time>
                  {date}
                </button>
                <div className="isle-clock-actions">
                  {alarmButton}
                  <button
                    type="button"
                    className="isle-round"
                    title="锁屏"
                    aria-label="锁屏"
                    onClick={() => open('lock')}
                  >
                    <LockKeyhole size={16} />
                  </button>
                </div>
              </div>
              {watch ? (
                <div className="isle-watchface">
                  <div className="isle-grid">
                    {(['chat', 'calls', 'calendar', 'mail'] as Shortcut[]).map(shortcut)}
                  </div>
                  {prefs.dnd ? (
                    <div className="isle-muted">
                      <Moon size={13} /> 免打扰
                    </div>
                  ) : glance ? (
                    <>
                      {notice(glance)}
                      {glance.app === 'chat' && glance.thread && (
                        <QuickReply key={glance.thread} p={props} thread={glance.thread} />
                      )}
                    </>
                  ) : (
                    <div className="isle-muted">
                      <Check size={12} /> 已看完最新消息
                    </div>
                  )}
                </div>
              ) : (
                <HomeGrid p={props} badge={badge} />
              )}
            </div>
          )}
          {!scene && (
            <>
              <div className="isle-title">
                <button type="button" aria-label="返回桌面" onClick={() => open('home')}>
                  <House size={17} />
                  <span>桌面</span>
                </button>
                <strong>{TILES[app][0]}</strong>
                {alarmButton}
              </div>
              <div className="isle-view">
                {app === 'notes' ? (
                  <Notes {...props} />
                ) : app === 'settings' ? (
                  <PhoneSettings {...props} />
                ) : (
                  children
                )}
              </div>
            </>
          )}
          {tray && (
            <div className="isle-tray" onClick={() => setTray(false)}>
              <section onClick={(e) => e.stopPropagation()}>
                <div className="isle-tray-label">
                  <strong>通知中心</strong>
                  <button type="button" aria-label="收起通知中心" onClick={() => setTray(false)}>
                    <X size={19} />
                  </button>
                </div>
                <div className="isle-tray-actions">
                  <button
                    type="button"
                    aria-pressed={prefs.dnd}
                    onClick={() => props.send({ type: 'prefs', patch: { dnd: !prefs.dnd } })}
                  >
                    <Moon size={14} />
                    免打扰
                  </button>
                  <button
                    type="button"
                    aria-pressed={prefs.silent}
                    onClick={() => props.send({ type: 'prefs', patch: { silent: !prefs.silent } })}
                  >
                    <VolumeX size={14} />
                    静音
                  </button>
                </div>
                <div className="isle-tray-list">
                  {alerts.length ? (
                    alerts.map(notice)
                  ) : (
                    <div className="isle-muted">
                      <Check size={16} /> 暂无新通知
                    </div>
                  )}
                </div>
              </section>
            </div>
          )}
        </div>
      </div>
      <nav className="isle-switch" aria-label="切换设备">
        {devices.map(([id, name, Icon]) => (
          <button
            key={id}
            type="button"
            aria-pressed={device === id}
            title={'切换到' + name}
            onClick={() => {
              setTray(false);
              if (id !== device)
                switchDevice(
                  id,
                  scene || (id === 'watch' && app === 'settings') ? 'home' : app,
                  scene ? undefined : thread
                );
              else open('home');
            }}
          >
            <Icon size={18} />
            <span>{name}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
