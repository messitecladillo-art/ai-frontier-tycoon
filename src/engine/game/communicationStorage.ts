import type { PersistStorage, StorageValue } from 'zustand/middleware';
import type { GameState } from './types';
import type { Attachment, CommsState } from '@/components/comms/types';
import { CONTACTS, createComms, DEFAULT_PROJECTS, commTime } from './communications';
import { canonicalizeAssetSrc } from '../world/assetUrl';

const known = (id: unknown) => CONTACTS.some((p) => p.id === id);
const dated = (v: { id: string; at: number }) =>
  typeof v.id === 'string' && Number.isFinite(v.at) && v.at >= 0;
const enclosure = (v: Attachment | undefined) =>
  v &&
  typeof v.id === 'string' &&
  typeof v.title === 'string' &&
  ['photo', 'location', 'song', 'file'].includes(v.kind)
    ? v
    : undefined;

const safeStrings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((s) => typeof s === 'string') : [];
const safeMap = (v: unknown): Record<string, string> =>
  !v || typeof v !== 'object'
    ? {}
    : Object.fromEntries(
        Object.entries(v).filter(
          ([k, x]) => typeof x === 'string' && !['__proto__', 'constructor', 'prototype'].includes(k)
        )
      );
export function restoreComms(input: CommsState | undefined, gs: GameState): CommsState {
  const base = createComms(commTime(gs));
  if (!input || input.version !== 1) {
    base.readLetters = [...gs.claimedMailIds];
    return base;
  }
  const c = { ...base, ...input, now: commTime(gs) };
  const p = { ...base.prefs, ...input.prefs };
  const arrays = [
    'messages',
    'calls',
    'mail',
    'posts',
    'groups',
    'photos',
    'appointments',
    'projects',
    'pending',
    'transfers',
    'scheduledLetters',
  ] as const;
  for (const k of arrays)
    if (!Array.isArray(c[k]) || !c[k].every((v) => v && typeof v === 'object')) return base;
  c.seq = Number.isSafeInteger(input.seq) && input.seq >= 0 ? input.seq : 0;
  c.notes = typeof c.notes === 'string' ? c.notes : '';
  c.team = safeStrings(c.team);
  c.applied = safeStrings(c.applied);
  c.flags = safeStrings(c.flags);
  c.readLetters = [...new Set([...gs.claimedMailIds, ...safeStrings(c.readLetters)])];
  c.aliases = safeMap(c.aliases);
  c.drafts = safeMap(c.drafts);
  c.memories = Object.fromEntries(Object.entries(c.memories ?? {}).map(([k, v]) => [k, safeStrings(v)]));
  c.prefs = {
    ...p,
    order: safeStrings(p.order),
    muted: safeStrings(p.muted),
    ringtones: safeMap(p.ringtones),
    folders: Object.fromEntries(Object.entries(p.folders ?? {}).map(([k, v]) => [k, safeStrings(v)])),
  };
  c.groups = c.groups
    .filter((g) => typeof g.name === 'string' && typeof g.id === 'string')
    .map((g) => ({ ...g, members: safeStrings(g.members).filter(known) }));
  c.messages = c.messages
    .filter(
      (m) =>
        dated(m) && typeof m.text === 'string' && typeof m.thread === 'string' && typeof m.from === 'string'
    )
    .map((m) => {
      const poll = m.poll;
      const valid =
        poll &&
        Array.isArray(poll.options) &&
        poll.options.every((x) => typeof x === 'string') &&
        Array.isArray(poll.votes) &&
        poll.votes.every(Number.isFinite) &&
        poll.options.length === poll.votes.length;
      return { ...m, attachment: enclosure(m.attachment), poll: valid ? poll : undefined };
    });
  c.pending = c.pending
    .filter((m) => dated(m) && typeof m.text === 'string' && typeof m.thread === 'string' && known(m.from))
    .map((m) => ({ ...m, attachment: enclosure(m.attachment) }));
  c.calls = c.calls.filter((v) => dated(v) && known(v.person) && typeof v.text === 'string');
  c.scheduledLetters = c.scheduledLetters.filter((v) => dated(v) && typeof v.text === 'string');
  c.transfers = c.transfers.filter(
    (t) => known(t.person) && Number.isFinite(t.at) && Number.isFinite(t.amount) && t.amount > 0
  );
  c.photos = c.photos
    .filter((p) => dated(p) && typeof p.title === 'string' && typeof p.src === 'string')
    .map((p) => ({ ...p, src: canonicalizeAssetSrc(p.src) }))
    .filter((p) =>
      /^(?:data:image\/(?:png|webp|jpeg);base64,|\/scenes\/[a-z0-9_]+\.(?:png|webp)$|\/scenes\/moon_(east|west)\.svg$)/i.test(
        p.src
      )
    );
  c.posts = c.posts
    .filter(
      (p) => dated(p) && typeof p.from === 'string' && typeof p.text === 'string' && Array.isArray(p.comments)
    )
    .map((p) => ({
      ...p,
      attachment: enclosure(p.attachment),
      likes: Number.isFinite(p.likes) ? p.likes : 0,
      comments: p.comments.filter((v) => v && typeof v.from === 'string' && typeof v.text === 'string'),
    }));
  c.mail = c.mail
    .filter(
      (m) =>
        dated(m) && typeof m.from === 'string' && typeof m.subject === 'string' && typeof m.body === 'string'
    )
    .map((m) => ({
      ...m,
      attachment: enclosure(m.attachment),
      reply: typeof m.reply === 'string' ? m.reply : undefined,
    }));
  c.appointments = c.appointments.filter(
    (a) =>
      dated(a) &&
      known(a.person) &&
      typeof a.title === 'string' &&
      typeof a.place === 'string' &&
      ['pending', 'accepted', 'declined', 'met', 'missed'].includes(a.status)
  );
  c.projects = DEFAULT_PROJECTS.map((def) => {
    const record = c.projects.find((x) => x.id === def.id);
    return record
      ? {
          ...def,
          progress: Math.min(100, Math.max(0, Number(record.progress) || 0)),
          assignee: record.assignee,
          status: ['active', 'delivered', 'declined'].includes(record.status) ? record.status : def.status,
        }
      : { ...def };
  });
  // No call is placed in the real world. Restore a pending ring; end previously connected calls.
  if (c.activeCall?.status !== 'ringing' || !c.calls.some((v) => v.id === c.activeCall?.id))
    c.activeCall = undefined;
  else c.activeCall = c.calls.find((v) => v.id === c.activeCall?.id && v.status === 'ringing');
  if (
    c.meeting &&
    (!known(c.meeting.person) || typeof c.meeting.text !== 'string' || typeof c.meeting.title !== 'string')
  )
    c.meeting = undefined;
  return c;
}

