import {
  Aperture,
  BookOpen,
  Bot,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  ChartNoAxesCombined,
  CircleUserRound,
  ClipboardList,
  Cloud,
  Compass,
  ContactRound,
  FolderOpen,
  House,
  Images,
  Landmark,
  Lock,
  Mail,
  Mailbox,
  Map as MapIcon,
  MessagesSquare,
  Music2,
  Newspaper,
  NotebookPen,
  PanelsTopLeft,
  PencilRuler,
  Phone,
  Radio,
  Settings,
  Snowflake,
  Telescope,
  Video,
  WalletCards,
  type LucideIcon,
} from 'lucide-react';
import type { AppId, DeviceProps, LaunchTarget, Prefs } from '../types';

export type Shortcut = AppId | Exclude<LaunchTarget, `scene:${string}`>;
export type AppTile = [string, LucideIcon, string];
export const TILES = {
  home: ['桌面', House, '#495277'],
  lock: ['锁屏', Lock, '#495277'],
  chat: ['星语', MessagesSquare, '#249e82'],
  contacts: ['通讯录', ContactRound, '#4871c5'],
  calls: ['电话', Phone, '#319b6c'],
  camera: ['相机', Camera, '#515476'],
  mail: ['邮箱', Mail, '#447dd1'],
  calendar: ['日历', CalendarDays, '#e0635e'],
  social: ['生活圈', Aperture, '#dc7174'],
  forum: ['星河广场', Radio, '#7558bc'],
  jobs: ['招聘', BriefcaseBusiness, '#c5773d'],
  projects: ['项目', ClipboardList, '#377d92'],
  files: ['云盘', Cloud, '#458ec3'],
  browser: ['浏览器', Compass, '#3578b8'],
  meeting: ['会议室', Video, '#3569a5'],
  photos: ['相册', Images, '#bc6598'],
  bank: ['银行', Landmark, '#387c82'],
  news: ['星闻', Newspaper, '#b95656'],
  notes: ['备忘录', NotebookPen, '#cd8838'],
  settings: ['设置', Settings, '#606888'],
  music: ['音乐', Music2, '#cd5986'],
  market: ['智算行情', ChartNoAxesCombined, '#256761'],
  workstation: ['订单', WalletCards, '#8263b2'],
  cooling: ['散热', Snowflake, '#2989b5'],
  map: ['地图', MapIcon, '#5c9c55'],
  labs: ['实验台', Telescope, '#48649e'],
  tutor: ['小像素', Bot, '#4865a9'],
  album: ['回忆录', BookOpen, '#b97560'],
  mailbox: ['信箱', Mailbox, '#427996'],
  bulletin: ['公告栏', PanelsTopLeft, '#a36c46'],
  codex: ['百科', PencilRuler, '#9776b9'],
  passport: ['护照', CircleUserRound, '#437a62'],
} satisfies Record<Shortcut, AppTile>;

export const folderTile = (name: string): AppTile => [name, FolderOpen, '#655690'];
export const dock: Shortcut[] = ['calls', 'chat', 'contacts', 'camera'];
const launch: LaunchTarget[] = [
  'market',
  'workstation',
  'cooling',
  'map',
  'labs',
  'tutor',
  'camera',
  'album',
  'mailbox',
  'bulletin',
  'codex',
  'passport',
  'music',
];
export const goTo = (props: DeviceProps, key: Shortcut) => {
  if ((launch as string[]).includes(key)) props.launch(key as LaunchTarget);
  else props.open(key as AppId);
};

const defaults: Shortcut[] = [
  'mail',
  'social',
  'forum',
  'calendar',
  'map',
  'photos',
  'news',
  'bank',
  'notes',
  'music',
  'tutor',
  'settings',
  'jobs',
  'projects',
  'files',
  'browser',
  'market',
  'workstation',
  'labs',
  'codex',
  'meeting',
  'album',
  'mailbox',
  'bulletin',
];

// Derive a complete page layout from potentially older saves; every app stays reachable.
export function getLayout(prefs: Prefs) {
  const seen = new Set<string>();
  const order = [...prefs.order, ...defaults].filter((id): id is Shortcut => {
    if (!defaults.includes(id as Shortcut) || seen.has(id)) return false;
    seen.add(id);
    return true;
  });
  const folders: Record<string, Shortcut[]> = Object.create(null);
  const owner = new Map<Shortcut, string>();
  for (const [name, items] of Object.entries(prefs.folders)) {
    if (!name.trim() || !Array.isArray(items)) continue;
    for (const item of items) {
      const id = item as Shortcut;
      if (!order.includes(id) || owner.has(id)) continue;
      (folders[name] ??= []).push(id);
      owner.set(id, name);
    }
  }
  const shown = new Set<string>();
  const visible: ({ app: Shortcut } | { folder: string })[] = [];
  for (const app of order) {
    const name = owner.get(app);
    if (!name) visible.push({ app });
    else if (!shown.has(name)) {
      shown.add(name);
      visible.push({ folder: name });
    }
  }
  return { order, folders, visible, owner };
}
