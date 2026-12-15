import { describe, expect, it } from 'vitest';
import { useGameStore } from '@/store/gameStore';
import { createInitialGameState } from '@/engine/game/economyEngine';
import { communicationPatch } from '@/engine/game/communicationEvents';
import { commTime, JOBS } from '@/engine/game/communications';
import { getUnreadMailboxCount } from '@/engine/game/stardewLife';
import { sanitizeRestoredGameState } from '@/engine/game/saveSanitizer';
import { buildFullSnapshot } from '@/components/dashboard/SettingsSaveModal';
import type { GameState } from '@/engine/game/types';
import type { CommAction } from '@/components/comms/types';

function send(gs: GameState, action: CommAction): GameState {
  return { ...gs, ...communicationPatch(gs, action) };
}
function newGame() {
  return createInitialGameState('grad', true);
}
const state = useGameStore.getState;

describe('星屿 · 跨设备通讯', () => {
  it('keeps reading a letter separate from receiving its enclosed reward', () => {
    state().startRoute('grad');
    const cash = state().cashRmb;
    state().communicate({ type: 'readLetter', id: 'mail-mom-w1' });
    expect(getUnreadMailboxCount(state())).toBe(0);
    expect(state().cashRmb).toBe(cash);
    expect(state().claimMailboxLetter('mail-mom-w1').ok).toBe(true);
    expect(state().claimMailboxLetter('mail-mom-w1').ok).toBe(false);
    expect(state().cashRmb).toBe(cash + 500);
  });
  it('delivers scheduled replies through a real store tick and a sleep without double delivery', () => {
    state().startRoute('grad');
    state().finishCutscene();
    state().communicate({ type: 'send', thread: 'su', topic: 'chat', tone: 'warm' });
    expect(state().comms.pending).toHaveLength(1);
    state().tickClock(65);
    expect(state().comms.pending).toHaveLength(0);
    expect(state().comms.messages.filter((m) => m.from === 'su')).toHaveLength(1);
    state().communicate({ type: 'letter', at: 1440 + 510, text: '欢迎回家' });
    state().sleepInBedToAdvanceWeek();
    state().communicate({ type: 'sync' });
    expect(state().comms.mail.filter((m) => m.body === '欢迎回家')).toHaveLength(1);
    expect(state().comms.now).toBe(commTime(state()));
    expect(state().comms.calls.some((x) => x.person === 'mom' && x.status === 'missed')).toBe(true);
  });
  it('supports taking a call, declining with voicemail and do not disturb', () => {
    const s = newGame();
    const incoming = send(s, { type: 'wait', at: 731 });
    expect(incoming.comms.activeCall?.status).toBe('ringing');
    const answer = send(incoming, { type: 'answer' });
    expect(answer.comms.calls[0].status).toBe('answered');
    expect(send(answer, { type: 'hangup' }).comms.activeCall).toBeUndefined();
    const decline = send(incoming, { type: 'decline' });
    expect(decline.comms.messages.at(-1)?.text).toContain('留言');
    const muted = send(send(s, { type: 'prefs', patch: { dnd: true } }), { type: 'wait', at: 735 });
    expect(muted.comms.activeCall).toBeUndefined();
    expect(muted.comms.calls[0].status).toBe('missed');
    expect(s.comms.calls).toHaveLength(0);
  });
  it('requires the right meeting place and time, remembers a no-show only after acceptance', () => {
    const invited = send(newGame(), { type: 'appointment', id: 'coffee', action: 'accept' });
    const here = send(invited, { type: 'wait', at: 1020 });
    const meet: CommAction = { type: 'appointment', id: 'coffee', action: 'meet' };
    expect(send(here, meet).comms.meeting).toBeUndefined();
    const met = send({ ...here, currentScene: 'starlight_cafe' }, meet);
    expect(met.comms.meeting?.person).toBe('xia');
    expect(send(met, meet).comms.memories.xia).toHaveLength(1);
    expect(send(invited, { type: 'wait', at: 1081 }).comms.memories.xia[0]).toContain('失约');
    expect(send(newGame(), { type: 'wait', at: 1081 }).comms.memories.xia).toBeUndefined();
  });
  it('uses the goodbye choice to change both later messages and shared memories', () => {
    const invited = send(newGame(), { type: 'appointment', id: 'coffee', action: 'accept' });
    const here = send({ ...invited, currentScene: 'starlight_cafe' }, { type: 'wait', at: 1020 });
    const met = send(here, { type: 'appointment', id: 'coffee', action: 'meet' });
    const listen = send(met, { type: 'finishMeeting', choice: 'listen' });
    const share = send(met, { type: 'finishMeeting', choice: 'share' });
    expect(listen.comms.pending.at(-1)?.text).not.toBe(share.comms.pending.at(-1)?.text);
    const later = send(listen, { type: 'wait', at: 1056 });
    expect(later.comms.messages.at(-1)?.text).toContain('画');
    const memory = send(later, { type: 'send', topic: 'memory', tone: 'warm', thread: 'xia' });
    expect(memory.comms.messages.at(-1)?.text).toContain('听我慢慢说完');
  });
  it('uses in-game cash once for applications, collaboration, delivery and transfers', () => {
    let s = newGame();
    const initial = s.cashRmb;
    for (let i = 0; i < 2; i++) s = send(s, { type: 'hire', id: 'xia' });
    const id = 'orchard';
    s = send(s, { type: 'project', id, action: 'accept' });
    s = send(s, { type: 'project', id, action: 'assign', person: 'xia' });
    s = send(s, { type: 'project', id, action: 'advance' });
    for (let i = 0; i < 2; i++) s = send(s, { type: 'project', id, action: 'deliver' });
    for (const amount of [-10, 0, 0.01, Infinity, 100000000, 100])
      s = send(s, { type: 'transfer', person: 'mom', amount });
    expect(s.comms.transfers).toHaveLength(1);
    expect(s.cashRmb).toBe(initial + 2600 - 600 - 100);
    const job = JOBS[0];
    for (let i = 0; i < 2; i++) s = send(s, { type: 'apply', id: job.id });
    const a = s.comms.appointments.find((a) => a.id === 'job-' + job.id)!;
    s = send(s, { type: 'wait', at: a.at });
    for (let i = 0; i < 2; i++)
      s = send({ ...s, currentScene: a.place }, { type: 'appointment', id: a.id, action: 'meet' });
    expect(s.cashRmb).toBe(initial + 1900 + job.pay);
  });
  it('creates groups, logs minutes and permits just one vote per participant', () => {
    let s = send(newGame(), { type: 'group', name: '试映会', members: ['xia', 'mo', 'mo'] });
    const thread = s.comms.groups[0].id;
    s = send(s, { type: 'poll', thread, text: '几点开始', options: ['九点', '十点'] });
    const id = s.comms.messages.at(-1)!.id;
    for (const choice of [1, 1, 0]) s = send(s, { type: 'vote', id, choice });
    expect(s.comms.messages.at(-1)?.poll?.votes).toEqual([1, 2]);
    s = send(s, { type: 'minutes', thread, text: '十点见' });
    expect(s.comms.messages.at(-1)?.text).toBe('十点见');
  });
  it('can reply to mail, set read state independently, and get an interview from a public post', () => {
    let s = newGame();
    const id = s.comms.mail[0].id;
    s = send(s, { type: 'mailRead', id });
    expect(s.comms.projects[0].status).toBe('offer');
    s = send(s, { type: 'mailReply', id, text: '我想问问时间。' });
    expect(s.comms.mail[0].reply).toBeTruthy();
    s = send(s, { type: 'post', text: '今天去码头', public: true });
    s = send(s, { type: 'post', text: '第二张照片', public: true });
    expect(s.comms.appointments.filter((a) => a.id === 'interview')).toHaveLength(1);
  });
  it('round-trips a real exported snapshot without copying API keys or leaking into a fresh run', () => {
    state().startRoute('enterprise');
    state().finishCutscene();
    state().communicate({ type: 'notes', text: '明天还书' });
    state().communicate({ type: 'draft', id: 'draft', text: '你好' });
    state().communicate({
      type: 'send',
      topic: 'share',
      tone: 'warm',
      thread: 'mom',
      attachment: { id: 'west', title: '街道', kind: 'photo' },
    });
    const before = state();
    const snapshot = buildFullSnapshot({
      ...before,
      stack: {
        ...before.stack,
        liveApiCreds: { ...before.stack.liveApiCreds, apiKey: 'private-test-value' },
      },
    });
    expect(JSON.stringify(snapshot)).not.toContain('private-test-value');
    state().startRoute('grad');
    expect(state().comms.notes).toBe('');
    expect(state().importSaveState(JSON.parse(JSON.stringify(snapshot))).ok).toBe(true);
    expect(state().comms).toEqual(before.comms);
    expect(state().importSaveState({ week: 6, cashRmb: 123, claimedMailIds: ['mail-mom-w1'] }).ok).toBe(true);
    expect(state().comms.notes).toBe('');
    expect(state().comms.readLetters).toContain('mail-mom-w1');
    expect(state().comms.now).toBe(5 * 1440 + 510);
  });
  it('survives malformed sections and strips remote image references', () => {
    const s = newGame();
    const a = sanitizeRestoredGameState(
      { ...s, comms: { ...s.comms, photos: [{ ...s.comms.photos[0], src: 'https://invalid.invalid/x' }] } },
      s
    );
    expect(a.comms.photos).toEqual([]);
    expect(
      sanitizeRestoredGameState({ ...s, comms: { ...s.comms, messages: [null as never] } }, s).comms
        .messages[0].text
    ).toBeTruthy();
  });
  it('allows rebooking missed and declined trials without double payment', () => {
    let s = send(newGame(), { type: 'apply', id: 'sign' });
    const id = 'job-sign';
    const before = s.cashRmb;
    s = send(s, { type: 'wait', at: 671 });
    expect(s.comms.appointments.find((a) => a.id === id)?.status).toBe('missed');
    s = send(s, { type: 'appointment', id, action: 'reschedule', at: 700 });
    s = send(s, { type: 'appointment', id, action: 'decline' });
    s = send(s, { type: 'appointment', id, action: 'reschedule', at: 800 });
    s = send({ ...s, currentScene: 'starlight_cafe' }, { type: 'wait', at: 800 });
    s = send(s, { type: 'appointment', id, action: 'meet' });
    s = send(s, { type: 'appointment', id, action: 'meet' });
    expect(s.cashRmb).toBe(before + 850);
    expect(s.comms.appointments.filter((a) => a.id === id)).toHaveLength(1);
  });
  it('delivers paired night photos once and restores the old draft across time skips', () => {
    const before = send({ ...newGame(), week: 5, timeOfDayMinutes: 1189 }, { type: 'sync' });
    expect(before.comms.photos.some((p) => p.id === 'moon-west')).toBe(false);
    const after = send({ ...before, week: 6, timeOfDayMinutes: 975 }, { type: 'sync' });
    const restored = sanitizeRestoredGameState(JSON.parse(JSON.stringify(after)), newGame());
    const c = send(restored, { type: 'sync' }).comms;
    expect(c.photos.filter((p) => p.src.endsWith('.svg'))).toHaveLength(2);
    expect(c.messages.filter((m) => m.attachment?.id.startsWith('moon-'))).toHaveLength(2);
    expect(c.mail.filter((m) => m.subject.includes('草稿'))).toHaveLength(1);
  });
  it('turning on do not disturb during a ring leaves one voicemail', () => {
    const incoming = send(newGame(), { type: 'wait', at: 733 });
    const muted = send(incoming, { type: 'prefs', patch: { dnd: true } });
    expect(muted.comms.activeCall).toBeUndefined();
    expect(
      send(muted, { type: 'wait', at: 780 }).comms.messages.filter((m) => m.text.includes('语音留言'))
    ).toHaveLength(1);
  });
  it('runs ten game years in four daily intervals with monotone time and no duplicate ids', () => {
    let s = newGame();
    s = send(s, { type: 'letter', at: 119 * 1440 + 730, text: '十年后的自己' });
    for (let week = 1; week <= 120; week++)
      for (const timeOfDayMinutes of [510, 740, 1020, 1410]) {
        s = send({ ...s, week, timeOfDayMinutes }, { type: 'sync' });
        expect(s.comms.now).toBe(commTime(s));
      }
    const { messages, mail, calls } = s.comms;
    expect(mail.filter((m) => m.body === '十年后的自己')).toHaveLength(1);
    expect(new Set(messages.map((m) => m.id)).size).toBe(messages.length);
    expect(new Set(calls.map((m) => m.id)).size).toBe(calls.length);
    expect(messages.length).toBeGreaterThan(200);
    expect(JSON.stringify(s.comms).length).toBeLessThan(300000);
  });
});