// Large photo data and long histories live in IndexedDB. Each save has its own
// alternating records, so an interrupted write leaves the last committed pointer intact.
let dbPromise: Promise<IDBDatabase> | undefined;
function database() {
  if (!dbPromise)
    dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('star-island-media', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('history');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  return dbPromise;
}
const pending = new Map<string, Promise<void>>();
async function vault(key: string, mode: 'get' | 'set' | 'delete', value?: unknown) {
  const db = await database();
  return new Promise<unknown>((resolve, reject) => {
    const tx = db.transaction('history', mode === 'get' ? 'readonly' : 'readwrite');
    const s = tx.objectStore('history');
    const req = mode === 'get' ? s.get(key) : mode === 'set' ? s.put(value, key) : s.delete(key);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
    tx.onerror = () => reject(tx.error);
  });
}
function ordered(key: string, run: () => Promise<void>) {
  const task = (pending.get(key) ?? Promise.resolve()).catch(() => {}).then(run);
  pending.set(key, task);
  const clear = () => {
    if (pending.get(key) === task) pending.delete(key);
  };
  task.then(clear, clear);
  return task;
}
export function writeGameRecord(key: string, raw: string) {
  if (raw.length < 100000 && !pending.has(key)) {
    localStorage.setItem(key, raw);
    return Promise.resolve();
  }
  return ordered(key, async () => {
    const record = JSON.parse(raw);
    const target = record.state ?? record.snapshot;
    const c: CommsState | undefined = target?.comms;
    if (!c || typeof indexedDB === 'undefined' || raw.length < 100000) {
      localStorage.setItem(key, raw);
      return;
    }
    let before: { mediaSlot?: number } = {};
    try {
      before = JSON.parse(localStorage.getItem(key) ?? '{}') ?? {};
    } catch {
      /* replace an unreadable record only on explicit save */
    }
    const pointer = before.mediaSlot === 1 ? 0 : 1;
    try {
      await vault(key + ':' + pointer, 'set', { messages: c.messages, photos: c.photos, posts: c.posts });
      record.mediaSlot = pointer;
      target.comms = summary(c);
      localStorage.setItem(key, JSON.stringify(record));
    } catch {
      localStorage.setItem(key, raw);
    }
  });
}
export function readGameRecord(key: string): string | null | Promise<string | null> {
  const raw = localStorage.getItem(key);
  if (!raw || !raw.includes('"mediaSlot":')) return raw;
  const record = JSON.parse(raw);
  if (record.mediaSlot !== 0 && record.mediaSlot !== 1) return raw;
  return vault(key + ':' + record.mediaSlot, 'get').then((data) => {
    if (!data) throw new Error('找不到该存档的照片与通讯记录');
    const target = record.state ?? record.snapshot;
    target.comms = { ...target.comms, ...data };
    delete record.mediaSlot;
    return JSON.stringify(record);
  });
}
export function removeGameRecord(key: string) {
  return ordered(key, async () => {
    localStorage.removeItem(key);
    if (typeof indexedDB !== 'undefined')
      await Promise.all([0, 1].map((i) => vault(key + ':' + i, 'delete'))).catch(() => {});
  });
}
function summary(c: CommsState) {
  return {
    ...c,
    photos: c.photos.filter((p) => !p.src.startsWith('data:')),
    messages: c.messages.slice(-24),
    posts: c.posts.slice(0, 5),
  };
}

// A failed read must never let a new campaign silently overwrite the previous one.
let warning: 'recovery' | 'damaged' | 'quota' | null = null;
const subscribers = new Set<() => void>();
function warn(value: typeof warning) {
  if (warning === value) return;
  warning = value;
  subscribers.forEach((fn) => fn());
}
export const saveWarning = () => warning;
export const watchSaveWarning = (fn: () => void) => {
  subscribers.add(fn);
  return () => {
    subscribers.delete(fn);
  };
};
export function resumeSaving() {
  warn(null);
}

function recover(key: string) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (raw?.state && Number.isFinite(raw.state.week) && Number.isFinite(raw.state.cashRmb)) {
      warn('recovery');
      return raw as StorageValue<GameState>;
    }
  } catch {
    /* unreadable JSON */
  }
  warn('damaged');
  return null;
}

