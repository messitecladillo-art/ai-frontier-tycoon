import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  BellOff,
  CalendarDays,
  Check,
  ChevronRight,
  CirclePlus,
  Clock3,
  ListChecks,
  MessageCircle,
  Paperclip,
  Phone,
  Send,
  UserRoundPlus,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  CONTACTS,
  TOPICS,
  TONES,
  contactById,
  formatTime,
  previewMessage,
} from '@/engine/game/communications';
import type { WorldSceneId } from '@/engine/game/types';
import type { Attachment, DeviceProps, Group, Message, Tone, Topic } from '../types';
import { Avatar } from './Avatar';
import {
  AttachPicker,
  Bar,
  display,
  Enclosure,
  Mute,
  nextTime,
  PlacePicker,
  places,
  SearchBox,
  Split,
  thisWeek,
  TimePick,
} from './Pieces';

export function Chat(p: DeviceProps) {
  const { c, thread, open } = p;
  const [query, filter] = useState('');
  const [creating, create] = useState(false);
  const groups = c.groups.map((g) => g.id);
  const threads = [...new Set([...c.messages.map((m) => m.thread), ...groups])]
    .map((id) => {
      const history = c.messages.filter((m) => m.thread === id).sort((a, b) => a.at - b.at);
      return {
        id,
        last: history.at(-1),
        name: display(c, id),
        count: history.filter((m) => !m.read && m.from !== 'me').length,
        history,
      };
    })
    .filter((t) => !query || t.name.includes(query) || t.history.some((m) => m.text.includes(query)))
    .sort((a, b) => (b.last?.at ?? -1) - (a.last?.at ?? -1));
  const group = c.groups.find((g) => g.id === thread);
  const back = () => {
    create(false);
    open('chat');
  };
  return (
    <Split
      aside="选一段对话，聊聊近况"
      list={
        <>
          <SearchBox label="搜索好友、群聊或消息" query={query} set={filter}>
            <button className="cv-icon" aria-label="通讯录" title="通讯录" onClick={() => open('contacts')}>
              <UserRoundPlus />
            </button>
            <button
              className="cv-icon cv-dark"
              title="发起群聊"
              aria-label="发起群聊"
              onClick={() => create(true)}
            >
              <Users />
            </button>
          </SearchBox>
          {threads.map(({ id, last, name, count }) => (
            <button
              className="cv-entry"
              aria-current={thread === id && !creating}
              key={id}
              onClick={() => {
                create(false);
                open('chat', id);
              }}
            >
              <Avatar id={id} />
              <span className="cv-grow">
                <span className="cv-row">
                  <strong className="cv-cut">{name}</strong>
                  {c.prefs.muted.includes(id) && <BellOff size={13} />}
                  <small className="cv-time">{last && formatTime(last.at)}</small>
                </span>
                <span className="cv-row">
                  <span className="cv-cut cv-muted">
                    {last
                      ? (last.from === 'me'
                          ? '我 · '
                          : groups.includes(id)
                            ? display(c, last.from) + ' · '
                            : '') + last.text
                      : '群聊已建好，打个招呼吧'}
                  </span>
                  {!!count && <span className="cv-unread">{count}</span>}
                </span>
              </span>
            </button>
          ))}
          {!threads.length && (
            <p className="cv-empty">
              还没有匹配的对话
              <button className="cv-quiet" onClick={() => open('contacts')}>
                从通讯录发消息
              </button>
            </p>
          )}
        </>
      }
    >
      {creating ? (
        <GroupEdit p={p} back={back} />
      ) : thread ? (
        <ChatRoom key={thread} p={p} id={thread} group={group} back={back} />
      ) : null}
    </Split>
  );
}

