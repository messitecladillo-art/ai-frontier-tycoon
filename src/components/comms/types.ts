import type { ReactNode } from 'react';
import type { GameState, WorldSceneId } from '@/engine/game/types';

export type Device = 'phone' | 'desktop' | 'watch' | 'tablet';
export type AppId =
  | 'lock'
  | 'home'
  | 'chat'
  | 'contacts'
  | 'calls'
  | 'mail'
  | 'calendar'
  | 'social'
  | 'forum'
  | 'jobs'
  | 'projects'
  | 'files'
  | 'browser'
  | 'photos'
  | 'bank'
  | 'news'
  | 'notes'
  | 'settings'
  | 'meeting';
export type LaunchTarget =
  | `scene:${WorldSceneId}`
  | 'market'
  | 'workstation'
  | 'cooling'
  | 'map'
  | 'labs'
  | 'tutor'
  | 'camera'
  | 'album'
  | 'mailbox'
  | 'bulletin'
  | 'codex'
  | 'passport'
  | 'music';
export interface Contact {
  id: string;
  name: string;
  role: string;
  bio: string;
  color: string;
  birthday: string;
  place: WorldSceneId;
  greeting: string;
  voice: number;
}
export type Topic = 'chat' | 'invite' | 'help' | 'work' | 'memory' | 'apology' | 'thanks' | 'share';
export type Tone = 'warm' | 'direct' | 'playful';
export interface Attachment {
  kind: 'photo' | 'location' | 'song' | 'file';
  title: string;
  id: string;
}
export interface Message {
  id: string;
  thread: string;
  from: string;
  text: string;
  at: number;
  read: boolean;
  attachment?: Attachment;
  poll?: { options: string[]; votes: number[]; choice?: number };
}
export interface Group {
  id: string;
  name: string;
  members: string[];
}
export interface Call {
  id: string;
  person: string;
  at: number;
  video: boolean;
  status: 'missed' | 'answered' | 'outgoing' | 'declined' | 'ringing';
  text: string;
  scamDefense?: 'pending' | 'passphrase' | 'video_check' | 'trapped';
}
export interface Appointment {
  id: string;
  person: string;
  title: string;
  at: number;
  place: WorldSceneId;
  status: 'pending' | 'accepted' | 'declined' | 'met' | 'missed';
}
export interface Mail {
  id: string;
  from: string;
  subject: string;
  body: string;
  at: number;
  read: boolean;
  project?: string;
  reply?: string;
  attachment?: Attachment;
}
export interface Post {
  id: string;
  from: string;
  at: number;
  text: string;
  public: boolean;
  liked: boolean;
  likes: number;
  comments: { from: string; text: string }[];
  attachment?: Attachment;
}
export interface Photo {
  id: string;
  title: string;
  at: number;
  src: string;
  scene: WorldSceneId;
}
export interface Project {
  id: string;
  title: string;
  client: string;
  description: string;
  reward: number;
  progress: number;
  assignee?: string;
  status: 'offer' | 'active' | 'delivered' | 'declined';
}
export interface Prefs {
  wallpaper: string;
  dnd: boolean;
  silent: boolean;
  ringtone: string;
  largeText: boolean;
  order: string[];
  folders: Record<string, string[]>;
  muted: string[];
  ringtones: Record<string, string>;
  desktopWallpaper: string;
  office: boolean;
}
export interface CommsState {
  version: 1;
  now: number;
  seq: number;
  messages: Message[];
  groups: Group[];
  calls: Call[];
  appointments: Appointment[];
  mail: Mail[];
  posts: Post[];
  photos: Photo[];
  projects: Project[];
  applied: string[];
  team: string[];
  transfers: { person: string; amount: number; at: number }[];
  prefs: Prefs;
  notes: string;
  aliases: Record<string, string>;
  memories: Record<string, string[]>;
  flags: string[];
  readLetters: string[];
  pending: { id: string; at: number; thread: string; from: string; text: string; attachment?: Attachment }[];
  activeCall?: Call;
  drafts: Record<string, string>;
  archiveId: string;
  archiveCount: number;
  scheduledLetters: { id: string; at: number; text: string }[];
  meeting?: { person: string; title: string; text: string; place: WorldSceneId; id: string };
}
export type CommAction =
  | { type: 'minutes'; thread: string; text: string }
  | { type: 'prefs'; patch: Partial<Prefs> }
  | { type: 'notes'; text: string }
  | { type: 'alias'; person: string; name: string }
  | { type: 'read'; thread: string }
  | {
      type: 'send';
      thread: string;
      topic: Topic;
      tone: Tone;
      attachment?: Attachment;
      place?: WorldSceneId;
      at?: number;
    }
  | { type: 'group'; name: string; members: string[] }
  | { type: 'members'; id: string; members: string[] }
  | { type: 'poll'; thread: string; text: string; options: string[] }
  | { type: 'vote'; id: string; choice: number }
  | { type: 'call'; person: string; video: boolean }
  | { type: 'answer' }
  | { type: 'decline' }
  | { type: 'hangup' }
  | { type: 'scamAction'; choice: 'passphrase' | 'video_check' | 'transfer' }
  | { type: 'triggerScamCall' }
  | { type: 'appointment'; id: string; action: 'accept' | 'decline' | 'reschedule' | 'meet'; at?: number }
  | { type: 'mailRead'; id: string }
  | { type: 'mailReply'; id: string; text: string }
  | { type: 'post'; text: string; public: boolean; attachment?: Attachment }
  | { type: 'like'; id: string }
  | { type: 'comment'; id: string; text: string }
  | { type: 'apply'; id: string }
  | { type: 'hire'; id: string }
  | { type: 'transfer'; person: string; amount: number }
  | {
      type: 'project';
      id: string;
      action: 'accept' | 'advance' | 'deliver' | 'assign' | 'decline';
      person?: string;
    }
  | { type: 'photo'; photo: Photo }
  | { type: 'draft'; id: string; text: string }
  | { type: 'readLetter'; id: string }
  | { type: 'wait'; at: number }
  | { type: 'sync' }
  | { type: 'finishMeeting'; choice?: 'listen' | 'share' }
  | { type: 'letter'; text: string; at: number };
export interface DeviceProps {
  station?: 'fixed' | 'public';
  gs: GameState;
  c: CommsState;
  device: Device;
  app: AppId;
  thread?: string;
  open: (app: AppId, thread?: string) => void;
  switchDevice: (device: Device, app?: AppId, thread?: string) => void;
  close: () => void;
  send: (action: CommAction) => void;
  launch: (target: LaunchTarget) => void;
  children?: ReactNode;
}
