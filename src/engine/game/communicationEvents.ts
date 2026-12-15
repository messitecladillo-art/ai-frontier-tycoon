import type {
  Appointment,
  Attachment,
  CommAction,
  CommsState,
  Message,
  Topic,
} from '@/components/comms/types';
import type { GameState, WorldSceneId } from './types';
import {
  CONTACTS,
  JOBS,
  commTime,
  contactById,
  contactName,
  formatTime,
  photoOf,
  previewMessage,
} from './communications';

const known = (id: string) => CONTACTS.some((p) => p.id === id);
const unique = (a: string[]) => Array.from(new Set(a));
const busy = (id: string, time: number) => {
  const t = time % 1440;
  if (id === 'su' || id === 'mo') return t < 570;
  if (id === 'yu' && t >= 600 && t < 780) return true;
  return t >= 1320 || t < 480;
};
const nextSlot = (at: number, delay: number) => {
  const due = at + delay;
  return due % 1440 > 1410 || due % 1440 < 510 ? (Math.floor(at / 1440) + 1) * 1440 + 540 : due;
};
function textReply(c: CommsState, who: string, topic: Topic, att?: Attachment) {
  const history = c.memories[who] ?? [];
  const regular: Record<string, string[]> = {
    mom: [
      '我刚把衣服收回来，楼下的桂花又开了。你吃饭没？',
      '今天试着照你说的，把字调大了一点。这回看得清了。',
    ],
    xia: [
      '刚把招牌的蓝色换掉了。远看像一小块晚霞。',
      '你散步时会不会也盯着别人家的窗台看？刚发现一盆开花的薄荷。',
    ],
    yu: [
      '修好了两台，还差一台。抽屉里找到了你落下的螺丝刀。',
      '在盘库存。晚上来西街的话，我把卷闸门留半扇。',
    ],
    su: [
      '数据里有个奇怪的例外。我已经写了三页解释，明天再读一遍。',
      '好消息，昨晚的实验复现了。我终于可以睡个午觉。',
    ],
    zhou: ['刚收到一箱旧书。里面有一本，夹着一张没用过的车票。', '今天没什么人来。正好把书架从头排了一遍。'],
    gu: ['刚从码头回来。少开了两个会，反而把原型跑通了。', '忙完这一轮，想找个没有信号的地方歇几天。'],
    nian: [
      '孩子们今天决定把班上的小机器人叫作小雨。',
      '有个学生坚持给每张学习卡都画上一扇门。她说这样就能进去了。',
    ],
    mo: [
      '把一个旧项目修好了。三年前提问题的那个人还在，回了个笑脸。',
      '我更新了一版文档。连上次卡住的步骤也加了图。',
    ],
    yao: [
      '今天采访了凌晨开门的面包房，录音全是打蛋器的声音。',
      '在整理采访。有人说，城市里最值钱的东西是安静。',
    ],
  };
  if (att?.kind === 'photo' && who === 'mom') return '看见啦。门口那一小块暖光，我很喜欢。等我也拍一张给你。';
  if (att?.kind === 'file') return '文件收到了。我会在「' + att.title + '」里留意你提到的细节。';
  if (att?.kind === 'location') return '原来是' + att.title + '。记下了，下次见面就去那附近吧。';
  if (att?.kind === 'song') return '好听。走到桥上的时候，刚好放到最喜欢的那一段。';
  const broken = history.at(-1)?.startsWith('失约');
  if (topic === 'memory') {
    const moment = [...history].reverse().find((m) => m.startsWith('散场后'));
    if (moment)
      return (
        '记得啊。' +
        moment +
        '。' +
        (moment.includes('听我') ? '我一直很庆幸那天没有急着走。' : '后来你说的那件事，怎么样了？')
      );
    return history.length
      ? '我还记得，' + history.at(-1) + '。那次之后，有些事情确实变了。'
      : '记得。那天你刚搬来，钥匙藏在一个蓝色的信封里。';
  }
  if (topic === 'invite')
    return broken
      ? '上次我在那边等了很久。这次如果来不了，提前告诉我吧。'
      : '好，时间和地点我都记下了。要改时间，提前和我说一声。';
  if (topic === 'apology')
    return broken ? '谢谢你愿意提起这件事。下次见面，我们再慢慢聊。' : '我听到了。等见面再说吧。';
  if (topic === 'work')
    return who === 'mom'
      ? '你忙起来总不记得吃饭。先把自己照顾好。'
      : '把想解决的问题讲清楚就行。能拿一页项目简报给我看看吗？';
  if (topic === 'thanks') return '我也记得你帮过我的时候。这就扯平了。';
  if (topic === 'help')
    return who === 'yu'
      ? '先把型号和显存记下来。带到西街吧，我帮你一起看。'
      : '可以。先把最难的那一件事告诉我，剩下的我们一件件来。';
  if (topic === 'share') return '收到了。今天的好心情也分给你一半。';
  const lines = regular[who] ?? ['看到了，晚点一起聊。'];
  return lines[c.messages.filter((m) => m.from === who).length % lines.length];
}
const visits: Record<string, string> = {
  xia: '她把画纸转过来。街口那家店还没有名字，窗口已经画进了你的侧影。',
  yu: '陈屿从工作台下面搬出一把小凳。两个人分着吃完了一袋还热的栗子。',
  mom: '饭盒还散着热气。她伸手把你衣领上的折角翻了过来。',
  su: '她把桌上的论文推到一边，说今天约你出来，是想好好晒一会太阳。',
  zhou: '他念起旧地图上的地名。许多路已经改名，他却记得每一个岔口。',
  gu: '顾沉收起手机，第一次谈起自己最想做、也最不赚钱的那件事。',
  nian: '她打开一叠画。孩子们用不同的颜色画出了他们心里的未来小镇。',
  mo: '他递来一只修好的键帽。「留给你。空格，记得留一点。」',
  yao: '沈遥没有按下录音键。今天这段话就留在风里。',
};