function GroupEdit({ p, group, back }: { p: DeviceProps; group?: Group; back: () => void }) {
  const [name, setName] = useState(group?.name ?? '');
  const [members, change] = useState(group?.members ?? []);
  return (
    <>
      <Bar back={back}>
        <strong>{group ? '群聊成员' : '发起群聊'}</strong>
      </Bar>
      <div className="cv-scroll cv-pad cv-stack">
        {group ? (
          <Mute p={p} id={group.id} />
        ) : (
          <input
            aria-label="群聊名称"
            placeholder="给小群起个名字"
            maxLength={18}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        )}
        <small>选择至少两位好友 · 已选 {members.length} 人</small>
        {CONTACTS.map((person) => (
          <label className="cv-choice" key={person.id}>
            <Avatar id={person.id} size={32} />
            <span className="cv-grow">{display(p.c, person.id)}</span>
            <input
              type="checkbox"
              checked={members.includes(person.id)}
              onChange={() =>
                change(
                  members.includes(person.id)
                    ? members.filter((m) => m !== person.id)
                    : [...members, person.id]
                )
              }
            />
          </label>
        ))}
        <button
          className="cv-primary"
          disabled={!name.trim() || members.length < 2}
          onClick={() => {
            p.send(
              group
                ? { type: 'members', id: group.id, members }
                : { type: 'group', name: name.trim(), members }
            );
            back();
          }}
        >
          <Check />
          {group ? '保存成员' : '创建群聊'}
        </button>
      </div>
    </>
  );
}

function PollEdit({ p, id, done }: { p: DeviceProps; id: string; done: () => void }) {
  const [text, setText] = useState('');
  const [options, setOptions] = useState(['', '']);
  const entries = options.map((o) => o.trim()).filter(Boolean);
  return (
    <div className="cv-stack">
      <input
        aria-label="投票主题"
        placeholder="大家一起决定什么？"
        value={text}
        maxLength={48}
        onChange={(e) => setText(e.target.value)}
      />
      {options.map((o, i) => (
        <div className="cv-row" key={i}>
          <input
            className="cv-grow"
            value={o}
            maxLength={28}
            placeholder={'选项 ' + (i + 1)}
            aria-label={'选项 ' + (i + 1)}
            onChange={(e) => setOptions(options.map((v, j) => (j === i ? e.target.value : v)))}
          />
          {options.length > 2 && (
            <button
              className="cv-icon"
              aria-label="删除选项"
              onClick={() => setOptions(options.filter((_, j) => j !== i))}
            >
              <X />
            </button>
          )}
        </div>
      ))}
      <div className="cv-wrap">
        {options.length < 4 && (
          <button className="cv-quiet" onClick={() => setOptions([...options, ''])}>
            <CirclePlus />
            增加选项
          </button>
        )}
        <button
          className="cv-primary"
          disabled={!text.trim() || entries.length < 2 || new Set(entries).size !== entries.length}
          onClick={() => {
            p.send({ type: 'poll', thread: id, text: text.trim(), options: entries });
            done();
          }}
        >
          <ListChecks />
          发起投票
        </button>
      </div>
    </div>
  );
}

function Bubble({ p, message: m, group }: { p: DeviceProps; message: Message; group?: Group }) {
  const mine = m.from === 'me';
  const total = m.poll?.votes.reduce((a, b) => a + b, 0) ?? 0;
  return (
    <div className={'cv-message' + (mine ? ' cv-own' : '')}>
      {!mine && <Avatar id={m.from} size={27} />}
      <div className="cv-bubble">
        {group && !mine && <strong className="cv-sender">{display(p.c, m.from)}</strong>}
        {m.text}
        {m.attachment && <Enclosure p={p} item={m.attachment} />}
        {m.poll && (
          <div className="cv-poll">
            {m.poll.options.map((o, i) => {
              const count = m.poll?.votes[i] ?? 0;
              return (
                <button
                  key={i}
                  disabled={m.poll?.choice != null}
                  aria-pressed={m.poll?.choice === i}
                  onClick={() => p.send({ type: 'vote', id: m.id, choice: i })}
                >
                  <span style={{ width: (total ? Math.round((100 * count) / total) : 0) + '%' }} />
                  <b>
                    {m.poll?.choice === i && '✓ '}
                    {o}
                  </b>
                  <b>{count} 票</b>
                </button>
              );
            })}
          </div>
        )}
        <small>{formatTime(m.at)}</small>
      </div>
    </div>
  );
}

