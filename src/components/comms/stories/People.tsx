import { useEffect, useRef, useState } from 'react';
import {
  BellRing,
  Cake,
  CalendarDays,
  Check,
  ChevronRight,
  History,
  MapPin,
  MessageCircle,
  Phone,
  PhoneIncoming,
  PhoneMissed,
  PhoneOff,
  PhoneOutgoing,
  Play,
  Radio,
  StopCircle,
  UserRound,
  Video,
} from 'lucide-react';
import { CONTACTS, contactById, formatTime, TOPICS } from '@/engine/game/communications';
import { getSceneDisplayTitle } from '@/engine/game/npcSchedule';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import type { Call, Contact, DeviceProps } from '../types';
import { Avatar } from './Avatar';
import { Bar, display, Mute, SearchBox, Split } from './Pieces';

function dial(p: DeviceProps, person: string, video: boolean) {
  if (!p.c.activeCall) p.send({ type: 'call', person, video });
  p.open('calls', person);
}

export function Contacts(p: DeviceProps) {
  const [query, filter] = useState('');
  const selected = CONTACTS.find((v) => v.id === p.thread);
  const people = CONTACTS.filter((v) =>
    [v.role, v.name, display(p.c, v.id)].some((t) => t.includes(query.trim()))
  );
  return (
    <Split
      aside="点开名片，看看你们的共同回忆"
      list={
        <>
          <SearchBox label="搜索姓名、备注或职业" query={query} set={filter} />
          {people.map((v) => (
            <button
              className="cv-entry"
              key={v.id}
              aria-current={p.thread === v.id}
              onClick={() => p.open('contacts', v.id)}
            >
              <Avatar id={v.id} />
              <span className="cv-grow">
                <strong className="cv-cut">{display(p.c, v.id)}</strong>
                <small className="cv-cut">{v.role}</small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
          {!people.length && <p className="cv-empty">没有找到这位朋友</p>}
        </>
      }
    >
      {selected && <Profile person={selected} p={p} key={selected.id} />}
    </Split>
  );
}

function Profile({ person, p }: { person: Contact; p: DeviceProps }) {
  const { id } = person;
  const { c, send, open } = p;
  const [alias, set] = useState(c.aliases[id] ?? '');
  const otherGroups = c.groups.filter((g) => !g.members.includes(id));
  const shared = c.groups.filter((g) => g.members.includes(id));
  return (
    <>
      <Bar back={() => open('contacts')}>
        <strong>联系人详情</strong>
      </Bar>
      <div className="cv-scroll">
        <div className="cv-profile">
          <Avatar id={id} size={76} />
          <h2>{display(c, id)}</h2>
          <small>
            {c.aliases[id] && person.name + ' · '}
            {person.role}
          </small>
          <p>{person.bio}</p>
          <div className="cv-wrap">
            <button className="cv-primary" onClick={() => open('chat', id)}>
              <MessageCircle />
              消息
            </button>
            <button className="cv-chip" onClick={() => dial(p, id, false)}>
              <Phone />
              语音
            </button>
            <button className="cv-chip" onClick={() => dial(p, id, true)}>
              <Video />
              视频
            </button>
          </div>
        </div>
        <div className="cv-pad cv-stack">
          <div className="cv-wrap">
            <small>
              <Cake size={15} />
              {person.birthday}
            </small>
            <button className="cv-quiet" onClick={() => p.launch(`scene:${person.place}`)}>
              <MapPin />
              {getSceneDisplayTitle(person.place)}
            </button>
          </div>
          <div className="cv-row">
            <UserRound size={16} />
            <input
              className="cv-grow"
              aria-label="联系人备注"
              placeholder="添加备注名"
              maxLength={14}
              value={alias}
              onChange={(e) => set(e.target.value)}
            />
            <button
              className="cv-quiet"
              disabled={alias.trim() === (c.aliases[id] ?? '')}
              onClick={() => send({ type: 'alias', person: id, name: alias.trim() })}
            >
              保存
            </button>
          </div>
          <Mute p={p} id={id} />
          <label className="cv-row">
            <BellRing size={16} />
            <span className="cv-grow">专属铃声</span>
            <select
              value={c.prefs.ringtones[id] || ''}
              onChange={(e) => {
                const ringtones = { ...c.prefs.ringtones };
                if (e.target.value) ringtones[id] = e.target.value;
                else delete ringtones[id];
                send({ type: 'prefs', patch: { ringtones } });
              }}
            >
              <option value="">跟随系统</option>
              {['星光', '潮汐', '纸飞机'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {!!(shared.length + otherGroups.length) && (
            <div className="cv-wrap">
              {shared.map((g) => (
                <button className="cv-chip" key={g.id} onClick={() => open('chat', g.id)}>
                  {g.name}
                  <ChevronRight />
                </button>
              ))}
              {otherGroups.map((g) => (
                <button
                  className="cv-quiet"
                  key={g.id}
                  onClick={() => send({ type: 'members', id: g.id, members: [...g.members, id] })}
                >
                  邀请加入「{g.name}」
                </button>
              ))}
            </div>
          )}
          <strong className="cv-row">
            <History size={16} />
            共同回忆
          </strong>
          {c.memories[id]?.length ? (
            c.memories[id].map((t, i) => (
              <p className="cv-note" key={i}>
                {t}
              </p>
            ))
          ) : (
            <small>你们的故事才刚开始。</small>
          )}
          {c.appointments
            .filter((a) => a.person === id)
            .map((a) => (
              <button className="cv-quiet" key={a.id} onClick={() => open('calendar', a.id)}>
                <CalendarDays />
                {formatTime(a.at)} · {a.title}
              </button>
            ))}
        </div>
      </div>
    </>
  );
}

function VoiceLine({ call, p, auto }: { call: Call; p: DeviceProps; auto?: boolean }) {
  const [playing, play] = useState(Boolean(auto));
  const [length, show] = useState(auto ? 0 : call.text.length);
  const pitch = contactById(call.person).voice;
  useEffect(() => {
    if (!playing) return;
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      show(i);
      if (i % 3 === 1 && !p.c.prefs.silent && !p.gs.sfxMuted) pixelSfx.voiceBlip(pitch);
      if (i >= call.text.length) {
        window.clearInterval(id);
        play(false);
      }
    }, 72);
    return () => window.clearInterval(id);
  }, [playing, call.text, pitch, p.c.prefs.silent, p.gs.sfxMuted]);
  if (!call.text) return null;
  return (
    <div className="cv-voice">
      <button
        className="cv-row"
        onClick={() => {
          play(!playing);
          show(playing ? call.text.length : 0);
        }}
      >
        {playing ? <StopCircle size={17} /> : <Play size={16} />}
        <span className="cv-wave" aria-hidden="true">
          {Array.from({ length: 24 }, (_, i) => (
            <i
              key={i}
              style={{ height: 4 + ((i * 13) % 17), opacity: i / 24 < length / call.text.length ? 1 : 0.3 }}
            />
          ))}
        </span>
        {playing ? '停止' : auto ? '重听' : '听留言'}
      </button>
      <p>{call.text.slice(0, length)}</p>
    </div>
  );
}

function LiveCall({ p, call }: { p: DeviceProps; call: Call }) {
  const [seconds, tick] = useState(0);
  const incoming = call.status === 'ringing';
  const [start, mark] = useState<number>();
  const bottom = useRef<HTMLDivElement>(null);
  const thread = p.c.messages.filter((m) => m.thread === call.person && m.at >= call.at);
  const exchange = start === undefined ? [] : thread.slice(start);
  const line = exchange.filter((m) => m.from === call.person).at(-1);
  const question = exchange.filter((m) => m.from === 'me').at(-1);
  const lineId = line?.id;
  const questionId = question?.id;
  useEffect(() => {
    if (questionId) bottom.current?.scrollIntoView({ block: 'nearest' });
  }, [questionId, lineId]);
  useEffect(() => {
    if (incoming) return;
    const timer = window.setInterval(() => tick((t) => t + 1), 1000);
    return () => window.clearInterval(timer);
  }, [incoming]);
  const hangup = () => p.send({ type: incoming ? 'decline' : 'hangup' });
  return (
    <div className={'cv-scroll cv-live' + (call.video ? ' cv-video' : '')}>
      <div className="cv-live-header">
        {call.video ? <Video size={16} /> : <Radio size={16} />}
        {incoming
          ? call.video
            ? '邀请你视频通话'
            : '语音来电'
          : '通话中 · ' +
            [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')}
      </div>
      <div className="cv-stage">
        <div className="cv-head">
          <Avatar id={call.person} size={call.video ? 124 : 86} />
        </div>
        {call.video && !incoming && (
          <div className="cv-self">
            <Avatar id="me" size={48} />
          </div>
        )}
        <h2>{display(p.c, call.person)}</h2>
      </div>
      {!incoming && (
        <>
          {question && <p className="cv-asked">我　{question.text}</p>}
          {question && !line ? (
            <p>对方稍后会在星语里回复。</p>
          ) : (
            <VoiceLine
              key={line?.id ?? call.id}
              call={line ? { ...call, text: line.text } : call}
              p={p}
              auto
            />
          )}
          {call.scamDefense === 'pending' ? (
            <div className="cv-wrap cv-call-topics" role="group" aria-label="反诈实战应对选项">
              <button
                style={{ background: '#047857', color: '#ecfdf5' }}
                onClick={() => p.send({ type: 'scamAction', choice: 'passphrase' })}
              >
                🔑 挂断并核对家庭暗语（满分防御）
              </button>
              <button
                style={{ background: '#0369a1', color: '#e0f2fe' }}
                onClick={() => p.send({ type: 'scamAction', choice: 'video_check' })}
              >
                📹 要求切视频侧头挥手验真
              </button>
              <button
                style={{ background: '#9f1239', color: '#ffe4e6' }}
                onClick={() => p.send({ type: 'scamAction', choice: 'transfer' })}
              >
                💸 情急之下先转 ¥3,000
              </button>
            </div>
          ) : (
            <div className="cv-wrap cv-call-topics">
              {(['chat', 'memory', 'work'] as const).map((topic) => (
                <button
                  key={topic}
                  onClick={() => {
                    mark(thread.length);
                    p.send({ type: 'send', thread: call.person, topic, tone: 'warm' });
                  }}
                >
                  {TOPICS[topic]}
                </button>
              ))}
              <button onClick={() => p.open('chat', call.person)}>
                <MessageCircle size={14} /> 发消息或约见
              </button>
            </div>
          )}
        </>
      )}
      <div className="cv-endpoints" ref={bottom}>
        <button onClick={hangup}>
          <span>
            <PhoneOff />
          </span>
          {incoming ? '拒接' : '挂断'}
        </button>
        {incoming && (
          <button onClick={() => p.send({ type: 'answer' })}>
            <span>
              <Phone />
            </span>
            接听
          </button>
        )}
      </div>
    </div>
  );
}

export function Calls(p: DeviceProps) {
  const [filter, choose] = useState<'all' | 'missed' | 'new'>('all');
  const [playing, play] = useState('');
  const { c, open } = p;
  if (c.activeCall) return <LiveCall key={c.activeCall.id} call={c.activeCall} p={p} />;
  const log = [...c.calls]
    .sort((a, b) => b.at - a.at)
    .filter((v) => filter !== 'missed' || ['declined', 'missed'].includes(v.status));
  const status = {
    missed: '未接',
    declined: '已拒接',
    outgoing: '拨出',
    answered: '已接听',
    ringing: '来电',
  };
  return (
    <div className="cv-scroll">
      <div className="cv-tabs">
        <button aria-pressed={filter === 'all'} onClick={() => choose('all')}>
          全部通话
        </button>
        <button aria-pressed={filter === 'missed'} onClick={() => choose('missed')}>
          未接与留言
        </button>
        <button aria-pressed={filter === 'new'} onClick={() => choose('new')}>
          拨打
        </button>
      </div>
      {filter === 'new' ? (
        CONTACTS.map((v) => (
          <div className="cv-entry" key={v.id}>
            <Avatar id={v.id} />
            <strong className="cv-grow">{display(c, v.id)}</strong>
            <button className="cv-icon" aria-label={'语音呼叫' + v.name} onClick={() => dial(p, v.id, false)}>
              <Phone />
            </button>
            <button className="cv-icon" aria-label={'视频呼叫' + v.name} onClick={() => dial(p, v.id, true)}>
              <Video />
            </button>
          </div>
        ))
      ) : log.length ? (
        log.map((v) => {
          const missed = v.status === 'missed' || v.status === 'declined';
          const Icon = missed ? PhoneMissed : v.status === 'outgoing' ? PhoneOutgoing : PhoneIncoming;
          return (
            <div key={v.id}>
              <div className="cv-entry">
                <Avatar id={v.person} />
                <button
                  className="cv-grow"
                  onClick={() => play(v.id === playing ? '' : v.id)}
                  aria-expanded={v.id === playing}
                >
                  <strong className={missed ? 'cv-coral' : ''}>{display(c, v.person)}</strong>
                  <small>
                    <Icon size={13} />
                    {status[v.status]}
                    {v.video ? '视频' : '语音'} · {formatTime(v.at)}
                  </small>
                  {missed && v.text && <span className="cv-cut cv-accent">听留言 · {v.text}</span>}
                </button>
                <button className="cv-icon" aria-label="发消息" onClick={() => open('chat', v.person)}>
                  <MessageCircle />
                </button>
                <button className="cv-icon" aria-label="回拨" onClick={() => dial(p, v.person, v.video)}>
                  {v.video ? <Video /> : <Phone />}
                </button>
              </div>
              {playing === v.id && (
                <div className="cv-pad cv-stack">
                  {missed && v.text ? <VoiceLine p={p} call={v} /> : <p>{v.text || '通话已结束'}</p>}
                  <button className="cv-quiet" onClick={() => open('contacts', v.person)}>
                    <Check />
                    查看联系人
                  </button>
                </div>
              )}
            </div>
          );
        })
      ) : (
        <div className="cv-empty">
          <Phone size={28} />
          {filter === 'missed' ? '没有未接来电' : '最近还没有通话'}
          <button className="cv-primary" onClick={() => choose('new')}>
            找人聊聊
          </button>
        </div>
      )}
    </div>
  );
}
