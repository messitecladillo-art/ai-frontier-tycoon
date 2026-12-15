import { useEffect, useState } from 'react';
import {
  CalendarCheck,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  MailOpen,
  Mailbox,
  MapPin,
  MessageCircle,
  Paperclip,
  Reply,
  Send,
  X,
} from 'lucide-react';
import { CONTACTS, JOBS, formatTime } from '@/engine/game/communications';
import { getSceneDisplayTitle } from '@/engine/game/npcSchedule';
import type { Appointment, DeviceProps, Mail } from '../types';
import { Avatar } from './Avatar';
import { Bar, display, Enclosure, nextTime, SearchBox, Split, thisWeek, TimePick } from './Pieces';

export function Inbox(p: DeviceProps) {
  const { c, open, thread } = p;
  const [query, filter] = useState('');
  const [unread, set] = useState(false);
  const [writing, compose] = useState(false);
  const mail = c.mail.find((m) => m.id === thread);
  const letters = [...c.mail]
    .sort((a, b) => b.at - a.at)
    .filter((m) => !unread || !m.read)
    .filter((m) => [display(c, m.from), m.subject, m.body].some((t) => t.includes(query.trim())));
  return (
    <Split
      aside="选一封邮件，读完后再决定是否接下委托"
      list={
        <>
          <SearchBox query={query} set={filter} label="搜索邮件或寄件人">
            <button
              className="cv-icon"
              title="打开家门口的信箱"
              aria-label="实体信箱"
              onClick={() => p.launch('mailbox')}
            >
              <Mailbox />
            </button>
          </SearchBox>
          <div className="cv-tabs">
            <button aria-pressed={!unread} onClick={() => set(false)}>
              收件箱 {c.mail.length}
            </button>
            <button aria-pressed={unread} onClick={() => set(true)}>
              未读 {c.mail.filter((m) => !m.read).length}
            </button>
          </div>
          <button className="cv-entry cv-accent" aria-current={writing} onClick={() => compose(true)}>
            <Clock3 size={17} />
            <span className="cv-grow">写给未来的自己</span>
            {!!c.scheduledLetters.length && <small>待寄 {c.scheduledLetters.length}</small>}
            <ChevronRight size={15} />
          </button>
          {letters.map((m) => (
            <button
              key={m.id}
              className="cv-entry"
              aria-current={!writing && m.id === thread}
              onClick={() => {
                compose(false);
                open('mail', m.id);
              }}
            >
              <span className="cv-grow">
                <span className="cv-row">
                  <strong className="cv-cut">{display(c, m.from)}</strong>
                  {!m.read && <i className="cv-dot" />}
                  <small className="cv-time">{formatTime(m.at)}</small>
                </span>
                <span className="cv-row">
                  {m.attachment && <Paperclip size={13} />}
                  <span className="cv-cut">{m.subject}</span>
                  {m.reply && <Reply size={14} />}
                </span>
                <small className="cv-cut">{m.body}</small>
              </span>
            </button>
          ))}
          {!letters.length && (
            <div className="cv-empty">
              <MailOpen size={28} />
              {unread ? '没有未读邮件' : '没有匹配的邮件'}
            </div>
          )}
          <button className="cv-entry cv-accent" onClick={() => p.launch('mailbox')}>
            <Mailbox size={20} />
            查看纸质来信
            <ChevronRight size={15} />
          </button>
        </>
      }
    >
      {writing ? (
        <TimeCapsule
          p={p}
          back={() => {
            compose(false);
            open('mail');
          }}
        />
      ) : (
        mail && <Letter key={mail.id} p={p} mail={mail} />
      )}
    </Split>
  );
}

function TimeCapsule({ p, back }: { p: DeviceProps; back: () => void }) {
  const { c, send } = p;
  const [at, choose] = useState(nextTime(c.now));
  const [year, later] = useState(false);
  const text = c.drafts['future-letter'] ?? '';
  const due = year ? c.now + 12 * 1440 : at;
  return (
    <>
      <Bar back={back}>
        <strong>写给未来的自己</strong>
      </Bar>
      <div className="cv-scroll cv-pad cv-stack">
        <small>等那一天到来，信会寄回你的电子邮箱。</small>
        <textarea
          aria-label="未来信正文"
          maxLength={2000}
          rows={5}
          value={text}
          placeholder="现在的我，最想告诉你的是…"
          onChange={(e) => send({ type: 'draft', id: 'future-letter', text: e.target.value })}
        />
        <div className="cv-wrap">
          <button className="cv-chip" aria-pressed={!year} onClick={() => later(false)}>
            本周或下周
          </button>
          <button className="cv-chip" aria-pressed={year} onClick={() => later(true)}>
            明年此时 · 12 周后
          </button>
        </div>
        {year ? (
          <small>预计 {formatTime(due)} 送达，记得继续这份存档。</small>
        ) : (
          <TimePick label="送达时间" now={c.now} value={at} set={choose} />
        )}
        <button
          className="cv-primary"
          disabled={!text.trim() || due <= c.now}
          onClick={() => {
            send({ type: 'letter', text: text.trim(), at: due });
            send({ type: 'draft', id: 'future-letter', text: '' });
          }}
        >
          <Send />
          封好这封信
        </button>
        {!!c.scheduledLetters.length && <strong>等待寄出的信</strong>}
        {[...c.scheduledLetters]
          .sort((a, b) => a.at - b.at)
          .map((l) => (
            <div key={l.id} className="cv-note">
              <div className="cv-row">
                <Clock3 size={15} />
                {formatTime(l.at)}
              </div>
              <span className="cv-cut">{l.text}</span>
              {thisWeek(l.at) === thisWeek(c.now) && l.at > c.now && (
                <button className="cv-quiet" onClick={() => send({ type: 'wait', at: l.at })}>
                  等到收信时间
                </button>
              )}
            </div>
          ))}
      </div>
    </>
  );
}

