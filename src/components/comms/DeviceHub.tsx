import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, Download, Images, Wallpaper, Check, Send } from 'lucide-react';
import { Phone } from './phone/Phone';
import { Notes } from './phone/PhoneTools';
import { Conversations } from './stories/Conversations';
import { Avatar } from './stories/Avatar';
import { CONTACTS, formatTime, contactName } from '@/engine/game/communications';
import { getSceneDisplayTitle } from '@/engine/game/npcSchedule';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { withBase } from '@/engine/world/assetUrl';
import type { DeviceProps } from './types';
import './hub.css';

const Desktop = lazy(() => import('./desktop/Desktop').then((m) => ({ default: m.Desktop })));
const WorkApps = lazy(() => import('./desktop/WorkApps').then((m) => ({ default: m.WorkApps })));
const MeetingRoom = lazy(() =>
  import('./desktop/MeetingRoom').then((m) => ({ default: m.MeetingRoom }))
);

const DeviceFallback = () => (
  <div className="flex min-h-[260px] items-center justify-center p-6 text-xs font-bold text-amber-100">
    正在唤醒星屿设备…
  </div>
);

function Photographs(p: DeviceProps) {
  const { c, open, send, gs } = p;
  const active = c.photos.find((v) => v.id === p.thread);
  const [person, setPerson] = useState('none');
  const [recipient, setRecipient] = useState('mom');
  const [ready, setReady] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const figures = useRef<HTMLDivElement>(null);
  const capture = p.thread === 'capture';
  useEffect(() => {
    if (!capture) return;
    const world = document.querySelector<HTMLCanvasElement>('canvas[data-rpg-canvas]');
    const out = canvas.current;
    const ctx = out?.getContext('2d');
    if (!world || !out || !ctx) return;
    let cancelled = false;
    setReady(false);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(world, 0, 0, 640, 360);
    const icons = Array.from(figures.current?.querySelectorAll('svg') ?? []);
    Promise.all(
      icons.map(async (svg) => {
        const image = new Image();
        image.src =
          'data:image/svg+xml;charset=utf-8,' +
          encodeURIComponent(new XMLSerializer().serializeToString(svg));
        await image.decode();
        return image;
      })
    )
      .then((images) => {
        if (cancelled) return;
        images.forEach((im, i) => {
          const x = 320 - (images.length * 142) / 2 + i * 142;
          ctx.fillStyle = '#ffefce';
          ctx.fillRect(x - 5, 184, 138, 143);
          ctx.drawImage(im, x, 189, 128, 128);
        });
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [capture, person]);
  const visitors = CONTACTS.filter(
    (v) =>
      v.place === gs.currentScene ||
      c.appointments.some(
        (a) =>
          a.place === gs.currentScene &&
          a.person === v.id &&
          a.status === 'met' &&
          Math.abs(c.now - a.at) < 120
      )
  );
  const snap = () => {
    if (!ready || !canvas.current) return;
    const id = 'pic-' + c.seq + '-' + c.now + '-' + c.photos.length;
    send({
      type: 'photo',
      photo: {
        id,
        title:
          getSceneDisplayTitle(gs.currentScene) +
          (person === 'none'
            ? ' · 取景'
            : person === 'me'
              ? ' · 自拍'
              : ' · 和' + contactName(c, person) + '的合照'),
        at: c.now,
        scene: gs.currentScene,
        src: canvas.current.toDataURL('image/png'),
      },
    });
    pixelSfx.cameraShutter();
    open('photos', id);
  };
  return (
    <section className="island-photos">
      <header>
        {(active || capture) && (
          <button aria-label="返回照片" onClick={() => open('photos')}>
            <ArrowLeft size={17} />
          </button>
        )}
        <b>{capture ? '镜头里的小镇' : active ? '相片详情' : '我的相片 · ' + c.photos.length}</b>
        {!capture && (
          <button onClick={() => open('photos', 'capture')}>
            <Camera size={16} />
            拍照
          </button>
        )}
      </header>
      {capture ? (
        <>
          <canvas ref={canvas} width="640" height="360" />
          <div hidden ref={figures}>
            {person !== 'none' && <Avatar id="me" size={128} />}
            {person !== 'none' && person !== 'me' && <Avatar id={person} size={128} />}
          </div>
          <p>
            {getSceneDisplayTitle(gs.currentScene)}　{formatTime(c.now)}
          </p>
          <div>
            <select value={person} aria-label="拍摄方式" onChange={(e) => setPerson(e.target.value)}>
              <option value="none">街景</option>
              <option value="me">自拍</option>
              {visitors.map((v) => (
                <option key={v.id} value={v.id}>
                  和{v.name}合影
                </option>
              ))}
            </select>
            <button disabled={!ready} onClick={snap} className="island-coral">
              <Camera size={17} />
              按下快门
            </button>
          </div>
        </>
      ) : active ? (
        <>
          <img src={withBase(active.src)} alt={active.title} />
          <b>{active.title}</b>
          <p>{formatTime(active.at)}</p>
          <div>
            <button onClick={() => send({ type: 'prefs', patch: { wallpaper: active.id } })}>
              {c.prefs.wallpaper === active.id ? (
                <>
                  <Check size={16} />
                  已设为壁纸
                </>
              ) : (
                <>
                  <Wallpaper size={16} />
                  设为手机壁纸
                </>
              )}
            </button>
            <a download={active.title + (active.src.endsWith('.svg') ? '.svg' : '.png')} href={withBase(active.src)}>
              <Download size={16} />
              下载
            </a>
          </div>
          <div>
            <select aria-label="发送照片给" value={recipient} onChange={(e) => setRecipient(e.target.value)}>
              {CONTACTS.map((v) => (
                <option value={v.id} key={v.id}>
                  {contactName(c, v.id)}
                </option>
              ))}
            </select>
            <button
              className="island-coral"
              onClick={() => {
                send({
                  type: 'send',
                  thread: recipient,
                  topic: 'share',
                  tone: 'warm',
                  attachment: { kind: 'photo', title: active.title, id: active.id },
                });
                open('chat', recipient);
              }}
            >
              <Send size={16} />
              发送照片
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="island-roll">
            {c.photos.map((pic) => (
              <button key={pic.id} onClick={() => open('photos', pic.id)}>
                <img src={withBase(pic.src)} alt={pic.title} />
                <span>{pic.title}</span>
              </button>
            ))}
          </div>
          <button onClick={() => p.launch('album')}>
            <Images size={17} />
            打开记忆相册
          </button>
        </>
      )}
    </section>
  );
}
function Content(p: DeviceProps) {
  if (p.app === 'photos') return <Photographs {...p} />;
  if (p.app === 'notes') return <Notes {...p} />;
  if (p.app === 'meeting') return <MeetingRoom {...p} />;
  if (['chat', 'contacts', 'calls', 'mail', 'calendar', 'social', 'forum'].includes(p.app))
    return <Conversations {...p} />;
  if (['projects', 'jobs', 'files', 'browser', 'bank', 'news'].includes(p.app)) return <WorkApps {...p} />;
  return null;
}
export function DeviceHub(p: DeviceProps) {
  const Shell = p.device === 'desktop' ? Desktop : Phone;
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement;
    host.current?.focus();
    function block(e: KeyboardEvent) {
      if (e.key === 'Tab') {
        const active = host.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),input,select,textarea,a[href]'
        );
        if (active?.length) {
          const list = Array.from(active).filter((el) => el.getClientRects().length);
          if (e.shiftKey && document.activeElement === list[0]) {
            e.preventDefault();
            list.at(-1)?.focus();
          }
          if (!e.shiftKey && document.activeElement === list.at(-1)) {
            e.preventDefault();
            list[0]?.focus();
          }
        }
      }
    }
    document.addEventListener('keydown', block);
    return () => {
      document.removeEventListener('keydown', block);
      if (before instanceof HTMLElement) before.focus();
    };
  }, []);
  return (
    <div
      ref={host}
      tabIndex={-1}
      className={'comms-shell' + (p.c.prefs.largeText ? ' comms-larger' : '')}
      role="dialog"
      aria-label="星屿通讯设备"
      aria-modal="true"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) p.close();
      }}
    >
      {p.station ? (
        <article className="isle-station">
          <header>
            <b>{p.station === 'fixed' ? '家用座机' : '喷泉广场 · 公共电话'}</b>
            <button onClick={p.close}>放下听筒 ×</button>
          </header>
          {p.station === 'public' && !p.c.activeCall && (
            <div>
              <button onClick={() => p.launch('bulletin')}>城市公告</button>
              <button onClick={() => p.switchDevice('desktop', 'news')}>公共信息屏</button>
            </div>
          )}
          {p.c.activeCall ? (
            <Conversations
              {...p}
              app="calls"
              open={(app, thread) => {
                p.send({ type: 'hangup' });
                p.switchDevice('phone', app, thread);
              }}
            />
          ) : (
            <section>
              {CONTACTS.map((v) => (
                <button key={v.id} onClick={() => p.send({ type: 'call', person: v.id, video: false })}>
                  <Avatar id={v.id} size={33} />
                  {contactName(p.c, v.id)}
                  <small>拨号 ↗</small>
                </button>
              ))}
            </section>
          )}
        </article>
      ) : (
        <Suspense fallback={<DeviceFallback />}>
          <Shell {...p}>
            <Suspense fallback={<DeviceFallback />}>
              <Content {...p} key={p.app} />
            </Suspense>
          </Shell>
        </Suspense>
      )}
    </div>
  );
}
