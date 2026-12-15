import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BellOff,
  Check,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  Grid2X2,
  Moon,
  Type,
  VolumeX,
  X,
} from 'lucide-react';
import { pixelSfx } from '@/engine/audio/pixelSfx';
import { savePlayerPrefs } from '@/engine/game/playerPrefs';
import { withBase } from '@/engine/world/assetUrl';
import type { DeviceProps, Prefs } from '../types';
import { IslandSky } from './IslandSky';
import { getLayout, TILES } from './launcher';

type ToolsProps = Pick<DeviceProps, 'c' | 'send' | 'gs'>;
export const FIRST_ROOM = {
  id: 'room-year-1',
  title: '初到小镇 · 窗边的旧电脑',
  src: '/scenes/home_lv1.png',
};

export function Notes({ c, send }: ToolsProps) {
  return (
    <div className="isle-notes">
      <div>
        <span>随手记</span>
        <small>{c.notes.length} / 8000</small>
      </div>
      <textarea
        value={c.notes}
        maxLength={8000}
        spellCheck={false}
        aria-label="备忘录正文"
        placeholder="想记下什么？"
        onChange={(event) => send({ type: 'notes', text: event.target.value })}
      />
      <small>
        <Check size={15} /> 随存档保存
      </small>
    </div>
  );
}