interface Draft {
  topic: Topic;
  tone: Tone;
  place: WorldSceneId;
  at: number;
  attachment?: Attachment;
}

function restoreDraft(raw: string | undefined): Draft | undefined {
  if (!raw) return;
  try {
    const data: Draft = JSON.parse(raw);
    if (
      !data ||
      !Object.hasOwn(TOPICS, data.topic) ||
      !Object.hasOwn(TONES, data.tone) ||
      !places.includes(data.place) ||
      !Number.isSafeInteger(data.at)
    )
      return;
    const item = data.attachment;
    if (
      item &&
      (!['photo', 'location', 'song', 'file'].includes(item.kind) ||
        typeof item.id !== 'string' ||
        typeof item.title !== 'string')
    )
      return;
    return data;
  } catch {
    return;
  }
}

function ChatRoom({ p, id, group, back }: { p: DeviceProps; id: string; group?: Group; back: () => void }) {
  const { c, send, open } = p;
  const draftKey = 'chat-' + id;
  const [saved] = useState(() => restoreDraft(c.drafts[draftKey]));
  const [edit, setEdit] = useState(false);
  const [compose, setCompose] = useState<'message' | 'poll' | undefined>(saved ? 'message' : undefined);
  const [topic, choose] = useState<Topic>(saved?.topic ?? 'chat');
  const [tone, setTone] = useState<Tone>(saved?.tone ?? 'warm');
  const [attachment, setAttachment] = useState<Attachment | undefined>(saved?.attachment);
  const [place, setPlace] = useState<WorldSceneId>(saved?.place ?? 'starlight_cafe');
  const [at, setAt] = useState(saved && saved.at > c.now ? saved.at : nextTime(c.now));
  const draft = compose === 'message' ? JSON.stringify({ topic, tone, attachment, place, at }) : '';
  const persisted = c.drafts[draftKey] ?? '';
  useEffect(() => {
    if (draft !== persisted) send({ type: 'draft', id: draftKey, text: draft });
  }, [draft, persisted, draftKey, send]);
  const scroller = useRef<HTMLDivElement>(null);
  const history = c.messages.filter((m) => m.thread === id).sort((a, b) => a.at - b.at);
  const unread = history.some((m) => !m.read && m.from !== 'me');
  const reply = c.pending.filter((m) => m.thread === id).sort((a, b) => a.at - b.at)[0];
  const appointment = c.appointments.find(
    (a) => a.person === id && (a.status === 'pending' || a.status === 'accepted')
  );
  const known = CONTACTS.some((v) => v.id === id);
  useEffect(() => {
    if (unread && !edit) send({ type: 'read', thread: id });
  }, [send, id, unread, edit]);
  const lastMessageId = history.at(-1)?.id;
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight;
  }, [lastMessageId, edit, compose]);
  const phone = (video: boolean) => {
    if (!c.activeCall) send({ type: 'call', person: id, video });
    open('calls', id);
  };
  if (edit && group) return <GroupEdit p={p} group={group} back={() => setEdit(false)} />;
  return (
    <>
      <Bar
        back={back}
        tools={
          group ? (
            <>
              <button
                className="cv-icon"
                aria-label="发起群视频会议"
                title="发起群视频会议"
                onClick={() => open('meeting', group.id)}
              >
                <Video />
              </button>
              <button className="cv-icon" aria-label="管理群聊" onClick={() => setEdit(true)}>
                <Users />
              </button>
            </>
          ) : known ? (
            <>
              <button aria-label="语音通话" className="cv-icon" onClick={() => phone(false)}>
                <Phone />
              </button>
              <button aria-label="视频通话" className="cv-icon" onClick={() => phone(true)}>
                <Video />
              </button>
            </>
          ) : null
        }
      >
        <button
          className="cv-contact-label"
          onClick={() => (group ? setEdit(true) : known && open('contacts', id))}
          disabled={!group && !known}
        >
          <strong className="cv-cut">
            {display(c, id)}
            {group && ' (' + (group.members.length + 1) + ')'}
          </strong>
          <ChevronRight size={14} />
        </button>
        <small className="cv-cut">
          {group
            ? group.members.map((m) => display(c, m)).join('、')
            : known
              ? contactById(id).role
              : '服务通知'}
        </small>
      </Bar>
      <div ref={scroller} className="cv-scroll cv-paper" role="log" aria-label="聊天记录">
        {!history.length && (
          <div className="cv-empty">
            <Avatar id={id} size={48} />
            {group ? '群里的第一句话，交给你了。' : '给' + display(c, id) + '发个问候吧。'}
          </div>
        )}
        {history.map((m) => (
          <Bubble p={p} key={m.id} message={m} group={group} />
        ))}
        {reply && (
          <div className="cv-center">
            <button
              className="cv-chip"
              disabled={thisWeek(reply.at) !== thisWeek(c.now)}
              onClick={() => send({ type: 'wait', at: reply.at })}
            >
              <Clock3 />
              等到 {formatTime(reply.at)} 再看
            </button>
          </div>
        )}
        {appointment && (
          <div className="cv-center">
            <button className="cv-chip" onClick={() => open('calendar', appointment.id)}>
              <CalendarDays />
              {appointment.title}
              <ArrowUpRight />
            </button>
          </div>
        )}
      </div>
      {(known || group) && (
        <div className={'cv-compose' + (compose ? ' cv-writing' : '')}>
          {!compose ? (
            <div className="cv-row">
              <button className="cv-prompt cv-grow" onClick={() => setCompose('message')}>
                <MessageCircle />
                选个话题聊聊…
              </button>
              <button
                className="cv-icon"
                aria-label="添加附件"
                onClick={() => {
                  choose('share');
                  setCompose('message');
                }}
              >
                <Paperclip />
              </button>
              {group && (
                <button className="cv-icon" aria-label="发起投票" onClick={() => setCompose('poll')}>
                  <ListChecks />
                </button>
              )}
            </div>
          ) : (
            <div className="cv-stack">
              <div className="cv-row">
                <strong className="cv-grow">{compose === 'poll' ? '群投票' : '想聊点什么？'}</strong>
                <button className="cv-icon" aria-label="收起编辑" onClick={() => setCompose(undefined)}>
                  <X />
                </button>
              </div>
              {compose === 'poll' ? (
                <PollEdit p={p} id={id} done={() => setCompose(undefined)} />
              ) : (
                <>
                  <div className="cv-wrap">
                    {(Object.keys(TOPICS) as Topic[])
                      .filter((t) => !(group && t === 'invite'))
                      .map((t) => (
                        <button
                          key={t}
                          className="cv-chip"
                          aria-pressed={topic === t}
                          onClick={() => choose(t)}
                        >
                          {TOPICS[t]}
                        </button>
                      ))}
                  </div>
                  <div className="cv-row">
                    <small>语气</small>
                    {(Object.keys(TONES) as Tone[]).map((t) => (
                      <button
                        key={t}
                        className="cv-quiet"
                        aria-pressed={tone === t}
                        onClick={() => setTone(t)}
                      >
                        {TONES[t]}
                      </button>
                    ))}
                  </div>
                  {topic === 'invite' && (
                    <div className="cv-wrap">
                      <PlacePicker place={place} set={setPlace} />
                      <TimePick now={c.now} value={at} set={setAt} />
                    </div>
                  )}
                  <AttachPicker p={p} value={attachment} set={setAttachment} />
                  <div className="cv-draft">{previewMessage(topic, tone, attachment)}</div>
                  <button
                    className="cv-primary"
                    onClick={() => {
                      send({
                        type: 'send',
                        thread: id,
                        topic,
                        tone,
                        attachment,
                        ...(topic === 'invite' ? { place, at: at > c.now ? at : nextTime(c.now) } : {}),
                      });
                      setCompose(undefined);
                      setAttachment(undefined);
                    }}
                  >
                    <Send />
                    发送给{display(c, id)}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </>
  );
}
