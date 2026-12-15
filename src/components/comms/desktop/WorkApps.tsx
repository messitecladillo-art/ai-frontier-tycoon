import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BriefcaseBusiness,
  CalendarDays,
  ChartColumn,
  Check,
  ChevronRight,
  Cloud,
  Compass,
  FileText,
  FolderOpen,
  Landmark,
  Mail,
  MessageCircle,
  Newspaper,
  Phone,
  Search,
  Send,
  Video,
  UsersRound,
} from 'lucide-react';
import { CONTACTS, JOBS, contactName, formatTime } from '@/engine/game/communications';
import { withBase } from '@/engine/world/assetUrl';
import { previewWeeklyEconomics } from '@/engine/game/economyEngine';
import { pickWeeklyIndustryEvent } from '@/engine/game/industryEvents';
import { getActivePolicyShock, WORLD_EPOCHS } from '@/engine/game/virtualMarket';
import { CONTRACT_CATALOG } from '@/engine/game/scenarios';
import { ALL_COMPANIES } from '@/engine/game/worldData';
import type { DeviceProps, Project } from '../types';
import './work.css';

const money = (n: number) => '¥' + n.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
const statusLabel = { offer: '待回复', active: '进行中', delivered: '已交付', declined: '已婉拒' };
const apps = { projects: Projects, jobs: Jobs, files: Files, browser: Browser, bank: Bank, news: News };