// Texts after a visit are personal, and arrive only after the player has left.
const afterVisit: Record<string, [string, string]> = {
  xia: [
    '回去的路上我把画改了。你说先不急着给那家店起名字，我留了一块空白。',
    '我把你说的那段日子，画成了一盏还亮着的窗。等颜料干了拿给你。',
  ],
  yu: [
    '修理铺第一次这么安静。谢谢你陪我把那台旧机器拆完，什么都没催。',
    '你说最近老是熬夜。我把店里的折叠床收拾好了，随时来躺一会儿。',
  ],
  mom: [
    '刚才一直是我在说。能把楼下那些小事讲给你听，真好。',
    '你说的事我记住了。汤冻了两份，忙的时候热一热，别空着胃。',
  ],
  su: [
    '今天第一次有人听我讲失败的那组数据，听到了最后一行。',
    '你说事情卡住时会出去走走。我把下一次散步写进了实验计划。',
  ],
  zhou: [
    '旧车票背面还有一行字。等你下次来，我把那一段念完。',
    '你说的那条小路我在旧地图上找到了。给你夹在柜台那本蓝皮书里。',
  ],
  gu: [
    '码头那班船开走了。今天终于把一直憋着的话说完了，错过一班也值。',
    '你说最近太忙。明天的例会我撤了，留一个早晨给自己吧。',
  ],
  nian: [
    '谢谢你耐心听我念完那一叠孩子们的问题。他们连月亮都想装进电脑。',
    '我把你的经历讲给孩子们听了，没提名字。有个孩子说，他也想试试。',
  ],
  mo: [
    '你一直没催我说话。后来那几分钟的安静，是我这周最喜欢的一段。',
    '我给你留了一张空白便签。什么时候想写下一步了，再写。',
  ],
  yao: [
    '平时都是我在问别人。今天有人听我把自己的故事说完，居然有点紧张。',
    '刚才那段我没有录。谢谢你愿意把那么私人的事告诉我。',
  ],
};

