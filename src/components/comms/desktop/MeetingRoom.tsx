import { useEffect, useState } from 'react';
import {
  Check,
  ChevronRight,
  FileText,
  Mic,
  MicOff,
  PhoneOff,
  Send,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CONTACTS, contactById, contactName, formatTime, photoOf } from '@/engine/game/communications';
import { getSceneDisplayTitle } from '@/engine/game/npcSchedule';
import { withBase } from '@/engine/world/assetUrl';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { Avatar } from '../stories/Avatar';
import type { DeviceProps } from '../types';
import './meeting.css';

const agenda = [
  {
    title: '项目计划',
    prompt: '这个项目的第一步该怎么走？',
    outcomes: ['先做一份样稿，听听使用者怎么说。', '把现有材料整理清楚，再排分工。'],
  },
  {
    title: '团队招募',
    prompt: '这次找新伙伴，你最在意什么？',
    outcomes: ['约一轮短面谈，把工作内容说清。', '先在社区公开询问大家的意向。'],
  },
  {
    title: '研究讨论',
    prompt: '如果只有一周，应该先验证什么？',
    outcomes: ['用一小组样本验证，再决定是否扩展。', '先请同行审阅现有结果。'],
  },
  {
    title: '亲友小聚',
    prompt: '周末的空闲时间，大家想怎么过？',
    outcomes: ['各拍一张窗外的照片，留作纪念。', '下次在咖啡馆见，一起翻翻旧相册。'],
  },
];

const lines: Record<string, string[]> = {
  xia: [
    '给我留半天。我想拿着纸样去河边，让店主亲手试一遍。',
    '我会问问他，最不舍得丢掉的草稿是哪一张。',
    '同一份内容换两种排版，看看哪一版让人少问一次路。',
    '别穿得太正式，我想画一张大家的速写。',
  ],
  yu: [
    '别忘了算上旧设备。我去找台最慢的机器试。',
    '先一起排查个小故障，话不用太多。',
    '先把功耗和温度记下来，数据比风扇声准。',
    '周末铺子关门，我可以把落灰的老相机带出来。',
  ],
  mom: [
    '总得先问人家需要什么。你上回做的大字版，我现在还在用。',
    '找个说到做到的人，你也别什么都往自己身上揽。',
    '要不我替你试试？遇到不会用的地方，我给你记下来。',
    '想看看你那边的天。窗台那盆花，又冒了两个新芽。',
  ],
  su: [
    '分头动手之前，能不能先写下来，怎样才算做完？',
    '不同专业的人会提出我们没想过的问题。',
    '留一组从没碰过的样本。最后那天再揭开答案。',
    '这次我保证把电脑留在家里。上次真的抱歉。',
  ],
  zhou: [
    '旧档案别按名字排。巷口的店都改过好几次招牌了。',
    '招人的信贴到书店橱窗吧，总有人会停下来读。',
    '我这儿有两份相隔十年的目录，可以借你核对。',
    '翻相册好啊。看见老街的合照，说不定我还叫得出名字。',
  ],
  gu: [
    '先把最难解释的那一页讲给客户，今天就能知道值不值得做。',
    '先把预算和交接时间写进邀请，大家都省心。',
    '先比较同等开销下的结果，别一开始就添设备。',
    '只要不定在清晨，我就能赶上从码头回来的车。',
  ],
  nian: [
    '我可以带去教室试一节课。孩子们可不会客气。',
    '愿意耐心听完一个问题，比抢着回答更难得。',
    '先看看没有网络时还能做什么。教室里的信号总是断。',
    '想把操场上的云拍给你们看，有几朵像小鲸鱼。',
  ],
  mo: [
    '我来写一页上手说明，先记住最容易卡住的地方。',
    '留一件小任务，让刚加入的人第一天就能做成。',
    '我把运行步骤写好，麻烦另一台电脑从头试一次。',
    '我找到了以前聚会的录音。想在咖啡馆一起听。',
  ],
  yao: [
    '先找一个真的会用它的人。我带上录音笔，征得同意再记。',
    '可以请过去的同事聊聊，听听大家实际怎么配合。',
    '访谈里相反的意见也留着。那可能才是最有意思的地方。',
    '拍一张不加滤镜的吧。我想看看你们平常的周末。',
  ],
};
const uniq = (values: string[]) => Array.from(new Set(values)).filter((id) => !!lines[id]);

