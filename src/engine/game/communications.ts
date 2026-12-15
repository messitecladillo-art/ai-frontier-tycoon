import type { Attachment, CommsState, Contact, Tone, Topic, Project, Photo } from '@/components/comms/types';
import type { GameState, WorldSceneId } from './types';

function character(
  id: string,
  name: string,
  role: string,
  place: WorldSceneId,
  color: string,
  birthday: string,
  bio: string,
  greeting: string,
  voice: number
): Contact {
  return { id, name, role, place, color, birthday, bio, greeting, voice };
}
export const CONTACTS: Contact[] = [
  character(
    'xia',
    '林知夏',
    '独立设计师',
    'starlight_cafe',
    '#cb6547',
    '春 · 12 日',
    '会为一扇好看的窗户多走两站。正替河边旧店画新招牌。',
    '看见窗外那条橘色的云了吗？等一下，我把镜头转过去。',
    590
  ),
  character(
    'yu',
    '陈屿',
    '硬件工程师',
    'street_west',
    '#237882',
    '秋 · 03 日',
    '西街维修铺的老同学。动手比打字快，忙时总把手机忘在抽屉里。',
    '能听见吗？刚把风扇关了。你说，我听着。',
    315
  ),
  character(
    'mom',
    '妈妈',
    '家人',
    'home',
    '#be7953',
    '冬 · 19 日',
    '总在小区门口拍花，发来时会特意圈出刚开的那一朵。',
    '正洗菜呢，听见水声没有？等会儿，给你看看咱家窗台。',
    450
  ),
  character(
    'su',
    '苏晚晴',
    '大学研究员',
    'street_east',
    '#635497',
    '夏 · 06 日',
    '研究低成本语言模型，喜欢深夜的图书馆和没有结论的讨论。',
    '我在走廊里说话。实验刚跑完，有个结果特别有意思。',
    508
  ),
  character(
    'zhou',
    '周远山',
    '旧书店店主',
    'festival_plaza',
    '#996337',
    '冬 · 05 日',
    '说话慢，写信也慢。熟悉镇上每一块被换掉的旧门牌。',
    '我把门口的铃摘了，今天可以慢慢讲。',
    262
  ),
  character(
    'gu',
    '顾沉',
    '创业合伙人',
    'street_frontier',
    '#345d86',
    '秋 · 21 日',
    '把需求写在车票背面。谈成一笔生意后总去码头吹风。',
    '我在候船厅，还有一刻钟。先说最重要的事吧。',
    342
  ),
  character(
    'nian',
    '许念',
    '社区教师',
    'festival_plaza',
    '#43795b',
    '春 · 24 日',
    '周末带孩子们做小发明，正在收集可以离线使用的学习工具。',
    '你听，操场下课了。孩子们一直在问上回那个小机器人。',
    554
  ),
  character(
    'mo',
    '林默',
    '开源维护者',
    'street_east',
    '#517389',
    '夏 · 17 日',
    '喜欢把聊天记录整理成文档。下雨时常去咖啡馆修旧键盘。',
    '刚好按下保存。有一行注释，想听听你的意见。',
    370
  ),
  character(
    'yao',
    '沈遥',
    '独立记者',
    'street_frontier',
    '#a84a67',
    '秋 · 11 日',
    '随身带着旧录音笔，想写一本关于普通人如何使用新技术的书。',
    '我在河岸找角度。今天不采访，就聊聊你。',
    478
  ),
];
const people: Record<string, Contact> = Object.fromEntries(CONTACTS.map((p) => [p.id, p]));
export const contactById = (id: string) =>
  Object.hasOwn(people, id)
    ? people[id]
    : character(id, id === 'me' ? '我' : '星屿服务台', '系统', 'home', '#515b89', '', '', '', 440);
