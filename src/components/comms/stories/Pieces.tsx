import { useState, type ReactNode } from 'react';
import { ChevronLeft, FileText, ImagePlus, MapPin, Music, Search, X } from 'lucide-react';
import { contactName, formatTime } from '@/engine/game/communications';
import { getSceneDisplayTitle } from '@/engine/game/npcSchedule';
import { withBase } from '@/engine/world/assetUrl';
import { COMPANY_SCENES } from '@/engine/game/worldData';
import type { WorldSceneId } from '@/engine/game/types';
import type { Attachment, CommsState, DeviceProps } from '../types';
import { Avatar } from './Avatar';

export const places: WorldSceneId[] = [
  'starlight_cafe',
  'festival_plaza',
  'street_west',
  'street_east',
  'street_frontier',
  'home',
];
export const display = (c: CommsState, id: string) =>
  id === 'me'
    ? '我'
    : id === 'system'
      ? '小镇邮局'
      : (c.groups.find((g) => g.id === id)?.name ?? contactName(c, id));
export const thisWeek = (at: number) => Math.floor(at / 1440) * 1440;
export const nextTime = (now: number) => {
  const next = Math.ceil((now + 30) / 30) * 30;
  return next > thisWeek(now) + 1380 ? thisWeek(now) + 1440 + 570 : next;
};

export function Split({ list, children, aside }: { list: ReactNode; children?: ReactNode; aside: string }) {
  return (
    <section className={'cv-split' + (children ? ' cv-focus' : '')}>
      <div className="cv-list cv-scroll">{list}</div>
      <div className="cv-detail">
        {children || (
          <div className="cv-empty cv-illustration">
            <Avatar id="system" size={60} />
            {aside}
          </div>
        )}
      </div>
    </section>
  );
}

export function Bar({ back, children, tools }: { back: () => void; children: ReactNode; tools?: ReactNode }) {
  return (
    <div className="cv-bar">
      <button aria-label="返回列表" className="cv-icon" onClick={back}>
        <ChevronLeft />
      </button>
      <div className="cv-grow">{children}</div>
      {tools}
    </div>
  );
}

export function SearchBox({
  query,
  set,
  label,
  children,
}: {
  query: string;
  set: (value: string) => void;
  label: string;
  children?: ReactNode;
}) {
  return (
    <div className="cv-search-row">
      <label className="cv-search">
        <Search size={15} />
        <input
          type="search"
          aria-label={label}
          placeholder={label}
          value={query}
          onChange={(e) => set(e.currentTarget.value)}
        />
      </label>
      {children}
    </div>
  );
}

export function Mute({ p, id }: { p: DeviceProps; id: string }) {
  const muted = p.c.prefs.muted;
  const silent = muted.includes(id);
  return (
    <label className="cv-row cv-toggle">
      消息免打扰
      <input
        type="checkbox"
        checked={silent}
        onChange={() =>
          p.send({ type: 'prefs', patch: { muted: silent ? muted.filter((t) => t !== id) : [...muted, id] } })
        }
      />
    </label>
  );
}

export function TimePick({
  now,
  value,
  set,
  label = '约见时间',
}: {
  now: number;
  value: number;
  set: (at: number) => void;
  label?: string;
}) {
  const base = thisWeek(now);
  const times = [base, base + 1440]
    .flatMap((m) => Array.from({ length: 30 }, (_, i) => m + 510 + i * 30))
    .filter((m) => m > now);
  return (
    <select aria-label={label} value={value} onChange={(e) => set(Number(e.target.value))}>
      {times.map((t) => (
        <option key={t} value={t}>
          {formatTime(t)}
        </option>
      ))}
    </select>
  );
}