export function MeetingRoom({ c, gs, thread, open, send }: DeviceProps) {
  const initial =
    c.groups.find((g) => g.id === thread) ?? c.groups.find((g) => g.id === 'studio') ?? c.groups[0];
  const [groupId, setGroup] = useState(initial?.id ?? '');
  const group = c.groups.find((g) => g.id === groupId);
  const [members, setMembers] = useState(() => uniq([...(initial?.members ?? []), ...c.team]).slice(0, 5));
  const [topic, setTopic] = useState(0);
  const [turn, setTurn] = useState(-1);
  const [heard, setHeard] = useState<string[]>([]);
  const [decision, setDecision] = useState(0);
  const [quiet, setQuiet] = useState(false);
  const [video, setVideo] = useState(true);
  const [sub, setSub] = useState(0);
  const [annotation, setAnnotation] = useState('');
  const active = turn >= 0 && turn < members.length;
  const id = members[turn];
  const topicInfo = agenda[topic];
  const caption = active ? lines[id][topic] : '';
  const sound = !c.prefs.silent && !gs.sfxMuted && !quiet;
  const name = (person: string) => contactName(c, person);
  const participants = uniq([...(group?.members ?? []), ...c.team, ...CONTACTS.map((x) => x.id)]);
  const startTurn = (n: number) => {
    setTurn(n);
    setSub(0);
    if (members[n]) setHeard((prev) => uniq([...prev, members[n]]));
  };
  useEffect(() => {
    if (!active || sub >= caption.length) return;
    const timer = window.setTimeout(() => {
      if (sub % 5 === 0 && sound) pixelSfx.voiceBlip(contactById(id).voice);
      setSub((s) => s + 1);
    }, 56);
    return () => window.clearTimeout(timer);
  }, [active, sub, caption.length, id, sound]);
  if (!group)
    return (
      <div className="sw-meet">
        <button onClick={() => open('chat')}>先去星语创建群聊</button>
      </div>
    );
  const minutes = [
    `【${topicInfo.title} · 会议纪要】${formatTime(c.now)}`,
    '参会人　我、' + members.map(name).join('、'),
    ...heard.map((person) => name(person) + '　' + lines[person][topic]),
    '本次约定　' + topicInfo.outcomes[decision],
    annotation.trim() ? '补充　' + annotation.trim() : '',
  ]
    .filter(Boolean)
    .join('\n');
  return (
    <div className="sw-meet">
      <main>
        <header>
          <Video size={18} />
          <strong>星屿会议</strong>
          <span>{active ? `发言 ${turn + 1}/${members.length}` : formatTime(c.now)}</span>
        </header>
        {turn === -1 ? (
          <>
            <label>
              纪要发送至
              <select
                value={group.id}
                onChange={(e) => {
                  const target = c.groups.find((x) => x.id === e.target.value);
                  if (target) {
                    setGroup(target.id);
                    setMembers(uniq(target.members).slice(0, 5));
                  }
                }}
              >
                {c.groups.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
            </label>
            <h3>这次聊什么？</h3>
            <div className="sm-grid">
              {agenda.map((x, i) => (
                <button key={x.title} aria-pressed={i === topic} onClick={() => setTopic(i)}>
                  {x.title}
                </button>
              ))}
            </div>
            <h3>邀请参加　{members.length} 人</h3>
            <div className="sm-grid people">
              {participants.map((person) => {
                const selected = members.includes(person);
                return (
                  <button
                    key={person}
                    aria-pressed={selected}
                    onClick={() =>
                      setMembers((list) => (selected ? list.filter((x) => x !== person) : [...list, person]))
                    }
                  >
                    <Avatar size={26} id={person} />
                    <span>{name(person)}</span>
                    {selected && <Check size={15} />}
                  </button>
                );
              })}
            </div>
            <button className="sm-primary" disabled={!members.length} onClick={() => startTurn(0)}>
              <Video size={16} />
              开始会议
            </button>
          </>
        ) : active ? (
          <>
            <div className="sm-prompt">{topicInfo.prompt}</div>
            <div className="sm-voices">
              {members.map((person, i) => {
                const place = contactById(person).place;
                const background = withBase(photoOf('', '', place, c.now).src);
                return (
                  <button
                    key={person}
                    className="sm-face"
                    aria-pressed={i === turn}
                    style={
                      video
                        ? {
                            backgroundImage: `linear-gradient(0deg,#1a193da6,transparent),url(${background})`,
                          }
                        : {}
                    }
                    onClick={() => startTurn(i)}
                    title={`请${name(person)}发言`}
                  >
                    <small>{getSceneDisplayTitle(place)}</small>
                    <Avatar id={person} size={52} />
                    <span>
                      {turn === i ? <Mic size={13} /> : <MicOff size={13} />}
                      {name(person)}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="sm-sub" onClick={() => setSub(caption.length)}>
              <strong>{name(id)}</strong>
              <p aria-label={caption}>{caption.slice(0, sub)}</p>
            </div>
            <nav>
              <button
                title={quiet ? '开启声音' : '静音'}
                aria-label={quiet ? '开启声音' : '静音'}
                onClick={() => setQuiet((v) => !v)}
              >
                {quiet ? <VolumeX size={17} /> : <Volume2 size={17} />}
              </button>
              <button
                title={video ? '切换语音会议' : '开启视频'}
                aria-label={video ? '切换语音会议' : '开启视频'}
                onClick={() => setVideo((v) => !v)}
              >
                {video ? <Video size={17} /> : <VideoOff size={17} />}
              </button>
              <button
                className="sm-end"
                title="结束并整理纪要"
                aria-label="结束并整理纪要"
                onClick={() => setTurn(members.length)}
              >
                <PhoneOff size={17} />
              </button>
              <button onClick={() => startTurn(turn + 1)}>
                {turn + 1 === members.length ? '整理纪要' : '下一位'}
                <ChevronRight size={15} />
              </button>
            </nav>
          </>
        ) : (
          <>
            <h3>
              <FileText size={17} />
              整理会议纪要
            </h3>
            {heard.map((person) => (
              <p className="sm-log" key={person}>
                <b>{name(person)}</b>　{lines[person][topic]}
              </p>
            ))}
            <h3>本次约定</h3>
            {topicInfo.outcomes.map((line, i) => (
              <button
                key={line}
                aria-pressed={decision === i}
                className="sm-decision"
                onClick={() => setDecision(i)}
              >
                {decision === i && <Check size={15} />}
                {line}
              </button>
            ))}
            <textarea
              value={annotation}
              onChange={(e) => setAnnotation(e.target.value)}
              placeholder="补充一句（可选）"
              maxLength={100}
            />
            <button
              className="sm-primary"
              onClick={() => {
                send({ type: 'minutes', thread: group.id, text: minutes });
                open('chat', group.id);
              }}
            >
              <Send size={15} />
              发送到「{group.name}」
            </button>
            <nav>
              <button onClick={() => startTurn(0)}>继续讨论</button>
              <button onClick={() => open('chat', group.id)}>不发送，返回群聊</button>
            </nav>
          </>
        )}
      </main>
    </div>
  );
}
