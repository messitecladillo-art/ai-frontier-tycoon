import { useState } from 'react';
import { Globe2, Heart, MessageCircle, PenLine, Send, Users, X } from 'lucide-react';
import { formatTime } from '@/engine/game/communications';
import type { Attachment, DeviceProps, Post } from '../types';
import { Avatar } from './Avatar';
import { Chat } from './Chat';
import { Contacts, Calls } from './People';
import { Calendar, Inbox } from './Organizer';
import { AttachPicker, display, Enclosure } from './Pieces';
import './stories.css';

function Update({ p, item }: { p: DeviceProps; item: Post }) {
  const { c, send, open } = p;
  const [comment, reply] = useState(false);
  const [text, set] = useState('');
  return (
    <article className="cv-post">
      <div className="cv-row">
        <button
          className="cv-row"
          disabled={item.from === 'me' || item.from === 'system'}
          onClick={() => open('contacts', item.from)}
        >
          <Avatar id={item.from} size={36} />
          <span>
            <strong className="cv-cut">{display(c, item.from)}</strong>
            <small>{formatTime(item.at)}</small>
          </span>
        </button>
        <span className="cv-time">{item.public ? <Globe2 size={16} /> : <Users size={16} />}</span>
      </div>
      <p>{item.text}</p>
      {item.attachment && <Enclosure p={p} item={item.attachment} />}
      <div className="cv-wrap">
        <button
          className={'cv-quiet' + (item.liked ? ' cv-coral' : '')}
          aria-label={item.liked ? '取消喜欢' : '喜欢'}
          aria-pressed={item.liked}
          onClick={() => send({ type: 'like', id: item.id })}
        >
          <Heart fill={item.liked ? 'currentColor' : 'none'} />
          {item.likes}
        </button>
        <button className="cv-quiet" aria-expanded={comment} onClick={() => reply(!comment)}>
          <MessageCircle />
          评论 {item.comments.length || ''}
        </button>
      </div>
      {!!item.comments.length && (
        <div className="cv-comments">
          {item.comments.map((v, i) => (
            <p key={i}>
              <strong>{display(c, v.from)}</strong>　{v.text}
            </p>
          ))}
        </div>
      )}
      {comment && (
        <form
          className="cv-row"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim()) {
              send({ type: 'comment', id: item.id, text: text.trim() });
              set('');
              reply(false);
            }
          }}
        >
          <input
            className="cv-grow"
            value={text}
            aria-label="评论正文"
            maxLength={120}
            placeholder="写下你的想法…"
            onChange={(e) => set(e.target.value)}
          />
          <button type="submit" aria-label="发布评论" className="cv-icon cv-dark" disabled={!text.trim()}>
            <Send />
          </button>
        </form>
      )}
    </article>
  );
}

function Feed(p: DeviceProps) {
  const { c, send, open } = p;
  const isPublic = p.app === 'forum';
  const key = 'feed-' + p.app;
  const text = c.drafts[key] ?? '';
  const [compose, set] = useState(!!text);
  const [attachment, attach] = useState<Attachment>();
  const posts = c.posts.filter((v) => v.public === isPublic).sort((a, b) => b.at - a.at);
  const visibility = isPublic ? '小镇公开' : '好友可见';
  return (
    <section className="cv-scroll">
      <div className="cv-feed">
        <div className="cv-tabs">
          <button aria-pressed={!isPublic} onClick={() => open('social')}>
            <Users />
            好友动态
          </button>
          <button aria-pressed={isPublic} onClick={() => open('forum')}>
            <Globe2 />
            星河广场
          </button>
        </div>
        <div className="cv-share">
          {!compose ? (
            <div className="cv-row">
              <Avatar id="me" size={31} />
              <button className="cv-prompt cv-grow" onClick={() => set(true)}>
                <PenLine />
                {text || (isPublic ? '和小镇分享新鲜事…' : '记录此刻，分享给朋友…')}
              </button>
            </div>
          ) : (
            <div className="cv-stack">
              <div className="cv-row">
                <strong className="cv-grow">{visibility}</strong>
                <button className="cv-icon" aria-label="收起草稿" onClick={() => set(false)}>
                  <X />
                </button>
              </div>
              <textarea
                rows={3}
                maxLength={280}
                placeholder="今天最想记住什么？"
                aria-label="动态正文"
                value={text}
                onChange={(e) => send({ type: 'draft', id: key, text: e.target.value })}
              />
              <AttachPicker p={p} value={attachment} set={attach} />
              <button
                className="cv-primary"
                disabled={!text.trim() && !attachment}
                onClick={() => {
                  send({ type: 'post', public: isPublic, text: text.trim(), attachment });
                  send({ type: 'draft', id: key, text: '' });
                  attach(undefined);
                  set(false);
                }}
              >
                <Send />
                发布 · {visibility}
              </button>
            </div>
          )}
        </div>
        {posts.map((item) => (
          <Update key={item.id} p={p} item={item} />
        ))}
        {!posts.length && <p className="cv-empty">还没有动态。留下一张今天的照片吧。</p>}
      </div>
    </section>
  );
}

export function Conversations(p: DeviceProps) {
  const View =
    p.app === 'contacts'
      ? Contacts
      : p.app === 'calls'
        ? Calls
        : p.app === 'calendar'
          ? Calendar
          : p.app === 'mail'
            ? Inbox
            : p.app === 'social' || p.app === 'forum'
              ? Feed
              : Chat;
  return (
    <div className={'cv-stories' + (p.c.prefs.largeText ? ' cv-large' : '')} data-app={p.app}>
      <View key={p.app} {...p} />
    </div>
  );
}