export function contactName(c: CommsState, id: string) {
  return (
    (Object.hasOwn(c.aliases, id) && c.aliases[id]) ||
    c.groups.find((g) => g.id === id)?.name ||
    contactById(id).name
  );
}
export const JOBS = [
  {
    id: 'sign',
    title: '河畔招牌数字修复',
    company: '雨巷设计所',
    person: 'xia',
    description: '将褪色老照片里的街道招牌重新描出来，整理一套可检索的图样。',
    pay: 850,
  },
  {
    id: 'lab',
    title: '机房巡检助理',
    company: '西街修理铺',
    person: 'yu',
    description: '记录风扇、功耗和温度读数，协助核对新设备到货清单。',
    pay: 1200,
  },
  {
    id: 'school',
    title: '社区周末助教',
    company: '星河社区学校',
    person: 'nian',
    description: '陪小朋友认识第一段程序，一起制作离线词典。',
    pay: 680,
  },
];
export const TOPICS: Record<Topic, string> = {
  chat: '聊聊近况',
  invite: '见个面',
  work: '聊合作',
  help: '请你帮忙',
  memory: '说起往事',
  apology: '认真道歉',
  thanks: '谢谢你',
  share: '分享日常',
};
export const TONES: Record<Tone, string> = { warm: '温柔', direct: '直接', playful: '俏皮' };
const texts: Record<Topic, [string, string, string]> = {
  chat: ['今天过得怎么样？刚好有空，想听你说说。', '最近忙什么呢？', '今天有没有值得记进日记的小事？'],
  invite: ['想和你坐一会，找个时间见面吧？', '有空见面聊聊吗？', '把屏幕换成面对面，怎么样？'],
  work: [
    '我在琢磨一个新项目，很想听听你的意见。',
    '有个项目，愿意一起做吗？',
    '这里有个奇怪的点子，缺一个一起折腾的人。',
  ],
  help: [
    '有件事我一个人想不明白，方便帮我看看吗？',
    '遇到个难题，需要你的建议。',
    '大脑有点卡住了，可以借用你的脑细胞吗？',
  ],
  memory: ['刚才想起我们初识的日子，你还记得吗？', '还记得上次那件事吗？', '猜猜我今天翻到了哪一段回忆？'],
  apology: [
    '上次没能顾及你的感受，对不起。我想认真补上。',
    '上次是我的错，对不起。',
    '欠你一句对不起，和一杯诚意满满的热茶。',
  ],
  thanks: ['想到你上次为我做的事，想好好说声谢谢。', '谢谢你帮我。', '今天的最佳搭档奖，颁给你！'],
  share: ['今天遇到了喜欢的东西，第一个想分享给你。', '分享给你，看看？', '叮！一份今天的小小快乐，请查收。'],
};
export function previewMessage(topic: Topic, tone: Tone, attachment?: Attachment) {
  const line = texts[topic][tone === 'direct' ? 1 : tone === 'playful' ? 2 : 0];
  return line + (attachment ? '\n「' + attachment.title + '」' : '');
}
export function formatTime(at: number) {
  const m = Math.floor(at % 1440);
  return (
    '第' +
    (Math.floor(at / 1440) + 1) +
    '周 ' +
    String(Math.floor(m / 60)).padStart(2, '0') +
    ':' +
    String(m % 60).padStart(2, '0')
  );
}
export const commTime = (gs: Pick<GameState, 'week' | 'timeOfDayMinutes'>) =>
  (gs.week - 1) * 1440 + gs.timeOfDayMinutes;