// Only changed histories need a new IndexedDB transaction. When the world clock
// ticks or a draft changes, keep the last committed media pointer.
let media: { key: string; slot: number; history: CommsState } | undefined;
export const communicationStorage: PersistStorage<GameState> = {
  getItem(key) {
    try {
      const raw = readGameRecord(key);
      const decode = (value: string | null) =>
        value ? (JSON.parse(value) as StorageValue<GameState>) : null;
      return raw instanceof Promise ? raw.then(decode).catch(() => recover(key)) : decode(raw);
    } catch {
      return recover(key);
    }
  },
  async setItem(key, value) {
    if (warning === 'recovery' || warning === 'damaged') return;
    const c = value.state.comms;
    try {
      if (
        media?.key === key &&
        !pending.has(key) &&
        media.history.photos === c.photos &&
        media.history.messages === c.messages &&
        media.history.posts === c.posts
      ) {
        localStorage.setItem(
          key,
          JSON.stringify({ ...value, state: { ...value.state, comms: summary(c) }, mediaSlot: media.slot })
        );
      } else {
        media = undefined;
        const raw = JSON.stringify(value);
        await writeGameRecord(key, raw);
        if (raw.length >= 100000 && !pending.has(key)) {
          const slot = JSON.parse(localStorage.getItem(key) ?? 'null')?.mediaSlot;
          if (slot === 0 || slot === 1) media = { key, slot, history: c };
        }
      }
      if (warning === 'quota') warn(null);
    } catch {
      warn('quota');
    }
  },
  removeItem(key) {
    media = undefined;
    return removeGameRecord(key);
  },
};