function Letter({ p, mail }: { p: DeviceProps; mail: Mail }) {
  const { c, send, open } = p;
  const [reply, write] = useState(false);
  const project = c.projects.find((v) => v.id === mail.project);
  const draft = c.drafts[mail.id] ?? '';
  useEffect(() => {
    if (!mail.read) send({ type: 'mailRead', id: mail.id });
  }, [mail.id, mail.read, send]);
  return (
    <>
      <Bar back={() => open('mail')}>
        <strong className="cv-cut">{mail.subject}</strong>
      </Bar>
      <div className="cv-scroll cv-pad cv-stack cv-letter">
        <div className="cv-row">
          <Avatar id={mail.from} />
          <div className="cv-grow">
            <strong>{display(c, mail.from)}</strong>
            <small>{formatTime(mail.at)}</small>
          </div>
          {CONTACTS.some((v) => v.id === mail.from) && (
            <button className="cv-icon" onClick={() => open('chat', mail.from)} aria-label="私聊寄件人">
              <MessageCircle />
            </button>
          )}
        </div>
        <p>{mail.body}</p>
        {mail.attachment && <Enclosure p={p} item={mail.attachment} />}
        {project &&
          (project.status === 'offer' ? (
            <div className="cv-wrap">
              <button
                className="cv-primary"
                onClick={() => send({ type: 'project', id: project.id, action: 'accept' })}
              >
                <Check />
                接受委托
              </button>
              <button
                className="cv-chip"
                onClick={() => send({ type: 'project', id: project.id, action: 'decline' })}
              >
                <X />
                婉拒
              </button>
            </div>
          ) : (
            <button className="cv-quiet" onClick={() => open('projects', project.id)}>
              {{ active: '进行中', delivered: '已交付', declined: '已婉拒' }[project.status]} · 查看项目
              <ChevronRight />
            </button>
          ))}
        {mail.reply && (
          <p className="cv-note">
            我的回信{'\n'}
            {mail.reply}
          </p>
        )}
        {mail.from !== 'me' &&
          !mail.reply &&
          (reply || draft ? (
            <>
              <textarea
                value={draft}
                maxLength={300}
                rows={4}
                placeholder="写一封回信…"
                aria-label="邮件回复"
                onChange={(e) => send({ type: 'draft', id: mail.id, text: e.target.value })}
              />
              <div className="cv-wrap">
                <button
                  className="cv-primary"
                  disabled={!draft.trim()}
                  onClick={() => {
                    send({ type: 'mailReply', id: mail.id, text: draft.trim() });
                    send({ type: 'draft', id: mail.id, text: '' });
                    write(false);
                  }}
                >
                  <Send />
                  寄出
                </button>
                <button
                  className="cv-quiet"
                  onClick={() => {
                    send({ type: 'draft', id: mail.id, text: '' });
                    write(false);
                  }}
                >
                  清空草稿
                </button>
              </div>
            </>
          ) : (
            <button className="cv-quiet" onClick={() => write(true)}>
              <Reply />
              写回信
            </button>
          ))}
      </div>
    </>
  );
}

const labels = { pending: '待确认', accepted: '已约好', declined: '已婉拒', met: '已见面', missed: '已错过' };
const isTrial = (event: Appointment) => JOBS.some((job) => event.id === 'job-' + job.id);
const canReapply = (event: Appointment) =>
  isTrial(event) && (event.status === 'missed' || event.status === 'declined');