const scenes: Record<string, string> = {
  home: 'home_lv1',
  street_west: 'street_west',
  street_east: 'street_east',
  street_frontier: 'street_frontier',
  festival_plaza: 'plaza_festival',
  starlight_cafe: 'interior_cafe',
};
export const photoOf = (id: string, title: string, scene: WorldSceneId, at: number): Photo => ({
  id,
  title,
  scene,
  at,
  src: '/scenes/' + (scenes[scene] || 'interior_lab') + '.png',
});
export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'orchard',
    title: '一间没有网络的教室',
    client: 'nian',
    description: '给三所乡村学校做一套离线学习卡。先用一节课验证，再交付可复制的版本。',
    progress: 0,
    status: 'offer',
    reward: 2600,
  },
  {
    id: 'archive',
    title: '老街的声音档案',
    client: 'zhou',
    description: '清理店主们的访谈录音，为街角的声音展览整理索引。',
    progress: 0,
    status: 'offer',
    reward: 1800,
  },
  {
    id: 'forge',
    title: '小机房的夏天',
    client: 'yu',
    description: '梳理旧机房的电费、风扇记录，交付一张节能值班表。',
    progress: 0,
    status: 'offer',
    reward: 3100,
  },
];
export function createComms(now = 510): CommsState {
  const first = now - 24;
  return {
    version: 1,
    now,
    seq: 0,
    notes: '',
    aliases: {},
    memories: {},
    readLetters: [],
    flags: [],
    pending: [],
    calls: [],
    scheduledLetters: [],
    drafts: {},
    archiveId:
      globalThis.crypto?.randomUUID?.() ?? 'isle-' + Date.now() + '-' + Math.random().toString(36).slice(2),
    archiveCount: 0,
    prefs: {
      wallpaper: 'dusk',
      dnd: false,
      silent: false,
      ringtone: '星光',
      largeText: false,
      order: [],
      folders: {},
      muted: [],
      ringtones: {},
      desktopWallpaper: 'dusk',
      office: false,
    },
    groups: [
      { id: 'neighbors', name: '星河镇邻里群', members: ['zhou', 'nian', 'yu', 'xia'] },
      { id: 'studio', name: '周三的工作室', members: ['gu', 'mo', 'su'] },
      { id: 'dinner', name: '今晚吃什么', members: ['xia', 'yu', 'yao'] },
      { id: 'alumni', name: '大学宿舍 404', members: ['yu', 'mo', 'gu'] },
      { id: 'community', name: '开源咖啡角', members: ['su', 'mo', 'nian'] },
      { id: 'press', name: '星河创业者互助会', members: ['gu', 'yao', 'xia'] },
    ],
    messages: [
      {
        id: 'm0',
        thread: 'neighbors',
        from: 'zhou',
        text: '旧书店门口的伞架修好了。借走的伞，晴天再还就行。',
        at: first,
        read: true,
      },
      {
        id: 'm1',
        thread: 'neighbors',
        from: 'nian',
        text: '收到，我替孩子们先借两把！',
        at: first + 2,
        read: true,
      },
      {
        id: 'm2',
        thread: 'yu',
        from: 'yu',
        text: '西街的铺子开门了。电脑有问题，拿来就行。',
        at: first + 6,
        read: true,
      },
      {
        id: 'm3',
        thread: 'mom',
        from: 'mom',
        text: '安顿下来了吗？有空拍张你回家的路，给我看看。',
        at: first + 10,
        read: false,
      },
      {
        id: 'm4',
        thread: 'xia',
        from: 'xia',
        text: '我在星光咖啡馆画新招牌。窗边有个好位置，要不要来坐会儿？',
        at: first + 21,
        read: false,
        attachment: { kind: 'location', title: '星光咖啡馆', id: 'starlight_cafe' },
      },
    ],
    appointments: [
      {
        id: 'coffee',
        person: 'xia',
        title: '窗边的第二杯咖啡',
        place: 'starlight_cafe',
        at: Math.floor(now / 1440) * 1440 + (now % 1440 > 970 ? 1440 : 0) + 1020,
        status: 'pending',
      },
    ],
    mail: DEFAULT_PROJECTS.map((p, i) => ({
      id: 'mail-' + p.id,
      from: p.client,
      subject: p.title,
      body: p.description + '\n\n项目预算 ¥' + p.reward + '。如果你有空，欢迎回信聊聊。',
      at: first + i,
      project: p.id,
      read: i !== 0,
      attachment: { kind: 'file', title: p.title + ' · 项目简报', id: p.id },
    })),
    posts: [
      {
        id: 'sun',
        from: 'xia',
        at: first + 8,
        text: '我把旧街上的每一扇窗都画下来了。你最喜欢哪一扇？',
        public: false,
        liked: false,
        likes: 6,
        comments: [{ from: 'yu', text: '最左边，我家店的那扇。' }],
        attachment: { kind: 'photo', title: '西街清晨', id: 'west' },
      },
      {
        id: 'pub',
        from: 'yao',
        at: first + 2,
        text: '想采访在小镇用旧电脑做新东西的人。欢迎带作品来码头找我。',
        public: true,
        liked: false,
        likes: 16,
        comments: [{ from: 'mo', text: '翻到一台还能开机的旧笔记本！' }],
      },
      {
        id: 'os',
        from: 'mo',
        at: first,
        text: '开源咖啡角周末开放。可以带着没做完的小项目来，也可以只喝杯茶。',
        public: true,
        liked: false,
        likes: 9,
        comments: [],
      },
    ],
    photos: [
      photoOf('west', '西街清晨', 'street_west', first),
      photoOf('cafe', '窗边留座', 'starlight_cafe', first + 1),
    ],
    projects: DEFAULT_PROJECTS.map((p) => ({ ...p })),
    applied: [],
    team: [],
    transfers: [],
  };
}