export function AttachPicker({
  p,
  value,
  set,
}: {
  p: DeviceProps;
  value?: Attachment;
  set: (attachment?: Attachment) => void;
}) {
  const [mode, show] = useState<Attachment['kind']>();
  const pick = (item?: Attachment) => {
    set(item);
    show(undefined);
  };
  const locations = [...new Set([p.gs.currentScene, ...places])];
  return (
    <>
      <div className="cv-wrap">
        <button
          className="cv-quiet"
          aria-pressed={mode === 'photo'}
          onClick={() => show(mode === 'photo' ? undefined : 'photo')}
        >
          <ImagePlus />
          照片
        </button>
        <button
          className="cv-quiet"
          aria-pressed={mode === 'location'}
          onClick={() => show(mode === 'location' ? undefined : 'location')}
        >
          <MapPin />
          地点
        </button>
        <button
          className="cv-quiet"
          aria-pressed={mode === 'file'}
          onClick={() => show(mode === 'file' ? undefined : 'file')}
        >
          <FileText />
          简报
        </button>
        <button
          className="cv-quiet"
          aria-pressed={value?.kind === 'song'}
          onClick={() => pick({ kind: 'song', title: '星河八音盒', id: 'stargaze' })}
        >
          <Music />
          音乐
        </button>
      </div>
      {mode === 'photo' && (
        <div className="cv-photos">
          {p.c.photos.map((pic) => (
            <button key={pic.id} onClick={() => pick({ id: pic.id, kind: 'photo', title: pic.title })}>
              <img src={withBase(pic.src)} alt={pic.title} />
              <span>{pic.title}</span>
            </button>
          ))}
          {!p.c.photos.length && (
            <button className="cv-quiet" onClick={() => p.launch('camera')}>
              去拍一张照片
            </button>
          )}
        </div>
      )}
      {mode === 'location' && (
        <div className="cv-wrap">
          {locations.map((id) => (
            <button
              key={id}
              className="cv-chip"
              onClick={() => pick({ kind: 'location', id, title: getSceneDisplayTitle(id) })}
            >
              {getSceneDisplayTitle(id)}
            </button>
          ))}
        </div>
      )}
      {mode === 'file' && (
        <div className="cv-wrap">
          {p.c.projects.map((project) => (
            <button
              key={project.id}
              className="cv-chip"
              onClick={() => pick({ kind: 'file', id: project.id, title: project.title + ' · 项目简报' })}
            >
              {project.title}
            </button>
          ))}
        </div>
      )}
      {value && (
        <div className="cv-row">
          <div className="cv-grow">
            <Enclosure item={value} p={p} compact />
          </div>
          <button aria-label="移除附件" className="cv-icon" onClick={() => pick()}>
            <X />
          </button>
        </div>
      )}
    </>
  );
}

export function Enclosure({
  p,
  item,
  compact = false,
}: {
  p: DeviceProps;
  item: Attachment;
  compact?: boolean;
}) {
  const photo = item.kind === 'photo' ? p.c.photos.find((pic) => pic.id === item.id) : undefined;
  const [expanded, set] = useState(false);
  const Icon = { photo: ImagePlus, location: MapPin, song: Music, file: FileText }[item.kind] ?? FileText;
  const jump = () => {
    if (photo) return set(!expanded);
    if (item.kind === 'location') {
      const scene = item.id as WorldSceneId;
      p.launch(places.includes(scene) || Object.hasOwn(COMPANY_SCENES, scene) ? `scene:${scene}` : 'map');
    }
    if (item.kind === 'file') p.open('files', item.id);
    if (item.kind === 'song') p.launch('music');
    if (item.kind === 'photo') p.open('photos', item.id);
  };
  return (
    <button
      onClick={jump}
      title={item.kind === 'location' ? '前往' + item.title : item.title}
      className={'cv-enclosure' + (compact ? ' cv-mini' : '') + (expanded ? ' cv-zoom' : '')}
    >
      {photo && <img src={withBase(photo.src)} loading="lazy" alt={item.title} />}
      <span>
        <Icon />
        {item.title}
      </span>
    </button>
  );
}

export function PlacePicker({ place, set }: { place: WorldSceneId; set: (scene: WorldSceneId) => void }) {
  return (
    <select aria-label="约见地点" value={place} onChange={(e) => set(e.target.value as WorldSceneId)}>
      {places.map((s) => (
        <option key={s} value={s}>
          {getSceneDisplayTitle(s)}
        </option>
      ))}
    </select>
  );
}