export function WorkApps(p: DeviceProps) {
  if (!(p.app in apps)) return null;
  const Screen = apps[p.app as keyof typeof apps];
  return (
    <div className="sw-app">
      <main key={p.app + (p.thread ?? '')}>
        <Screen {...p} />
      </main>
    </div>
  );
}
function Heading({
  icon,
  title,
  note,
  back,
}: {
  icon: ReactNode;
  title: string;
  note: string;
  back?: () => void;
}) {
  return (
    <header>
      {back && (
        <button onClick={back} aria-label="上一级">
          <ArrowLeft size={16} />
        </button>
      )}
      <span>{icon}</span>
      <div>
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
    </header>
  );
}
function NoItems({ children }: { children: ReactNode }) {
  return <p className="sw-zero">{children}</p>;
}
function Directory({
  value,
  onChange,
  members,
}: {
  value: string;
  onChange: (id: string) => void;
  members?: string[];
}) {
  return (
    <select aria-label="选择联系人" value={value} onChange={(e) => onChange(e.target.value)}>
      {!value && <option value="">选择联系人</option>}
      {CONTACTS.filter((person) => !members || members.includes(person.id)).map((person) => (
        <option key={person.id} value={person.id}>
          {person.name} · {person.role}
        </option>
      ))}
    </select>
  );
}
function ProjectCard({ p, item }: { p: DeviceProps; item: Project }) {
  const { c, open, send } = p;
  const [declining, setDeclining] = useState(false);
  const action = (name: 'accept' | 'assign' | 'advance' | 'deliver' | 'decline', person?: string) =>
    send({ type: 'project', id: item.id, action: name, person });
  return (
    <article>
      <div className="sw-row">
        <span className={`sw-tag ${item.status}`}>{statusLabel[item.status]}</span>
        <strong>{money(item.reward)}</strong>
      </div>
      <h3>{item.title}</h3>
      <p>
        {contactName(c, item.client)} · {item.description}
      </p>
      {item.status === 'active' && (
        <>
          <div className="sw-meter">
            <span style={{ width: `${item.progress}%` }} />
          </div>
          <div className="sw-row">
            <small>交付进度 {item.progress}%</small>
            <small>{item.assignee ? '与' + contactName(c, item.assignee) + '协作' : '独自完成'}</small>
          </div>
          {item.progress < 100 &&
            (c.team.length > 0 ? (
              <Directory
                value={item.assignee ?? ''}
                onChange={(id) => action('assign', id)}
                members={c.team}
              />
            ) : (
              <button onClick={() => open('jobs', 'team')}>
                <UsersRound size={14} />
                招募协作者
              </button>
            ))}
        </>
      )}
      <div className="sw-actions">
        {item.status === 'offer' &&
          (declining ? (
            <>
              <button onClick={() => setDeclining(false)}>再想想</button>
              <button
                className="sw-danger"
                onClick={() => {
                  action('decline');
                  setDeclining(false);
                }}
              >
                确定婉拒
              </button>
            </>
          ) : (
            <>
              <button className="sw-go" onClick={() => action('accept')}>
                接受委托
              </button>
              <button onClick={() => setDeclining(true)}>婉拒</button>
            </>
          ))}
        {item.status === 'declined' && <button onClick={() => action('accept')}>重新接受</button>}
        {item.status === 'active' &&
          (item.progress < 100 ? (
            <button className="sw-go" disabled={p.gs.stamina < 8} onClick={() => action('advance')}>
              {p.gs.stamina < 8
                ? '精力不足，需 8 点'
                : item.assignee
                  ? '协作完成 · −8 精力'
                  : '推进项目 · −8 精力'}
            </button>
          ) : (
            <button className="sw-go" onClick={() => action('deliver')}>
              交付并收款
            </button>
          ))}
        <button onClick={() => open('files', item.id)}>
          <FileText size={14} />
          简报
        </button>
        <button onClick={() => open('chat', item.client)}>
          <MessageCircle size={14} />
          联系
        </button>
      </div>
    </article>
  );
}
function Projects(p: DeviceProps) {
  const { c, open, launch, thread } = p;
  const [tab, setTab] = useState('all');
  const focus = c.projects.find((x) => x.id === thread);
  const visible = focus ? [focus] : c.projects.filter((x) => tab === 'all' || x.status === tab);
  return (
    <>
      <Heading
        title="协作项目"
        icon={<FolderOpen />}
        note={`${c.team.length} 位伙伴 · ${c.projects.filter((x) => x.status === 'active').length} 项进行中`}
        back={focus ? () => open('projects') : undefined}
      />
      <nav>
        <button onClick={() => open('jobs', 'team')}>
          <UsersRound size={14} />
          我的团队
        </button>
        <button onClick={() => open('chat', 'studio')}>工作群</button>
        <button onClick={() => open('meeting', 'studio')}>
          <Video size={15} />
          视频会议
        </button>
        <button onClick={() => launch('workstation')}>
          商业订单 <ArrowUpRight size={14} />
        </button>
      </nav>
      {!focus && (
        <nav className="sw-tabs">
          {Object.entries({ all: '全部', ...statusLabel }).map(([key, name]) => (
            <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
              {name}
            </button>
          ))}
        </nav>
      )}
      <div className="sw-grid">
        {visible.map((item) => (
          <ProjectCard key={item.id} item={item} p={p} />
        ))}
      </div>
      {!visible.length && <NoItems>暂无这一类项目。新委托会抵达邮箱。</NoItems>}
    </>
  );
}
function Jobs({ c, gs, thread, send, open }: DeviceProps) {
  const [hire, setHire] = useState('');
  const team = thread === 'team';
  return (
    <>
      <Heading
        title="星河人才站"
        icon={<BriefcaseBusiness />}
        note={`已投递 ${c.applied.length} 份 · 合作团队 ${c.team.length} 人`}
      />
      <nav className="sw-tabs">
        <button aria-pressed={!team} onClick={() => open('jobs')}>
          找工作
        </button>
        <button aria-pressed={team} onClick={() => open('jobs', 'team')}>
          招募伙伴
        </button>
        <button onClick={() => open('projects')}>
          协作项目 <ChevronRight size={14} />
        </button>
      </nav>
      {team && <p>每位伙伴入组一次支付 ¥600，之后可分配项目，加快交付。</p>}
      <div className="sw-grid">
        {team
          ? CONTACTS.filter((person) => person.id !== 'mom').map((person) => {
              const hired = c.team.includes(person.id);
              return (
                <article key={person.id}>
                  <small>{person.role}</small>
                  <h3>{contactName(c, person.id)}</h3>
                  <p>{person.bio}</p>
                  <div className="sw-actions">
                    {hired ? (
                      <button onClick={() => open('projects')}>
                        <Check size={15} />
                        已加入 · 分配项目
                      </button>
                    ) : hire === person.id ? (
                      <>
                        <button onClick={() => setHire('')}>取消</button>
                        <button
                          className="sw-go"
                          disabled={gs.cashRmb < 600}
                          onClick={() => {
                            send({ type: 'hire', id: person.id });
                            setHire('');
                          }}
                        >
                          {gs.cashRmb >= 600 ? '确认支付 ¥600' : '余额不足'}
                        </button>
                      </>
                    ) : (
                      <button className="sw-go" onClick={() => setHire(person.id)}>
                        邀请加入
                      </button>
                    )}
                    <button onClick={() => open('chat', person.id)}>
                      <MessageCircle size={14} />
                      私聊
                    </button>
                  </div>
                </article>
              );
            })
          : JOBS.map((job) => (
              <article key={job.id}>
                <div className="sw-row">
                  <small>{job.company}</small>
                  <strong>{money(job.pay)}</strong>
                </div>
                <h3>{job.title}</h3>
                <p>{job.description}</p>
                <div className="sw-actions">
                  {c.applied.includes(job.id) ? (
                    <button className="sw-go" onClick={() => open('calendar', 'job-' + job.id)}>
                      <CalendarDays size={15} />
                      已投递 · 查看日程
                    </button>
                  ) : (
                    <button className="sw-go" onClick={() => send({ type: 'apply', id: job.id })}>
                      投递申请
                    </button>
                  )}
                  <button onClick={() => open('chat', job.person)}>联系{contactName(c, job.person)}</button>
                </div>
              </article>
            ))}
      </div>
    </>
  );
}
function Files({ c, gs, thread, open, launch, send }: DeviceProps) {
  const [to, setTo] = useState('');
  const [filter, setFilter] = useState('');
  const item = c.projects.find((x) => x.id === thread);
  const contract = CONTRACT_CATALOG.find((x) => x.id === thread && gs.activeContractIds.includes(x.id));
  const title = item?.title ?? contract?.title ?? '';
  const match = (text: string) => text.includes(filter.trim());
  const contracts = CONTRACT_CATALOG.filter((x) => gs.activeContractIds.includes(x.id) && match(x.title));
  const docs = c.projects.filter((x) => match(x.title)),
    photos = c.photos.filter((x) => match(x.title));
  return (
    <>
      <Heading
        title="星屿云盘"
        icon={<Cloud />}
        note={gs.companyName + ' · 设备共享'}
        back={title ? () => open('files') : undefined}
      />
      {title ? (
        <article>
          <small>{item ? '项目简报' : '履约合同'}</small>
          <h3>{title}</h3>
          <p>{(item ?? contract)?.description}</p>
          {item && (
            <>
              <p>
                {contactName(c, item.client)}　·　{statusLabel[item.status]}　·　{money(item.reward)}
              </p>
              <div className="sw-actions">
                <button className="sw-go" onClick={() => open('projects', item.id)}>
                  查看项目
                </button>
                <button onClick={() => open('chat', item.client)}>联系委托人</button>
              </div>
              <h4>通过星语分享简报</h4>
              <Directory value={to} onChange={setTo} />
              <button
                disabled={!to}
                onClick={() => {
                  send({
                    type: 'send',
                    thread: to,
                    topic: 'share',
                    tone: 'warm',
                    attachment: { kind: 'file', title: item.title + ' · 项目简报', id: item.id },
                  });
                  open('chat', to);
                }}
              >
                <Send size={14} />
                发送给{to ? contactName(c, to) : '联系人'}
              </button>
            </>
          )}
          {contract && (
            <>
              <p>
                {contract.clientName} · 合同周营收 {money(contract.weeklyRevenueRmb)}
              </p>
              <button className="sw-go" onClick={() => launch('workstation')}>
                管理商业订单
              </button>
            </>
          )}
        </article>
      ) : (
        <>
          <label className="sw-search">
            <Search size={17} />
            <input value={filter} placeholder="搜索文件和照片" onChange={(e) => setFilter(e.target.value)} />
          </label>
          {docs.length + contracts.length > 0 && <h4>简报与合同</h4>}
          <div className="sw-files">
            {[...docs, ...contracts].map((doc) => (
              <button key={doc.id} onClick={() => open('files', doc.id)}>
                <FileText size={20} />
                <span>
                  {doc.title}
                  <small>{'clientName' in doc ? doc.clientName : contactName(c, doc.client)}</small>
                </span>
                <ChevronRight size={15} />
              </button>
            ))}
          </div>
          {photos.length > 0 && <h4>照片</h4>}
          <div className="sw-photos">
            {photos.map((pic) => (
              <button key={pic.id} onClick={() => open('photos', pic.id)}>
                <img src={withBase(pic.src)} alt="" loading="lazy" />
                <span>{pic.title}</span>
              </button>
            ))}
          </div>
          {!docs.length && !contracts.length && !photos.length && <NoItems>没找到匹配的文件。</NoItems>}
        </>
      )}
    </>
  );
}
function Bank({ c, gs, send, open, launch }: DeviceProps) {
  const [person, setPerson] = useState(''),
    [amount, setAmount] = useState(''),
    [confirm, setConfirm] = useState(false);
  const [paid, setPaid] = useState('');
  const cash = Number(amount),
    valid = !!person && Number.isSafeInteger(cash) && cash > 0 && cash <= gs.cashRmb;
  const preview = previewWeeklyEconomics(gs);
  return (
    <>
      <Heading title="星河银行" icon={<Landmark />} note={gs.companyName + ' · 游戏账户'} />
      <section className="sw-balance">
        <small>可用余额</small>
        <b>{money(gs.cashRmb)}</b>
        <div className="sw-row">
          <span>本周预计净利润 {money(preview.netProfitRmb)}</span>
          <button onClick={() => launch('workstation')}>
            收支明细 <ArrowUpRight size={14} />
          </button>
        </div>
      </section>
      <h4>向游戏联系人转账</h4>
      <article>
        {confirm ? (
          <>
            <p>
              向 {contactName(c, person)} 转出 <strong>{money(cash)}</strong>，转账后余额{' '}
              {money(gs.cashRmb - cash)}。
            </p>
            <div className="sw-actions">
              <button onClick={() => setConfirm(false)}>取消</button>
              <button
                className="sw-go"
                disabled={!valid}
                onClick={() => {
                  send({ type: 'transfer', person, amount: cash });
                  setConfirm(false);
                  setAmount('');
                  setPaid(person);
                }}
              >
                确认转账
              </button>
            </div>
          </>
        ) : (
          <>
            <Directory
              value={person}
              onChange={(id) => {
                setPerson(id);
                setPaid('');
              }}
            />
            <div className="sw-row">
              <input
                type="number"
                inputMode="numeric"
                min="1"
                step="1"
                aria-label="转账金额"
                placeholder="输入整数金额"
                value={amount}
                onChange={(e) => {
                  setAmount(e.target.value);
                  setPaid('');
                }}
              />
              <button disabled={!valid} className="sw-go" onClick={() => setConfirm(true)}>
                下一步
              </button>
            </div>
            {amount && cash > gs.cashRmb && <p role="alert">可用余额不足。</p>}
            {paid && c.transfers.some((t) => t.person === paid) && (
              <button onClick={() => open('chat', paid)}>
                <MessageCircle size={14} />
                查看与{contactName(c, paid)}的对话
              </button>
            )}
          </>
        )}
      </article>
      <h4>转账记录</h4>
      {!c.transfers.length && <NoItems>还没有转账记录。</NoItems>}
      {c.transfers
        .slice()
        .sort((a, b) => b.at - a.at)
        .map((transfer, i) => (
          <div className="sw-entry" key={i}>
            <span>
              {contactName(c, transfer.person)}
              <small>{formatTime(transfer.at)}</small>
            </span>
            <strong>−{money(transfer.amount)}</strong>
          </div>
        ))}
      <h4>周结算</h4>
      {!gs.financialHistory.length && <NoItems>完成首次周结算后，净利润和余额会保存在这里。</NoItems>}
      {gs.financialHistory
        .slice()
        .reverse()
        .map((r) => (
          <details key={r.week}>
            <summary>
              第 {r.week} 周　净利 {money(r.netProfitRmb)}
            </summary>
            <p>
              收入 {money(r.revenueRmb + r.eventBonusRmb)} · 算力 {money(r.apiOrComputeCostRmb)} · 固定支出{' '}
              {money(r.fixedOpsCostRmb)} · 赔付 {money(r.hallucinationPenaltyRmb + r.oomPenaltyRmb)}
            </p>
            <p>结算余额 {money(r.cashAfterRmb)}</p>
          </details>
        ))}
    </>
  );
}
function Browser({ gs, thread, open, launch }: DeviceProps) {
  const [q, setQ] = useState('');
  const company = ALL_COMPANIES.find((x) => x.id === thread);
  const visible = ALL_COMPANIES.filter((x) =>
    [x.name, x.shortName, x.positioning, x.tributeLabel, x.npcName]
      .join(' ')
      .toLowerCase()
      .includes(q.trim().toLowerCase())
  );
  const asset = company ? gs.market.companies[company.id] : null;
  return (
    <>
      <Heading
        icon={<Compass />}
        title="星屿浏览器"
        note={company ? `isle://${company.id}` : '星河内网 · 企业与社区'}
        back={company ? () => open('browser') : undefined}
      />
      {company ? (
        <article>
          <small>{company.tributeLabel}</small>
          <h3>{company.name}</h3>
          <p>{company.positioning}</p>
          <p>{company.deepDiveHook}</p>
          {asset && (
            <p>
              {asset.ticker} · {money(asset.sharePriceRmb)} · 本周 {asset.weeklyChangePct}%
            </p>
          )}
          <div className="sw-actions">
            <button className="sw-go" onClick={() => launch(`scene:${company.id}`)}>
              前往拜访
            </button>
            <button onClick={() => launch('market')}>查看行情</button>
            <button onClick={() => launch('labs')}>实验台</button>
          </div>
        </article>
      ) : (
        <>
          <label className="sw-search">
            <Search size={17} />
            <input value={q} placeholder="搜索企业、人物或业务" onChange={(e) => setQ(e.target.value)} />
          </label>
          <nav>
            <button onClick={() => open('news')}>
              <Newspaper size={15} />
              星闻
            </button>
            <button onClick={() => open('forum')}>
              <UsersRound size={15} />
              星河广场
            </button>
            <button onClick={() => launch('bulletin')}>公告栏</button>
            <button onClick={() => launch('labs')}>实验室</button>
          </nav>
          <h4>企业站点</h4>
          <div className="sw-files">
            {visible.map((site) => (
              <button key={site.id} onClick={() => open('browser', site.id)}>
                <span className="sw-logo" style={{ backgroundColor: site.roofColor }}>
                  {site.shortName[0]}
                </span>
                <span>
                  {site.name}
                  <small>{site.positioning}</small>
                </span>
                <ChevronRight size={16} />
              </button>
            ))}
          </div>
          {!visible.length && <NoItems>没有搜到相关站点，试试其他关键词。</NoItems>}
        </>
      )}
    </>
  );
}
function News({ gs, open, launch, c, send }: DeviceProps) {
  const event = pickWeeklyIndustryEvent(gs.week);
  const epoch = WORLD_EPOCHS[gs.market.epochIndex] ?? WORLD_EPOCHS[0];
  const policy = getActivePolicyShock(gs.market);
  const news = gs.market.chronicle;
  return (
    <>
      <Heading icon={<Newspaper />} title="星闻" note={`星河镇 · 第 ${gs.week} 周 · ${epoch.title}`} />
      <article className="sw-cover">
        <small>{event?.tag ?? '本期焦点'}</small>
        <h3>{event?.headline ?? epoch.headline}</h3>
        <p>{event?.subline ?? epoch.lore}</p>
        <div className="sw-actions">
          <button onClick={() => launch('market')}>
            <ChartColumn size={15} />
            市场行情
          </button>
          <button onClick={() => open('forum')}>参与讨论</button>
        </div>
      </article>
      {policy && (
        <article>
          <small>区域政策 · {policy.tag}</small>
          <h3>{policy.headline}</h3>
          <p>{policy.detail}</p>
        </article>
      )}
      <h4>本周专栏</h4>
      <article>
        <h3>从小镇到行业</h3>
        <p>{epoch.supplyChainLesson}</p>
        <div className="sw-actions">
          <button onClick={() => open('browser')}>企业站点</button>
          <button onClick={() => open('chat', 'yao')}>
            <Mail size={14} />
            联系记者
          </button>
          <button
            onClick={() => {
              if (!c.activeCall) send({ type: 'call', person: 'yao', video: false });
              open('calls');
            }}
          >
            <Phone size={14} />
            {c.activeCall ? '返回通话' : '致电沈遥'}
          </button>
        </div>
      </article>
      {!!news.length && <h4>往期动态</h4>}
      {news.map((story, i) => (
        <details key={i}>
          <summary>
            第 {story.week} 周 · {story.headline}
          </summary>
          <p>{story.supplyChainTrace}</p>
        </details>
      ))}
    </>
  );
}
