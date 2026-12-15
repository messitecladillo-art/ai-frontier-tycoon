import { useEffect } from 'react';
import { CalendarClock, Monitor, Phone, PhoneOff, Smartphone, Video } from 'lucide-react';
import type { GameState } from '@/engine/game/types';
import { contactById, contactName, formatTime } from '@/engine/game/communications';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import type { AppId, CommAction, Device } from './types';
import { Avatar } from './stories/Avatar';
import './worldComms.css';

export type Screen = { device: Device; app: AppId; thread?: string; station?: 'fixed' | 'public' };
export function WorldComms({
  gs,
  show,
  send,
  visible,
}: {
  gs: GameState;
  show: (s: Screen) => void;
  send: (action: CommAction) => void;
  visible: boolean;
}) {
  const c = gs.comms;
  const call = c.activeCall;
  const unread =
    c.messages.filter((m) => !m.read && m.from !== 'me' && !c.prefs.muted.includes(m.thread)).length +
    c.mail.filter((m) => !m.read).length;
  const ring = call?.status === 'ringing' && !c.prefs.dnd;
  const upcoming = c.appointments
    .filter((a) => a.status === 'accepted' && a.at >= c.now - 60 && a.at <= c.now + 45)
    .sort((a, b) => a.at - b.at)[0];
  const appointment = upcoming?.place === gs.currentScene && upcoming.at <= c.now + 30 ? upcoming : undefined;
  const bell = call && (c.prefs.ringtones[call.person] || c.prefs.ringtone);
  useEffect(() => {
    if (!visible || !ring || c.prefs.silent || gs.sfxMuted) return;
    const freq = bell === '潮汐' ? 390 : bell === '纸飞机' ? 656 : 520;
    pixelSfx.voiceBlip(freq);
    const t = window.setTimeout(() => pixelSfx.voiceBlip(freq * 1.25), 190);
    return () => window.clearTimeout(t);
  }, [visible, call?.id, ring, bell, c.prefs.silent, gs.sfxMuted]);
  if (c.meeting)
    return (
      <div className="isle-meeting-backdrop" role="dialog" aria-label="线下见面">
        <article>
          <Avatar id={c.meeting.person} size={76} />
          <div>
            <small>{c.meeting.title}</small>
            <h2>{contactName(c, c.meeting.person)}</h2>
            <p>{c.meeting.text}</p>
            <div className="isle-goodbye">
              <button onClick={() => send({ type: 'finishMeeting', choice: 'listen' })}>
                留下来听一会儿
              </button>
              <button onClick={() => send({ type: 'finishMeeting', choice: 'share' })}>聊聊自己的近况</button>
              <button onClick={() => send({ type: 'finishMeeting' })}>说声再见　↵</button>
            </div>
          </div>
        </article>
      </div>
    );
  if (!visible) return null;
  return (
    <>
      <nav aria-label="通讯设备" className="isle-world-dock">
        <button
          aria-label="打开手机"
          title="星屿手机 · Q"
          onClick={() => show({ device: 'phone', app: call ? 'calls' : 'lock' })}
        >
          <Smartphone size={18} />
          <span>
            手机 <kbd>Q</kbd>
          </span>
          {unread > 0 && !c.prefs.dnd && <i>{unread > 99 ? '99+' : unread}</i>}
        </button>
        <button
          aria-label="打开电脑"
          title="星屿电脑 · F"
          onClick={() => show({ device: 'desktop', app: 'home' })}
        >
          <Monitor size={18} />
          <span>
            电脑 <kbd>F</kbd>
          </span>
        </button>
      </nav>
      {call && (call.status !== 'ringing' || ring) ? (
        <div className="isle-arrival" role="status">
          <Avatar id={call.person} size={40} />
          <div>
            <b>{contactName(c, call.person)}</b>
            <small>{ring ? (call.video ? '视频来电' : '语音来电') : '通话进行中'}</small>
          </div>
          <button
            title={ring ? '接听' : '回到通话'}
            onClick={() => {
              if (ring) send({ type: 'answer' });
              show({ device: 'phone', app: 'calls' });
            }}
          >
            {call.video ? <Video /> : <Phone />}
          </button>
          <button
            title={ring ? '拒接' : '挂断'}
            className="red"
            onClick={() => send({ type: ring ? 'decline' : 'hangup' })}
          >
            <PhoneOff />
          </button>
        </div>
      ) : appointment ? (
        <button
          className="isle-arrival"
          onClick={() => send({ type: 'appointment', id: appointment.id, action: 'meet' })}
        >
          <Avatar id={appointment.person} size={44} />
          <span>
            <b>{contactById(appointment.person).name} 在等你</b>
            <small>{appointment.title} · 赴约 →</small>
          </span>
        </button>
      ) : upcoming && !c.prefs.dnd ? (
        <button
          className="isle-arrival"
          onClick={() => show({ device: 'phone', app: 'calendar', thread: upcoming.id })}
        >
          <CalendarClock size={25} />
          <span>
            <b>{upcoming.title}</b>
            <small>{formatTime(upcoming.at)} · 打开日历</small>
          </span>
        </button>
      ) : null}
    </>
  );
}