function Arrange({ c, send }: ToolsProps) {
  const { order, folders, owner } = getLayout(c.prefs);
  const [name, setName] = useState('');
  const [adding, setAdding] = useState('');
  const move = (i: number, step: number) => {
    const next = order.slice();
    [next[i], next[i + step]] = [order[i + step], order[i]];
    send({ type: 'prefs', patch: { order: next } });
  };
  const file = (id: string, dest: string) => {
    const updated: Record<string, string[]> = Object.create(null);
    for (const [key, members] of Object.entries(folders)) {
      const rest = members.filter((x) => x !== id);
      if (rest.length) updated[key] = rest;
    }
    if (dest.trim()) (updated[dest.trim()] ??= []).push(id);
    send({ type: 'prefs', patch: { folders: updated } });
    setName('');
    setAdding('');
  };
  return (
    <>
      <div className="isle-arrange-intro">
        <small>上下调整顺序，选择文件夹归类。</small>
        <button
          type="button"
          onClick={() => {
            send({ type: 'prefs', patch: { order: [], folders: {} } });
            setAdding('');
          }}
        >
          恢复默认
        </button>
      </div>
      <div className="isle-setting-list">
        {order.map((id, i) => {
          const [title, Icon, color] = TILES[id];
          return (
            <div key={id}>
              <div className="isle-arrange-row">
                <Icon size={17} color={color} />
                <span>{title}</span>
                <select
                  value={owner.get(id) ?? ''}
                  aria-label={title + ' 所在文件夹'}
                  onChange={(e) => file(id, e.target.value)}
                >
                  <option value="">桌面</option>
                  {Object.keys(folders).map((key) => (
                    <option value={key} key={key}>
                      {key}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={title + ' 新建文件夹'}
                  title="新建文件夹"
                  onClick={() => {
                    setName('');
                    setAdding(adding === id ? '' : id);
                  }}
                >
                  <FolderPlus size={16} />
                </button>
                <button type="button" aria-label={'上移' + title} disabled={!i} onClick={() => move(i, -1)}>
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  aria-label={'下移' + title}
                  disabled={i === order.length - 1}
                  onClick={() => move(i, 1)}
                >
                  <ArrowDown size={16} />
                </button>
              </div>
              {adding === id && (
                <form
                  className="isle-add-folder"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (name.trim()) file(id, name);
                  }}
                >
                  <input
                    aria-label="新文件夹名称"
                    autoFocus
                    value={name}
                    maxLength={8}
                    placeholder="文件夹名称"
                    onChange={(e) => setName(e.target.value)}
                  />
                  <button type="submit" disabled={!name.trim()}>
                    移入
                  </button>
                  <button type="button" aria-label="取消" onClick={() => setAdding('')}>
                    <X size={17} />
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

const themes = [
  ['dusk', '暮色归途'],
  ['day', '晴空海湾'],
  ['night', '微光月夜'],
  ['auto', '随时辰'],
] as const;
const switches = [
  ['dnd', '免打扰', '静默接收消息和来电', Moon],
  ['silent', '静音', '关闭通讯提示音', VolumeX],
  ['largeText', '大字显示', '放大设备内的文字', Type],
] as const;

export function PhoneSettings({ c, gs, send }: ToolsProps) {
  const [edit, setEdit] = useState(false);
  const previewTimer = useRef<number | undefined>(undefined);
  useEffect(
    () => () => window.clearTimeout(previewTimer.current),
    [c.prefs.silent, c.prefs.dnd, gs.sfxMuted]
  );
  const patch = (value: Partial<Prefs>) => send({ type: 'prefs', patch: value });
  const prefs = c.prefs;
  const pictures = c.photos.filter((pic) => pic.src);
  if (gs.week > 12) pictures.unshift({ ...FIRST_ROOM, at: 0, scene: 'home' });
  if (edit)
    return (
      <div className="isle-settings">
        <button type="button" className="isle-back" onClick={() => setEdit(false)}>
          <ChevronLeft size={17} /> 整理桌面
        </button>
        <Arrange c={c} gs={gs} send={send} />
      </div>
    );
  const wall = prefs.wallpaper;
  const hasPhoto = pictures.some((item) => item.id === wall);
  return (
    <div className="isle-settings">
      <h3>壁纸</h3>
      <div className="isle-wallpapers">
        {themes.map(([id, label]) => {
          const selected =
            wall === id || (id === 'dusk' && !hasPhoto && !themes.some(([key]) => key === wall));
          return (
            <button key={id} type="button" aria-pressed={selected} onClick={() => patch({ wallpaper: id })}>
              <span>
                <IslandSky theme={id === 'auto' ? 'dusk' : id} rain={id === 'auto'} />
                {selected && (
                  <em>
                    <Check size={14} />
                  </em>
                )}
              </span>
              {label}
            </button>
          );
        })}
      </div>
      {pictures.length > 0 && (
        <>
          <h3>用相册照片做壁纸</h3>
          <div className="isle-photo-wall">
            {pictures.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={wall === p.id}
                aria-label={'设为壁纸 ' + p.title}
                title={p.title}
                onClick={() => patch({ wallpaper: p.id })}
              >
                <img src={withBase(p.src)} alt={p.title} />
                {wall === p.id && (
                  <em>
                    <Check size={14} />
                  </em>
                )}
              </button>
            ))}
          </div>
          {wall === FIRST_ROOM.id && (
            <p className="isle-retro">
              第一年 · 春<br />
              旧照片的背面写着「今天开始，这里就是我的家了。」
            </p>
          )}
        </>
      )}
      <div className="isle-setting-list">
        <button type="button" className="isle-setting-row" onClick={() => setEdit(true)}>
          <Grid2X2 size={18} />
          <span>
            整理桌面<small>排列应用与新建文件夹</small>
          </span>
          <ChevronRight size={17} />
        </button>
      </div>
      <h3>提醒与显示</h3>
      <div className="isle-setting-list">
        {switches.map(([key, title, detail, Icon]) => (
          <button
            type="button"
            className="isle-setting-row"
            key={key}
            role="switch"
            aria-label={title}
            aria-checked={prefs[key]}
            onClick={() => {
              const nextVal = !prefs[key];
              patch({ [key]: nextVal });
              if (key === 'largeText') {
                savePlayerPrefs({ largeText: nextVal });
              }
            }}
          >
            <Icon size={17} />
            <span>
              {title}
              <small>{detail}</small>
            </span>
            <i />
          </button>
        ))}
      </div>
      <h3>来电铃声</h3>
      <div className="isle-ringtones">
        {['星光', '潮汐', '纸飞机'].map((title, i) => (
          <button
            type="button"
            key={title}
            aria-pressed={title === prefs.ringtone}
            onClick={() => {
              patch({ ringtone: title });
              window.clearTimeout(previewTimer.current);
              if (prefs.silent || prefs.dnd || gs.sfxMuted) return;
              const pitch = [520, 390, 656][i];
              pixelSfx.voiceBlip(pitch);
              previewTimer.current = window.setTimeout(() => pixelSfx.voiceBlip(pitch * 1.25), 190);
            }}
          >
            {title}
          </button>
        ))}
      </div>
      {prefs.muted.length > 0 && (
        <div className="isle-setting-list">
          <button type="button" className="isle-setting-row" onClick={() => patch({ muted: [] })}>
            <BellOff size={17} />
            <span>
              取消全部会话静音<small>已静音 {prefs.muted.length} 个会话</small>
            </span>
            <ChevronRight size={17} />
          </button>
        </div>
      )}
    </div>
  );
}