function Event({
  p,
  event: e,
  showUpcoming,
}: {
  p: DeviceProps;
  event: Appointment;
  showUpcoming: () => void;
}) {
  const [editing, edit] = useState(false);
  const [newTime, set] = useState(nextTime(p.c.now) === e.at ? nextTime(e.at) : nextTime(p.c.now));
  const { c, send } = p;
  const diff = e.at - c.now;
  const here = e.place === p.gs.currentScene;
  const canMeet = diff <= 30 && diff >= -60;
  const active = e.status === 'accepted' || e.status === 'pending';
  const retry = canReapply(e);
  const act = (action: 'meet' | 'reschedule' | 'accept' | 'decline') => {
    send({ type: 'appointment', id: e.id, action, at: action === 'reschedule' ? newTime : undefined });
    edit(false);
    // Keep the original job appointment ID. A normal invitation cannot pay a trial stipend.
    if (retry && action === 'reschedule') showUpcoming();
  };
  return (
    <article className={'cv-event' + (active ? ' cv-current' : '')}>
      <div className="cv-row">
        <small className="cv-grow">{formatTime(e.at)}</small>
        <b>{labels[e.status]}</b>
      </div>
      <h3>{e.title}</h3>
      <button className="cv-row" onClick={() => p.open('chat', e.person)}>
        <Avatar id={e.person} size={27} />
        {display(c, e.person)}
        <ChevronRight size={15} />
      </button>
      <small>
        <MapPin size={14} />
        {getSceneDisplayTitle(e.place)}
      </small>
      {active && (
        <div className="cv-wrap">
          {e.status === 'pending' ? (
            <>
              <button className="cv-primary" onClick={() => act('accept')}>
                <Check />
                接受
              </button>
              <button className="cv-chip" onClick={() => act('decline')}>
                婉拒
              </button>
            </>
          ) : (
            <>
              {!here && (
                <button className="cv-primary" onClick={() => p.launch(`scene:${e.place}`)}>
                  <MapPin />
                  前往约定地点
                </button>
              )}
              {canMeet && here && (
                <button className="cv-primary" onClick={() => act('meet')}>
                  <CalendarCheck />
                  赴约
                </button>
              )}
              {diff > 30 && thisWeek(e.at) === thisWeek(c.now) && (
                <button className="cv-chip" onClick={() => send({ type: 'wait', at: e.at })}>
                  <Clock3 />
                  等到约定时间
                </button>
              )}
              {diff > 30 && thisWeek(e.at) !== thisWeek(c.now) && <small>等到约定那周再来吧。</small>}
              {isTrial(e) && (
                <button className="cv-quiet" onClick={() => act('decline')}>
                  婉拒试工
                </button>
              )}
            </>
          )}
          <button className="cv-quiet" aria-expanded={editing} onClick={() => edit(!editing)}>
            <CalendarDays />
            改期
          </button>
        </div>
      )}
      {retry && (
        <button className="cv-quiet" aria-expanded={editing} onClick={() => edit(!editing)}>
          <CalendarDays />
          {e.status === 'declined' ? '重新申请试工' : '重新预约试工'}
        </button>
      )}
      {editing && (active || retry) && (
        <div className="cv-wrap">
          <TimePick now={c.now} value={newTime} set={set} />
          <button
            className="cv-primary"
            disabled={newTime <= c.now || (!retry && newTime === e.at)}
            onClick={() => act('reschedule')}
          >
            {retry ? '确认试工时间' : '确认改期'}
          </button>
        </div>
      )}
      {!retry && e.status === 'missed' && (
        <button className="cv-quiet" onClick={() => p.open('chat', e.person)}>
          再约一次
          <ChevronRight />
        </button>
      )}
    </article>
  );
}

export function Calendar(p: DeviceProps) {
  const [history, show] = useState(
    p.c.appointments.some((a) => a.id === p.thread && ['met', 'declined', 'missed'].includes(a.status))
  );
  const items = p.c.appointments
    .filter((a) => ['met', 'declined', 'missed'].includes(a.status) === history)
    .sort((a, b) => (a.id === p.thread ? -1 : b.id === p.thread ? 1 : history ? b.at - a.at : a.at - b.at));
  return (
    <div className="cv-scroll">
      <div className="cv-date">
        <CalendarDays size={29} />
        <div>
          <small>小镇时间</small>
          <h2>{formatTime(p.c.now)}</h2>
        </div>
      </div>
      <div className="cv-tabs">
        <button aria-pressed={!history} onClick={() => show(false)}>
          接下来的约定
        </button>
        <button aria-pressed={history} onClick={() => show(true)}>
          过往
        </button>
      </div>
      {!history && p.c.appointments.some(canReapply) && (
        <div className="cv-center">
          <button className="cv-chip" onClick={() => show(true)}>
            <CalendarDays />
            查看可重新申请的试工
            <ChevronRight />
          </button>
        </div>
      )}
      <div className="cv-agenda">
        {items.map((a) => (
          <Event key={a.id + a.at} p={p} event={a} showUpcoming={() => show(false)} />
        ))}
      </div>
      {!items.length && (
        <div className="cv-empty">{history ? '还没有过往记录' : '日程空空，今天交给自己。'}</div>
      )}
      <div className="cv-center">
        <button className="cv-quiet" onClick={() => p.open('contacts')}>
          <MessageCircle />
          去通讯录，找朋友约见面
        </button>
      </div>
    </div>
  );
}
