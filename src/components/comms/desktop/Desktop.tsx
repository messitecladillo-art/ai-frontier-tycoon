import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import {
  Activity,
  AppWindow,
  ArrowLeft,
  BellOff,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  Check,
  CircleUserRound,
  CloudSun,
  Compass,
  ContactRound,
  FileChartColumn,
  FolderClosed,
  Globe2,
  Headphones,
  Home,
  Image,
  Landmark,
  LayoutGrid,
  Lightbulb,
  Mail,
  Maximize2,
  MessageCircleMore,
  Minimize2,
  Minus,
  Monitor,
  Moon,
  Newspaper,
  Notebook,
  Phone,
  Radio,
  Settings,
  Smartphone,
  Snowflake,
  SquareTerminal,
  Star,
  Sun,
  Tablet,
  Watch,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { AppId, DeviceProps, LaunchTarget } from '../types';
import { Harbour } from './Harbour';
import './desktop.css';

type Program = Exclude<AppId, 'home' | 'lock'> | Exclude<LaunchTarget, `scene:${string}`>;
const program: Record<Program, [string, LucideIcon, string]> = {
  meeting: ['视频会议', Video, '#427a97'],
  chat: ['星语', MessageCircleMore, '#4ca69f'],
  mail: ['邮箱', Mail, '#5981cc'],
  calendar: ['日历', CalendarDays, '#e6766d'],
  contacts: ['通讯录', ContactRound, '#a88468'],
  social: ['生活圈', CloudSun, '#359fa5'],
  forum: ['星河广场', Radio, '#9457aa'],
  calls: ['电话', Phone, '#52a977'],
  jobs: ['人才招聘', BriefcaseBusiness, '#a35c8c'],
  projects: ['协作项目', FileChartColumn, '#6680cd'],
  files: ['星屿云盘', FolderClosed, '#d79242'],
  browser: ['浏览器', Compass, '#2985ae'],
  photos: ['照片', Image, '#d76580'],
  bank: ['银行', Landmark, '#4a749d'],
  news: ['星闻', Newspaper, '#bf624c'],
  notes: ['备忘录', Notebook, '#ca8643'],
  settings: ['桌面设置', Settings, '#737894'],
  map: ['城市地图', Globe2, '#66a66b'],
  music: ['音乐', Headphones, '#d06b83'],
  market: ['交易所', Activity, '#0c948d'],
  camera: ['拍立得', Camera, '#707baa'],
  workstation: ['AI工作流&订单', SquareTerminal, '#4f5c84'],
  cooling: ['GPU散热运维', Snowflake, '#2989b5'],
  labs: ['开发实验室', Lightbulb, '#bb7c3e'],
  tutor: ['小像素', Star, '#956fab'],
  codex: ['智算百科', BookOpen, '#3395a9'],
  mailbox: ['实体信箱', Mail, '#517d8d'],
  bulletin: ['公告栏', AppWindow, '#c58745'],
  passport: ['护照', CircleUserRound, '#cd6850'],
  album: ['回忆相册', Image, '#9274c1'],
};
const shortcuts: LaunchTarget[] = [
  'map',
  'music',
  'market',
  'camera',
  'workstation',
  'cooling',
  'labs',
  'tutor',
  'codex',
  'mailbox',
  'bulletin',
  'passport',
  'album',
];
const spaces: Program[][] = [
  ['files', 'chat', 'mail', 'browser', 'photos', 'calendar', 'social', 'news'],
  ['workstation', 'cooling', 'projects', 'mail', 'jobs', 'market', 'meeting', 'files'],
];
const docks: Program[][] = [
  ['chat', 'mail', 'files', 'projects', 'browser', 'music', 'settings'],
  ['chat', 'mail', 'projects', 'calendar', 'workstation', 'bank', 'settings'],
];
const allPrograms = Object.keys(program) as Program[];
type Frame = { id: AppId; thread?: string; dx: number; dy: number; max: boolean };
const defFrame = (id: AppId): Frame => ({ id, dx: 0, dy: 0, max: false });

export function Desktop(props: DeviceProps) {
  const { gs, c, app, open, launch, switchDevice, thread, send, children, close } = props;
  const [stack, setStack] = useState<Frame[]>([]);
  const [launcher, setLauncher] = useState(false);
  const [filter, setFilter] = useState('');
  const [switcher, setSwitcher] = useState(false);
  const [clockOpen, setClockOpen] = useState(false);
  const desk = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLElement>(null);
  const moving = useRef<{ x: number; y: number; dx: number; dy: number; capX: number; capY: number } | null>(
    null
  );
  const hasApp = app !== 'home' && app !== 'lock';
  const frame = stack.find((f) => f.id === app) ?? defFrame(app);
  const pref = c.prefs,
    office = pref.office ? 1 : 0;
  const unread = (id: Program) =>
    id === 'mail'
      ? c.mail.filter((m) => !m.read).length
      : id === 'chat'
        ? c.messages.filter((m) => !m.read && !pref.muted.includes(m.thread)).length
        : 0;
  const night =
    pref.desktopWallpaper === 'moon' ||
    (pref.desktopWallpaper !== 'sunset' && (gs.timeOfDayMinutes >= 1170 || gs.timeOfDayMinutes < 360));
  const time = [Math.floor(gs.timeOfDayMinutes / 60), gs.timeOfDayMinutes % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
  const upcoming = c.appointments
    .filter((a) => a.status === 'accepted' && a.at >= c.now)
    .sort((a, b) => a.at - b.at)[0];
  const season = ['春', '夏', '秋', '冬'][Math.floor(((gs.week - 1) % 12) / 3)];
  const running = stack.slice(-6).map((item) => item.id as Program);
  const dock = Array.from(new Set([...docks[office], ...running]));
  function dismiss() {
    setLauncher(false);
    setSwitcher(false);
    setClockOpen(false);
    setFilter('');
  }
  function start(id: Program) {
    dismiss();
    if (shortcuts.includes(id as LaunchTarget)) launch(id as LaunchTarget);
    else open(id as AppId, stack.find((f) => f.id === id)?.thread);
  }
  function changeFrame(patch: Partial<Frame>) {
    setStack((list) => list.map((f) => (f.id === app ? { ...f, ...patch } : f)));
  }
  useEffect(() => {
    if (!hasApp) return;
    setStack((list) => [
      ...list.filter((f) => f.id !== app),
      { ...(list.find((f) => f.id === app) ?? defFrame(app)), thread },
    ]);
    dismiss();
  }, [app, thread, hasApp]);
  useEffect(() => {
    const reset = () => setStack((list) => list.map((f) => ({ ...f, dx: 0, dy: 0 })));
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, []);
  function beginDrag(e: PointerEvent<HTMLElement>) {
    if (
      frame.max ||
      e.button !== 0 ||
      !desk.current ||
      !windowRef.current ||
      (e.target as Element).closest('button')
    )
      return;
    const bounds = desk.current.getBoundingClientRect();
    const box = windowRef.current.getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    moving.current = {
      x: e.clientX,
      y: e.clientY,
      dx: frame.dx,
      dy: frame.dy,
      capX: Math.max(0, (bounds.width - box.width) / 2),
      capY: Math.max(0, (bounds.height - box.height) / 2),
    };
  }
  function drag(e: PointerEvent<HTMLElement>) {
    const m = moving.current;
    if (!m) return;
    const clamp = (x: number, max: number) => Math.max(-max, Math.min(x, max));
    changeFrame({ dx: clamp(m.dx + e.clientX - m.x, m.capX), dy: clamp(m.dy + e.clientY - m.y, m.capY) });
  }
  function tile(id: Program, kind: 'pin' | 'icon' | 'tile') {
    const [name, Glyph, color] = program[id],
      badge = unread(id);
    return (
      <button
        key={id}
        title={name}
        aria-label={name}
        className={`sdesk-${kind}${app === id ? ' is-active' : ''}`}
        data-running={running.includes(id) || undefined}
        onClick={() => (app === id && kind === 'pin' ? open('home') : start(id))}
      >
        <span className="sdesk-glyph" style={{ '--ink': color } as CSSProperties}>
          <Glyph aria-hidden="true" />
          {badge > 0 && <em>{Math.min(badge, 99)}</em>}
        </span>
        {kind !== 'pin' && <span>{name}</span>}
      </button>
    );
  }
  const chooseSpace = (mode: boolean) => {
    send({ type: 'prefs', patch: { office: mode } });
    dismiss();
    open('home');
  };
  const showTray = switcher || launcher || clockOpen;
  return (
    <div
      className="sdesk-shell"
      role="region"
      aria-label="星屿桌面"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && showTray && !e.nativeEvent.isComposing) {
          e.stopPropagation();
          dismiss();
        }
      }}
    >
      <Harbour night={night} />
      <div className="sdesk-bar">
        <button
          className="sdesk-brand"
          title="显示桌面"
          onClick={() => {
            dismiss();
            open('home');
          }}
        >
          <Star size={15} fill="#ffcb72" color="#ffe1a0" />
          <b>星屿桌面</b>
        </button>
        <div className="sdesk-modes">
          <button aria-pressed={!office} onClick={() => chooseSpace(false)}>
            <Home size={13} />
            个人
          </button>
          <button aria-pressed={!!office} onClick={() => chooseSpace(true)}>
            <BriefcaseBusiness size={13} />
            办公
          </button>
        </div>
        <span className="sdesk-studio">{office ? gs.companyName : ''}</span>
        {c.activeCall && app !== 'calls' && (c.activeCall.status !== 'ringing' || !pref.dnd) && (
          <button
            className="sdesk-in-call"
            aria-label="返回通话"
            title="返回通话"
            onClick={() => start('calls')}
          >
            <Phone size={14} />
            <span>{c.activeCall.status === 'ringing' ? '来电' : '通话中'}</span>
          </button>
        )}
        {pref.dnd && <BellOff size={14} aria-label="免打扰" />}
        <button
          className="sdesk-device"
          onClick={() => {
            dismiss();
            setSwitcher(!switcher);
          }}
          aria-expanded={switcher}
          title="切换设备"
        >
          <Smartphone size={15} />
          <span>切换设备</span>
        </button>
        <button
          className="sdesk-clock"
          onClick={() => {
            dismiss();
            setClockOpen(!clockOpen);
          }}
          title="日历与约定"
        >
          <span>第 {gs.week} 周</span> {time}
        </button>
        <button className="sdesk-off" title="退出电脑" aria-label="退出电脑" onClick={close}>
          <X size={17} />
        </button>
      </div>
      <div ref={desk} className="sdesk-space">
        <div className="sdesk-icons" inert={showTray || (hasApp && frame.max)}>
          {spaces[office].map((id) => tile(id, 'icon'))}
        </div>
        {!hasApp && !showTray && (
          <div className="sdesk-clockcard">
            <div>
              {season}季　|　第 {gs.week} 周
            </div>
            <strong>{time}</strong>
            <button onClick={() => open(office ? 'projects' : 'calendar')}>
              {office ? <BriefcaseBusiness size={14} /> : <CalendarDays size={14} />}
              <span>
                {office
                  ? `${c.projects.filter((p) => p.status === 'active').length} 项协作中 · ${c.team.length} 位伙伴`
                  : upcoming
                    ? upcoming.title
                    : '今天的日程'}
              </span>
            </button>
          </div>
        )}
        {hasApp && (
          <section
            ref={windowRef}
            className={`sdesk-window${frame.max ? ' is-max' : ''}`}
            style={{ '--dx': frame.dx + 'px', '--dy': frame.dy + 'px' } as CSSProperties}
          >
            <div
              className="sdesk-title"
              onPointerDown={beginDrag}
              onPointerMove={drag}
              onLostPointerCapture={() => {
                moving.current = null;
              }}
              onDoubleClick={(e) => {
                if (!(e.target as Element).closest('button')) changeFrame({ max: !frame.max });
              }}
            >
              {thread && (
                <button title="返回列表" aria-label="返回列表" onClick={() => open(app)}>
                  <ArrowLeft size={15} />
                </button>
              )}
              <span>{program[app][0]}</span>
              <button aria-label="最小化" title="最小化" onClick={() => open('home')}>
                <Minus size={16} />
              </button>
              <button
                className="sdesk-size"
                aria-label={frame.max ? '还原' : '最大化'}
                title={frame.max ? '还原' : '最大化'}
                onClick={() => changeFrame({ max: !frame.max })}
              >
                {frame.max ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
              </button>
              <button
                aria-label="关闭窗口"
                title="关闭窗口"
                onClick={() => {
                  setStack((list) => list.filter((f) => f.id !== app));
                  open('home');
                }}
              >
                <X size={16} />
              </button>
            </div>
            <div className="sdesk-content" key={app}>
              {app === 'settings' ? (
                <div className="sdesk-pref">
                  <h2>桌面壁纸</h2>
                  <div>
                    {(
                      [
                        ['auto', '跟随时间', Monitor],
                        ['sunset', '橘色海湾', Sun],
                        ['moon', '银月海湾', Moon],
                      ] as const
                    ).map(([id, label, Icon]) => {
                      const on =
                        (id === 'auto' && !['moon', 'sunset'].includes(pref.desktopWallpaper)) ||
                        pref.desktopWallpaper === id;
                      return (
                        <button
                          key={id}
                          aria-pressed={on}
                          onClick={() => send({ type: 'prefs', patch: { desktopWallpaper: id } })}
                        >
                          <Icon size={22} />
                          {label}
                          {on && <Check size={16} />}
                        </button>
                      );
                    })}
                  </div>
                  <h2>通知</h2>
                  <label>
                    <input
                      type="checkbox"
                      checked={pref.dnd}
                      onChange={() => send({ type: 'prefs', patch: { dnd: !pref.dnd } })}
                    />{' '}
                    所有设备免打扰
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      checked={pref.silent}
                      onChange={() => send({ type: 'prefs', patch: { silent: !pref.silent } })}
                    />{' '}
                    通讯静音
                  </label>
                  <button onClick={() => switchDevice('phone', 'settings')}>
                    <Smartphone size={15} />
                    手机设置
                  </button>
                </div>
              ) : (
                children
              )}
            </div>
          </section>
        )}
      </div>
      {showTray && <button aria-label="收起面板" className="sdesk-dismiss" onClick={dismiss} />}
      {launcher && (
        <section className="sdesk-tray sdesk-launch">
          <div className="sdesk-search">
            <LayoutGrid size={17} />
            <input
              autoFocus
              placeholder="查找应用"
              aria-label="查找应用"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const id = allPrograms.find((a) => program[a][0].includes(filter.trim()));
                  if (id) start(id);
                }
              }}
            />
            <button aria-label="关闭应用列表" onClick={dismiss}>
              <X size={18} />
            </button>
          </div>
          <div>
            {allPrograms.filter((a) => program[a][0].includes(filter.trim())).map((id) => tile(id, 'tile'))}
            {!allPrograms.some((a) => program[a][0].includes(filter.trim())) && <p>没有找到这个应用</p>}
          </div>
        </section>
      )}
      {switcher && (
        <div className="sdesk-tray sdesk-dropdown">
          {(
            [
              ['phone', '手机', Smartphone],
              ['tablet', '平板', Tablet],
              ['watch', '手表', Watch],
            ] as const
          ).map(([id, label, Icon]) => (
            <button key={id} onClick={() => switchDevice(id, hasApp ? app : 'home', thread)}>
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>
      )}
      {clockOpen && (
        <div className="sdesk-tray sdesk-dropdown">
          <span>
            {season}季 · 第 {gs.week} 周　{time}
          </span>
          <button onClick={() => start('calendar')}>
            <CalendarDays size={16} />
            {upcoming?.title ?? '打开日历'}
          </button>
          <button onClick={() => start('notes')}>
            <Notebook size={16} />
            备忘录
          </button>
        </div>
      )}
      <nav className="sdesk-dock" aria-label="任务栏">
        <button
          className="sdesk-start"
          title="所有应用"
          aria-label="所有应用"
          aria-expanded={launcher}
          onClick={() => {
            dismiss();
            setLauncher(!launcher);
          }}
        >
          <LayoutGrid size={22} />
          <span>应用</span>
        </button>
        <div className="sdesk-pins">{dock.map((id) => tile(id, 'pin'))}</div>
      </nav>
    </div>
  );
}