// The calendar uses one playable day per existing campaign week. A skipped interval
// processes every scheduled event once, independent of wall time or rendering.
export function communicationPatch(gs: GameState, action: CommAction): Partial<GameState> {
  const prev = gs.comms;
  const now = commTime(gs);
  const hasPendingStorySync =
    (gs.stack.ownedGpuIds.length > 0 && !prev.flags.includes('gpu')) ||
    (gs.market.ownModel.launched && !prev.flags.includes('launch')) ||
    ((gs.completedLabs.lab1 || gs.completedLabs.lab4) && !prev.flags.includes('lab-research')) ||
    (gs.completedLabs.lab3 && !prev.flags.includes('lab-ollama')) ||
    (gs.completedLabs.lab5 && !prev.flags.includes('lab-mcp-poll')) ||
    (gs.market.capital.completedRounds.length > 0 && !prev.flags.includes('vc-congrats')) ||
    (gs.answeredQuizIds.length >= 10 && !prev.flags.includes('mom-antiscam-post')) ||
    (gs.week >= 3 && !prev.flags.includes('scam-clone-call'));

  if (action.type === 'sync' && prev.now === now && !hasPendingStorySync) return {};
  const c: CommsState = { ...prev, now };
  const patch: Partial<GameState> = { comms: c };
  const uid = () => 'c' + ++c.seq;
  const note = (text: string, error = false) => {
    patch.latestToast = { id: Date.now(), text, tone: error ? 'rose' : 'cyan' };
  };
  const once = (flag: string, fn: () => void) => {
    if (!c.flags.includes(flag)) {
      c.flags = [...c.flags, flag];
      fn();
    }
  };
  const remember = (id: string, text: string) => {
    c.memories = { ...c.memories, [id]: [...(c.memories[id] ?? []), text].slice(-40) };
  };
  const msg = (
    thread: string,
    from: string,
    text: string,
    at = now,
    attachment?: Attachment,
    poll?: Message['poll']
  ) => {
    c.messages = [
      ...c.messages,
      { id: uid(), thread, from, text, at, attachment, poll, read: from === 'me' },
    ];
  };
  const later = (thread: string, from: string, text: string, delay: number, attachment?: Attachment) => {
    c.pending = [...c.pending, { id: uid(), thread, from, text, at: nextSlot(now, delay), attachment }];
  };
  const mail = (from: string, subject: string, body: string, at = now, attachment?: Attachment) => {
    c.mail = [{ id: uid(), from, subject, body, at, read: false, attachment }, ...c.mail];
  };
  const join = (
    person: string,
    title: string,
    at: number,
    place: WorldSceneId,
    id = uid(),
    status: Appointment['status'] = 'accepted'
  ) => {
    c.appointments = [...c.appointments, { id, person, title, at, place, status }];
  };
  const miss = (status: 'missed' | 'declined') => {
    const call = c.activeCall;
    if (!call) return;
    c.calls = c.calls.map((x) => (x.id === call.id ? { ...x, status } : x));
    c.activeCall = undefined;
    msg(call.person, call.person, '〔语音留言〕' + call.text + ' 有空再回给我就好。');
  };
  function incoming(person: string, at: number, video: boolean) {
    const call = {
      id: uid(),
      person,
      at,
      video,
      status: 'ringing' as const,
      text: contactById(person).greeting,
    };
    if (c.activeCall || c.prefs.dnd || c.prefs.muted.includes(person) || now - at >= 20) {
      c.calls = [{ ...call, status: 'missed' }, ...c.calls];
      msg(person, person, '〔语音留言〕' + call.text, at);
      return;
    }
    c.activeCall = call;
    c.calls = [call, ...c.calls];
  }
  const syncClock = () => {
    if (c.activeCall?.status === 'ringing' && now - c.activeCall.at >= 20) miss('missed');
    const due = c.pending.filter((e) => e.at <= now).sort((a, b) => a.at - b.at);
    if (due.length) {
      c.pending = c.pending.filter((e) => e.at > now);
      for (const event of due) msg(event.thread, event.from, event.text, event.at, event.attachment);
    }
    if (c.scheduledLetters.some((l) => l.at <= now)) {
      for (const l of c.scheduledLetters.filter((l) => l.at <= now))
        mail('me', '一封来自过去的信', l.text, l.at);
      c.scheduledLetters = c.scheduledLetters.filter((l) => l.at > now);
    }
    if (c.appointments.some((a) => (a.status === 'accepted' || a.status === 'pending') && now > a.at + 60)) {
      c.appointments = c.appointments.map((a) => {
        if ((a.status !== 'accepted' && a.status !== 'pending') || now <= a.at + 60) return a;
        if (a.status === 'accepted') {
          remember(a.person, '失约 · ' + a.title);
          msg(a.person, a.person, '我先回去了。下次见面前，我们重新确认一下时间吧。', a.at + 60);
        }
        return { ...a, status: a.status === 'pending' ? 'declined' : 'missed' };
      });
    }
    const events: [number, string, () => void][] = [
      [600, 'morning', () => msg('dinner', 'xia', '桥对面的面馆重新开门了，有人一起去吗？', 600)],
      [635, 'morning-reply', () => msg('dinner', 'yao', '帮我留个位子，采访结束就来。', 635)],
      [730, 'phone-1', () => incoming('mom', 730, true)],
      [
        910,
        'photo-slip',
        () =>
          msg('xia', 'xia', '等一下，刚才那张照片不要放大！桌上那个写了你名字的蛋糕……你没看见吧？', 910, {
            kind: 'photo',
            title: '误发的照片 · 窗边',
            id: 'cafe',
          }),
      ],
      [1320, 'unsent', () => msg('xia', 'xia', '对方撤回了一条消息。', 1320)],
      [
        1440 + 590,
        'unsent-back',
        () => msg('xia', 'xia', '昨晚其实想跟你说，展览选上了。写好又觉得太晚，还是留到早上吧。', 2030),
      ],
      [
        2880 + 710,
        'alumni',
        () => msg('alumni', 'yu', '谁手里还有毕业那天的合照？群里居然已经安静了这么久。', 3590),
      ],
      [
        4320 + 660,
        'lost',
        () => msg('yu', 'yu', '旧手机开机了，里面竟然还有你第一次来找我修电脑的短信。', 4980),
      ],
      [
        5760 + 1190,
        'moon',
        () => {
          const west = {
            id: 'moon-west',
            title: '桥畔的晚风',
            scene: 'street_west' as const,
            src: '/scenes/moon_west.svg',
            at: 6950,
          };
          const east = {
            id: 'moon-east',
            title: '实验楼的天台',
            scene: 'street_east' as const,
            src: '/scenes/moon_east.svg',
            at: 6950,
          };
          c.photos = [west, east, ...c.photos];
          msg('xia', 'xia', '抬头，今晚的月亮很近。', 6950, {
            kind: 'photo',
            id: west.id,
            title: west.title,
          });
          msg('su', 'su', '实验室停电了。隔着两个城区，咱们看到的是同一轮月亮。', 6950, {
            kind: 'photo',
            id: east.id,
            title: east.title,
          });
        },
      ],
      [
        7200 + 975,
        'old-draft',
        () => {
          const firstFriend = c.appointments.find((a) => a.status === 'met' && !a.id.startsWith('job-'));
          const line = firstFriend
            ? '第一次和' + contactName(c, firstFriend.person) + '见面的那天，回去的时候我故意绕了远路。'
            : '我还不认识这里的路。每次走到桥上，都得停下来找一下回家的方向。';
          mail(
            'me',
            '旧设备找回了一份草稿',
            '收件人一栏是空的。\n\n「' +
              line +
              ' 那时候真希望，能有人发条消息问我到家没有。」\n\n保存于初到星河镇的那个春天。',
            8175
          );
        },
      ],
    ];
    for (const [at, key, run] of events) if (prev.now < at && at <= now) once(key, run);
    for (let week = Math.floor(prev.now / 1440) + 2; week <= gs.week; week++) {
      const at = (week - 1) * 1440 + 510;
      const person = CONTACTS[(week + 1) % CONTACTS.length];
      const group = c.groups.filter((g) => g.members.length >= 2)[
        week % Math.max(1, c.groups.filter((g) => g.members.length >= 2).length)
      ];
      if (group) {
        const [a, b] = group.members;
        msg(
          group.id,
          a,
          [
            '周末有人去看露天电影吗？',
            '今天桥上起雾了，骑车慢一点。',
            '在社区广场摆了个旧物交换摊。',
            '咖啡馆周五有小型演出，给大家留了座。',
          ][week % 4],
          at
        );
        msg(
          group.id,
          b,
          ['我带上毯子。', '谢谢，已经到啦。', '我有一箱书！', '太好了，我去。'][week % 4],
          at
        );
      }
      c.posts = [
        {
          id: uid(),
          from: person.id,
          at,
          text: textReply(c, person.id, 'chat'),
          public: week % 2 === 0,
          liked: false,
          likes: (week % 11) + 1,
          comments: [],
        },
        ...c.posts,
      ].slice(0, 160);
      if (week % 3 === 0) incoming(person.id, at, false);
      if (week % 12 === 1) {
        msg('su', 'su', '我们这里先跨年了。新年快乐，下一次见面见！', at);
        if (now > at) msg('gu', 'gu', '码头的钟也响了。新年快乐！', at + 1);
        else later('gu', 'gu', '码头的钟也响了。新年快乐！', 1);
      }
    }
    const latestNet = gs.financialHistory.at(-1)?.netProfitRmb;
    if (latestNet !== undefined && latestNet < 0 && c.projects.some((p) => p.status === 'delivered')) {
      once('kindness', () =>
        mail(
          'nian',
          '孩子们写了一封信',
          '听说这阵子不容易。你交来的作品还在帮我们。今天全班一起给你画了一张向日葵。'
        )
      );
    }
    if (gs.stack.ownedGpuIds.length)
      once('gpu', () => msg('yu', 'yu', '听说机柜装好了。先留点散热余量，别把书堆在出风口。'));
    if (gs.market.ownModel.launched)
      once('launch', () =>
        mail('yao', '想邀请你做一期访谈', '新模型上线了！我想听听第一位用户遇到的事，可以在码头碰面吗？')
      );
    if (gs.completedLabs.lab1 || gs.completedLabs.lab4) {
      once('lab-research', () => {
        msg(
          'su',
          'su',
          '刚看到你跑通了底层推理/对齐实验！你的慢思考思路和我最近那篇论文不谋而合，有空来东区喝杯茶细聊？'
        );
        c.appointments = [
          ...c.appointments,
          {
            id: uid(),
            person: 'su',
            title: '和苏晚晴讨论大模型慢思考与推理架构',
            at: nextSlot(now, 150),
            place: 'street_east',
            status: 'pending',
          },
        ];
      });
    }
    if (gs.completedLabs.lab3) {
      once('lab-ollama', () =>
        mail(
          'nian',
          '社区机房的旧电脑跑起开源 AI 了！',
          '太感谢你的 INT4 量化与离线部署笔记！今天社区学校的孩子们在十年前的旧显卡上亲手跑通了开源模型，全班鼓掌了好久。'
        )
      );
    }
    if (gs.completedLabs.lab5) {
      once('lab-mcp-poll', () => {
        const studio = c.groups.find((g) => g.members.includes('mo')) ?? c.groups[0];
        if (studio) {
          msg(
            studio.id,
            'mo',
            '你把 Lab 5 的 MCP Agent 防越狱护栏打通啦！大家投个票：要不要把这套安全规则整理成开源模板发出去？',
            now,
            undefined,
            { options: ['全部开源给社区！', '先发科普精简版', '再测一周后发布'], votes: [2, 1, 0] }
          );
        } else {
          msg('mo', 'mo', '你把 MCP 防越狱护栏打通啦！我已经把安全模板收进工作室文档。');
        }
      });
    }
    if (gs.market.capital.completedRounds.length > 0) {
      once('vc-congrats', () => {
        incoming('gu', now, false);
        c.appointments = [
          ...c.appointments,
          {
            id: uid(),
            person: 'gu',
            title: '顾沉邀你去先锋海港庆功复盘融资',
            at: nextSlot(now, 180),
            place: 'street_frontier',
            status: 'pending',
          },
        ];
      });
    }
    if (gs.answeredQuizIds.length >= 10) {
      once('mom-antiscam-post', () => {
        c.posts = [
          {
            id: uid(),
            from: 'mom',
            at: now,
            text: '今天拿孩子教的 AI 防坑口诀，在小区广场拦下了三位差点买“¥9980 AI 暴富课”的邻居阿姨！科技懂一点，全家都安心。',
            public: false,
            liked: false,
            likes: 18,
            comments: [{ from: 'nian', text: '阿姨太厉害了！我们社区也需要这套科普口诀！' }],
          },
          ...c.posts,
        ].slice(0, 160);
      });
    }
    if (gs.week >= 3 && !c.activeCall && !c.prefs.dnd) {
      once('scam-clone-call', () => {
        const scamCall = {
          id: uid(),
          person: 'mom',
          at: now,
          video: false,
          status: 'ringing' as const,
          scamDefense: 'pending' as const,
          text: '喂！宝贝快点——我手机刚摔进水里了借路人号打给你，医院这边急需先转 ¥3,000 押金，千万别挂电话快转给我！（⚠️ 细听背景有高频断层电流声，疑似 3 秒 AI 声音克隆诈骗）',
        };
        c.calls = [scamCall, ...c.calls];
        c.activeCall = scamCall;
      });
    }
    if (c.messages !== prev.messages) c.messages.sort((a, b) => a.at - b.at);
  };
  syncClock();
  switch (action.type) {
    case 'minutes':
      if (c.groups.some((g) => g.id === action.thread) && action.text.trim())
        msg(action.thread, 'me', action.text.slice(0, 2500));
      break;
    case 'sync':
      break;
    case 'prefs':
      c.prefs = { ...c.prefs, ...action.patch };
      if (c.activeCall?.status === 'ringing' && (c.prefs.dnd || c.prefs.muted.includes(c.activeCall.person)))
        miss('missed');
      break;
    case 'notes':
      c.notes = action.text.slice(0, 8000);
      break;
    case 'draft':
      c.drafts = { ...c.drafts, [action.id]: action.text.slice(0, 3000) };
      break;
    case 'alias':
      c.aliases = { ...c.aliases, [action.person]: action.name.trim().slice(0, 24) };
      break;
    case 'readLetter':
      c.readLetters = unique([...c.readLetters, action.id]);
      break;
    case 'read':
      if (!c.messages.some((m) => m.thread === action.thread && !m.read)) return {};
      c.messages = c.messages.map((m) => (m.thread === action.thread && !m.read ? { ...m, read: true } : m));
      break;
    case 'send': {
      const { thread, topic, tone, attachment } = action;
      const group = c.groups.find((g) => g.id === thread);
      const who = group?.members[0] ?? thread;
      if (!known(who)) break;
      const invite = topic === 'invite';
      const at = action.at ?? nextSlot(now, 90);
      if (invite && (at <= now || at % 1440 < 480 || at % 1440 > 1410)) {
        note('请约在接下来可出行的时段。', true);
        break;
      }
      const place = action.place ?? contactById(who).place;
      const line = previewMessage(topic, tone, attachment);
      msg(thread, 'me', line + (invite ? ' · ' + formatTime(at) : ''), now, attachment);
      const response = textReply(c, who, topic, attachment);
      if (invite) {
        join(who, (group?.name ?? contactName(c, who)) + ' · 见面', at, place);
        msg(thread, who, response);
        note('已写入日历 · ' + formatTime(at));
      } else if (busy(who, now)) {
        const t = now % 1440;
        const wait = t >= 1320 ? 1440 - t + 570 : t < 570 ? 570 - t : 780 - t;
        later(thread, who, response, wait);
        note('对方正在忙，回到小镇后会收到回复。');
      } else msg(thread, who, response);
      if (group && group.members.length > 1)
        later(thread, group.members[1], '我也看到啦。等大家齐了再聊一会儿。', 12);
      if (topic === 'apology') remember(who, '你主动为上一次的事道了歉');
      if (topic === 'thanks') remember(who, '你专程发来一条感谢');
      if (tone === 'playful')
        once('sticker', () => later(thread, who, '小像素也学会了你常用的表情。 ʕ •ᴥ• ʔ', 8));
      if (attachment?.kind === 'photo' && who === 'mom')
        once('photo-home', () => {
          c.photos = [...c.photos, photoOf('from-mom', '从前回家的方向', 'home', now)];
          later('mom', 'mom', '这是你从前回家的方向。', 25, {
            kind: 'photo',
            id: 'from-mom',
            title: '家门口',
          });
        });
      if (topic === 'work' && !group && who !== 'mom')
        once('proposal-' + who, () =>
          mail(
            who,
            '关于刚才说的合作',
            '这里是我们可以一起做的第一件事。你可以先看看简报，时间合适再接。',
            now,
            { kind: 'file', title: '合作简报', id: 'archive' }
          )
        );
      break;
    }
    case 'group': {
      const members = unique(action.members.filter(known));
      if (members.length < 2 || !action.name.trim()) break;
      const id = uid();
      c.groups = [{ id, name: action.name.trim().slice(0, 32), members }, ...c.groups];
      msg(id, 'system', '你邀请了' + members.map((p) => contactName(c, p)).join('、') + '加入群聊。');
      break;
    }
    case 'members': {
      const members = unique(action.members.filter(known));
      c.groups = c.groups.map((g) => (g.id === action.id ? { ...g, members } : g));
      if (members.length) msg(action.id, 'system', '群成员已更新。');
      break;
    }
    case 'poll': {
      const options = unique(action.options.map((t) => t.trim()).filter(Boolean)).slice(0, 4);
      const g = c.groups.find((x) => x.id === action.thread);
      if (!g || options.length < 2 || !action.text.trim()) break;
      const votes = options.map(() => 0);
      g.members.forEach((_, i) => votes[i % options.length]++);
      msg(g.id, 'me', action.text, now, undefined, { options, votes });
      break;
    }
    case 'vote':
      c.messages = c.messages.map((m) => {
        if (m.id !== action.id || !m.poll || m.poll.choice !== undefined || !m.poll.options[action.choice])
          return m;
        const votes = m.poll.votes.slice();
        votes[action.choice]++;
        return { ...m, poll: { ...m.poll, votes, choice: action.choice } };
      });
      break;
    case 'call': {
      if (c.activeCall || !known(action.person)) break;
      const person = action.person;
      const missed = busy(person, now);
      const call = {
        id: uid(),
        person,
        at: now,
        video: action.video,
        status: missed ? ('missed' as const) : ('outgoing' as const),
        text: contactById(person).greeting,
      };
      c.calls = [call, ...c.calls];
      if (missed) {
        msg(person, person, '〔语音信箱〕暂时不方便接听，给我留一条消息吧。');
        note('对方暂时不方便接听。');
      } else c.activeCall = call;
      break;
    }
    case 'answer':
      if (c.activeCall?.status === 'ringing') {
        c.activeCall = { ...c.activeCall, status: 'answered' };
        c.calls = c.calls.map((x) => (x.id === c.activeCall?.id ? { ...x, status: 'answered' } : x));
      }
      break;
    case 'decline':
      if (c.activeCall?.status === 'ringing') miss('declined');
      break;
    case 'hangup':
      if (c.activeCall) {
        if (c.activeCall.status === 'ringing') {
          miss('declined');
          break;
        }
        const person = c.activeCall.person;
        remember(person, c.activeCall.video ? '我们隔着屏幕看到了彼此的生活' : '我们通了一次电话');
        msg(person, 'me', c.activeCall.video ? '视频通话已结束' : '语音通话已结束');
        if (person === 'mom' && c.calls.filter((x) => x.person === 'mom').length >= 2)
          once('voice', () => later('mom', 'mom', '〔语音留言〕……这个是按住说话吗？喂？听得到吗？', 10));
        c.activeCall = undefined;
      }
      break;
    case 'triggerScamCall': {
      const scamCall = {
        id: uid(),
        person: 'mom',
        at: now,
        video: false,
        status: 'ringing' as const,
        scamDefense: 'pending' as const,
        text: '喂！宝贝快点——我手机刚摔进水里了借路人号打给你，医院这边急需先转 ¥3,000 押金，千万别挂电话快转给我！（⚠️ 细听背景有高频断层电流声，疑似 3 秒 AI 声音克隆诈骗）',
      };
      c.flags = unique([...c.flags, 'scam-clone-call']);
      c.calls = [scamCall, ...c.calls];
      c.activeCall = scamCall;
      break;
    }
    case 'scamAction': {
      const active = c.activeCall;
      if (!active || active.scamDefense !== 'pending') break;
      const won = action.choice === 'passphrase' || action.choice === 'video_check';
      const outcome: 'passphrase' | 'video_check' | 'trapped' =
        action.choice === 'transfer' ? 'trapped' : action.choice;
      const feedback =
        action.choice === 'passphrase'
          ? '✅ 满分防诈！你立刻挂断陌生来电并用家庭私密暗语回拨核实，骗子原形毕露！（解锁百科《3秒声音克隆防诈》+150⚡）'
          : action.choice === 'video_check'
            ? '✅ 识破换脸！你要求对方切视频侧头挥手，AI 换脸立刻出现下巴边缘撕裂破绽并秒挂！（解锁百科《3秒声音克隆防诈》+150⚡）'
            : '🛡️ 惊险拦截！小像素 AI 护栏拦住了 ¥3,000 转账：3 秒清晰语音即可克隆亲友声线，以后凡遇急催转账务必先挂断、走原号核对家庭暗语！';

      const finished = { ...active, status: 'answered' as const, scamDefense: outcome, text: feedback };
      c.calls = c.calls.map((x) => (x.id === active.id ? finished : x));
      c.activeCall = undefined;
      patch.unlockedCodexIds = unique([...gs.unlockedCodexIds, 'voice_cloning']);
      if (won) {
        c.flags = unique([...c.flags, 'antiscam-win']);
        patch.computeCredits = gs.computeCredits + 150;
        msg(
          'mom',
          'mom',
          '刚刚真是吓我一跳，我一直在家里煲汤呢！幸好你机灵记住了咱家的防诈暗语，妈妈给你点一百个赞！'
        );
        note('🛡️ 识破 3 秒 AI 声音克隆诈骗！+150⚡ & 解锁防诈百科！');
      } else {
        msg(
          'mom',
          'mom',
          '刚听小像素说差点遇到 AI 假声音骗子啦！没事没事，钱没转出去就是最好的演练，今晚咱俩定一个只有咱家知道的暗语！'
        );
        note('🛡️ 小像素拦截了拟真诈骗转账！已为你解锁《AI 声音克隆防诈》指南。', true);
      }
      break;
    }
    case 'wait': {
      if (action.at <= now || Math.floor(action.at / 1440) !== gs.week - 1 || action.at % 1440 > 1410) break;
      const t = Math.floor(action.at % 1440);
      return { ...communicationPatch({ ...gs, timeOfDayMinutes: t }, { type: 'sync' }), timeOfDayMinutes: t };
    }
    case 'appointment': {
      const a = c.appointments.find((a) => a.id === action.id);
      if (!a || a.status === 'met') break;
      let updated = { ...a };
      if (action.action === 'decline') {
        updated.status = 'declined';
        msg(a.person, 'me', '这次先不约啦。我们下回再见！');
      }
      if (action.action === 'accept' && a.status === 'pending' && a.at + 60 >= now) {
        updated.status = 'accepted';
        msg(a.person, 'me', '约好啦。' + formatTime(a.at) + ' 见！');
      }
      if (
        action.action === 'reschedule' &&
        action.at &&
        action.at > now &&
        action.at % 1440 <= 1410 &&
        action.at % 1440 >= 480
      ) {
        updated = { ...a, at: action.at, status: 'accepted' };
        msg(a.person, a.person, '好，那就改到' + formatTime(action.at) + '。');
      }
      if (action.action === 'meet') {
        if (a.status !== 'accepted' || gs.currentScene !== a.place || now < a.at - 30 || now > a.at + 60)
          break;
        updated.status = 'met';
        remember(a.person, '我们赴约见了面 · ' + a.title);
        const job = JOBS.find((j) => 'job-' + j.id === a.id);
        c.meeting = {
          id: a.id,
          person: a.person,
          place: a.place,
          title: a.title,
          text: visits[a.person] + (job ? ' 你完成了试工，收到 ¥' + job.pay + '。' : ''),
        };
        if (job) patch.cashRmb = gs.cashRmb + job.pay;
      }
      c.appointments = c.appointments.map((x) => (x.id === a.id ? updated : x));
      break;
    }
    case 'finishMeeting': {
      if (!c.meeting) break;
      const { person } = c.meeting;
      const replies = afterVisit[person];
      if (action.choice)
        remember(
          person,
          action.choice === 'listen' ? '散场后你留下来听我慢慢说完' : '散场后你告诉了我最近的心事'
        );
      later(
        person,
        person,
        action.choice && replies
          ? replies[action.choice === 'listen' ? 0 : 1]
          : '刚才和你见面很开心。下次换我请客。',
        35
      );
      c.meeting = undefined;
      break;
    }
    case 'mailRead':
      c.mail = c.mail.map((m) => (m.id === action.id ? { ...m, read: true } : m));
      break;
    case 'mailReply': {
      const m = c.mail.find((x) => x.id === action.id);
      if (m && !m.reply && action.text.trim()) {
        c.mail = c.mail.map((x) => (x.id === m.id ? { ...m, reply: action.text.trim(), read: true } : x));
        if (known(m.from))
          later(m.from, m.from, '收到你的回信啦。关于「' + m.subject + '」，随时可以来找我。', 20);
      }
      break;
    }
    case 'letter': {
      if (action.text.trim() && Number.isSafeInteger(action.at) && action.at > now) {
        c.scheduledLetters = [
          ...c.scheduledLetters,
          { id: uid(), text: action.text.trim().slice(0, 2000), at: action.at },
        ];
        note('定时信已封好 · ' + formatTime(action.at));
      }
      break;
    }
    case 'photo':
      c.photos = [action.photo, ...c.photos.filter((p) => p.id !== action.photo.id)];
      break;
    case 'post': {
      if (!action.text.trim() && !action.attachment) break;
      const id = uid();
      c.posts = [
        {
          id,
          from: 'me',
          at: now,
          text: action.text.trim(),
          attachment: action.attachment,
          public: action.public,
          liked: false,
          likes: 0,
          comments: [],
        },
        ...c.posts,
      ];
      if (action.public)
        once('press-post', () => {
          later('yao', 'yao', '刚刚读到了你在广场的分享。愿意来码头聊聊背后的故事吗？', 15);
          join('yao', '星河人物志 · 采访邀请', nextSlot(now, 180), 'street_frontier', 'interview', 'pending');
        });
      else later('xia', 'xia', '在生活圈看到你的近况了。下次一起拍一张吧！', 20);
      break;
    }
    case 'like':
    case 'comment': {
      c.posts = c.posts.map((p) =>
        p.id !== action.id
          ? p
          : action.type === 'like'
            ? { ...p, liked: !p.liked, likes: Math.max(0, p.likes + (p.liked ? -1 : 1)) }
            : action.text.trim()
              ? { ...p, comments: [...p.comments, { from: 'me', text: action.text.trim() }] }
              : p
      );
      break;
    }
    case 'apply': {
      const j = JOBS.find((j) => j.id === action.id);
      if (!j || c.applied.includes(j.id)) break;
      c.applied = [...c.applied, j.id];
      const at = nextSlot(now, 100);
      join(j.person, j.title + ' · 面试与试工', at, contactById(j.person).place, 'job-' + j.id);
      mail(
        j.person,
        '面试已确认 · ' + j.title,
        '谢谢你的申请。' + formatTime(at) + ' 见。日历中可以查看地点或改约。试工补贴 ¥' + j.pay + '。'
      );
      note('面试已写入日历。');
      break;
    }
    case 'hire': {
      if (!known(action.id) || action.id === 'mom' || c.team.includes(action.id)) break;
      if (gs.cashRmb < 600) {
        note('余额不足，入组费用为 ¥600。', true);
        break;
      }
      patch.cashRmb = gs.cashRmb - 600;
      c.team = [...c.team, action.id];
      remember(action.id, '我们在同一间工作室共事');
      c.groups = c.groups.map((g) =>
        g.id === 'studio' ? { ...g, members: unique([...g.members, action.id]) } : g
      );
      msg('studio', action.id, '今天开始一起工作。需要我跟进的项目，直接分给我就好。');
      break;
    }
    case 'transfer': {
      if (
        !known(action.person) ||
        !Number.isSafeInteger(action.amount) ||
        action.amount <= 0 ||
        action.amount > gs.cashRmb
      ) {
        note('请检查收款人、转账金额和余额。', true);
        break;
      }
      patch.cashRmb = gs.cashRmb - action.amount;
      c.transfers = [{ person: action.person, amount: action.amount, at: now }, ...c.transfers];
      msg(action.person, 'me', '转账 ¥' + action.amount.toLocaleString() + ' · 已送达');
      later(action.person, action.person, '钱收到了，谢谢你。', 6);
      break;
    }
    case 'project': {
      const p = c.projects.find((p) => p.id === action.id);
      if (!p || p.status === 'delivered') break;
      const next = { ...p };
      if (action.action === 'accept' && p.status !== 'active') {
        next.status = 'active';
        msg(p.client, 'me', '我接下了「' + p.title + '」，会把进展发给你。');
      } else if (action.action === 'decline' && p.status === 'offer') {
        next.status = 'declined';
        msg(p.client, 'me', '这次暂时接不了，感谢邀请。');
      } else if (p.status === 'active') {
        if (action.action === 'assign' && action.person && c.team.includes(action.person)) {
          next.assignee = action.person;
          msg('studio', action.person, '「' + p.title + '」我来跟进。');
        }
        if (action.action === 'advance' && p.progress < 100) {
          if (gs.stamina < 8) {
            note('精力不足，休息后再继续。', true);
            break;
          }
          next.progress = Math.min(100, p.progress + (p.assignee ? 100 : 50));
          patch.stamina = gs.stamina - 8;
        }
        if (action.action === 'deliver' && p.progress >= 100) {
          next.status = 'delivered';
          patch.cashRmb = gs.cashRmb + p.reward;
          remember(p.client, '我们一起完成了「' + p.title + '」');
          mail(
            p.client,
            '验收通过 · ' + p.title,
            '成果已经收到，¥' + p.reward + ' 已转入你的账户。谢谢你把这件事做完。'
          );
          note('交付成功 · 收入 ¥' + p.reward);
        }
      }
      c.projects = c.projects.map((x) => (x.id === p.id ? next : x));
      break;
    }
  }
  return patch;
}
