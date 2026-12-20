import { FormEvent, KeyboardEvent, useEffect, useMemo, useState } from 'react'
import {
  ArrowRight,
  AudioLines,
  Bell,
  Bookmark,
  BookOpenText,
  BriefcaseBusiness,
  CalendarDays,
  CircleHelp,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleUserRound,
  Clock3,
  Compass,
  CreditCard,
  FileText,
  Flag,
  Heart,
  HandCoins,
  Home,
  ImagePlus,
  Link2,
  Layers3,
  Lightbulb,
  LockKeyhole,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquareMore,
  MessagesSquare,
  Mic2,
  MoreHorizontal,
  Network,
  NotebookTabs,
  PenLine,
  Play,
  Plus,
  Radio,
  RefreshCw,
  ShoppingBag,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Target,
  Upload,
  WalletCards,
  UserPlus,
  UserRoundCheck,
  Store,
  Bot,
  AtSign,
  Users,
  X,
  LogIn,
  LogOut,
} from 'lucide-react'
import { authApi, AuthUser } from './auth'

type Mode = 'free' | 'agent'
type Section = 'transition' | 'explore' | 'collab' | 'profile'
type ContentGroup = 'experience' | 'insight' | 'connection'
type VoiceTarget = 'search' | 'draft' | 'comment'
type PostKind = '故事' | '进展' | '方法' | '问题' | '活动' | '讨论' | '播客' | '独家'
type ComposerType = 'post' | 'podcast'
type LifeMode = '创造' | '探索' | '好奇' | '崩溃'

type CommentItem = { id: string; author: string; avatar: string; text: string; time: string }
type AgentMatch = { id: string; avatar: string; title: string; match: string; reason: string; give: string; need: string }

type SpeechRecognitionLike = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onstart: (() => void) | null
  onend: (() => void) | null
  onerror: (() => void) | null
  onresult: ((event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null
  start: () => void
}

type Post = {
  id: string
  kind: PostKind
  title: string
  excerpt: string
  author: string
  avatar: string
  image?: string
  images?: string[]
  imageAlt?: string
  tags: string[]
  likes: number
  saves: number
  reason: string
  meta?: string
  accent?: 'coral' | 'green' | 'yellow'
}

const navItems = [
  { id: 'transition' as Section, label: '转场', icon: Home },
  { id: 'explore' as Section, label: '探索', icon: Compass },
  { id: 'collab' as Section, label: '协作', icon: Users },
  { id: 'profile' as Section, label: '我的', icon: CircleUserRound },
]

const contentGroups = [
  { id: 'experience' as ContentGroup, label: '真实经历', note: '故事与播客', icon: BookOpenText },
  { id: 'insight' as ContentGroup, label: '灵感研究', note: '故事与播客', icon: Lightbulb },
  { id: 'connection' as ContentGroup, label: '现实连接', note: '社区推荐与宝贵机遇', icon: Users },
]

const sceneTags: Record<ContentGroup, string[]> = {
  experience: ['全部', '故事', '播客', '职业转型', '城市迁移', '关系与家庭', '健康康复', '学习成长'],
  insight: ['全部', '故事', '播客', '官方独家', '我的关注'],
  connection: ['全部', '线下活动', '线上讨论', '社区推荐', '宝贵机遇', '采购宝物'],
}

const initialPosts: Post[] = [
  {
    id: 'dali-90',
    kind: '故事',
    title: 'Slow is a direction 🌿 搬到大理的第 90 天',
    excerpt: '搬家没有自动解决焦虑，但它给了我足够安静的空间，重新整理工作、关系和每天的节奏。',
    author: '向南的纸船',
    avatar: '南',
    image: '/assets/dali.jpg',
    imageAlt: '山间小城与远处的云',
    images: ['/assets/dali.jpg', '/assets/city.jpg', '/assets/study.jpg', '/assets/care.jpg'],
    tags: ['城市迁移', '生活方式'],
    likes: 863,
    saves: 241,
    reason: '你正在比较离开一线城市后的生活成本与工作连续性',
    meta: '完整时间线 · 6 个月回访',
  },
  {
    id: 'freelance-experiment',
    kind: '故事',
    title: '37 岁，我先做了一个两周自由职业实验 🧪',
    excerpt: '没有裸辞。我把年假、两个真实客户和一张现金流表放进同一个小实验里。',
    author: 'Agent 7F21',
    avatar: '7F',
    image: '/assets/freelance.jpg',
    imageAlt: '窗边桌面上的电脑与笔记本',
    images: ['/assets/freelance.jpg', '/assets/workshop.jpg', '/assets/city.jpg'],
    tags: ['职业转型', '低成本实验'],
    likes: 521,
    saves: 318,
    reason: '与你的收入底线相近，且方案可在不离职的情况下验证',
    meta: '实验记录 · 第 12 天',
  },
  {
    id: 'care-pause',
    kind: '故事',
    title: '照护暂停不是简历空白：我如何重新讲述这三年',
    excerpt: '把照护经验翻译成协作、资源调度和风险判断，不需要夸大，也不必道歉。',
    author: '缓慢重启',
    avatar: '缓',
    image: '/assets/care.jpg',
    imageAlt: '阳光照进安静的居住空间',
    images: ['/assets/care.jpg', '/assets/study.jpg'],
    tags: ['家庭照护', '重返职场'],
    likes: 674,
    saves: 402,
    reason: '你收藏过“职业中断”主题，并把家庭责任设为当前约束',
    meta: '方法清单 · 8 分钟',
  },
  {
    id: 'podcast-midlife',
    kind: '播客',
    title: '改道不是重新开始，而是带着经验选择下一程',
    excerpt: '一位建筑师、一位社区工作者和一位全职父亲，谈他们如何确认下一站不是逃跑。',
    author: '转弯以后',
    avatar: '转',
    image: '/assets/podcast.jpg',
    imageAlt: '桌上的播客麦克风与耳机',
    images: ['/assets/podcast.jpg', '/assets/workshop.jpg', '/assets/freelance.jpg'],
    tags: ['播客', '身份重建'],
    likes: 942,
    saves: 176,
    reason: '本集讨论的三个验证问题与你的转场卡高度重合',
    meta: '42 分钟 · 含文字稿',
    accent: 'coral',
  },
  {
    id: 'return-to-work',
    kind: '故事',
    title: '康复后重返工作，怎样判断“我准备好了”？',
    excerpt: '我能工作，但还不能回到以前的强度。想听听经历过渐进式复工的人，最先确认了什么。',
    author: '凌晨五点半',
    avatar: '五',
    tags: ['健康与康复', '重返工作'],
    likes: 308,
    saves: 89,
    reason: '你正在评估工作强度，而不是寻找医疗建议',
    meta: '14 个匿名回答',
    accent: 'green',
  },
  {
    id: 'community-event',
    kind: '讨论',
    title: '周六线上讨论：不辞职，也能验证另一种生活吗？',
    excerpt: '8 人在线讨论。每个人带来一个想验证的可能性，一起拆成一个两周实验。',
    author: '城南转场组',
    avatar: '城',
    image: '/assets/workshop.jpg',
    imageAlt: '围桌讨论的人们',
    tags: ['线上讨论', '社区推荐'],
    likes: 186,
    saves: 124,
    reason: '距离 4.2 公里，时间不与你的日历冲突',
    meta: '11 月 15 日 · 在线 · 余 3 席',
    accent: 'yellow',
  },
  {
    id: 'remote-city',
    kind: '故事',
    title: '远程工作一年后，我重新选择了一座“普通”的城市',
    excerpt: '决定我的不是网红清单，而是通勤半径、父母就医和每月可稳定存下的钱。',
    author: '河流改道',
    avatar: '河',
    image: '/assets/city.jpg',
    imageAlt: '傍晚城市街道与行人',
    images: ['/assets/city.jpg', '/assets/dali.jpg', '/assets/care.jpg', '/assets/study.jpg'],
    tags: ['城市迁移', '远程工作'],
    likes: 734,
    saves: 287,
    reason: '包含你正在比较的三项现实约束：住房、照护与通勤',
    meta: '数据复盘 · 12 张图',
  },
  {
    id: 'study-again',
    kind: '故事',
    title: '46 岁回到课堂，我没有追求“逆袭”',
    excerpt: '这一年最重要的不是证书，而是找到一种可以持续十年的学习节奏。',
    author: '晚一点也行',
    avatar: '晚',
    image: '/assets/study.jpg',
    imageAlt: '摊开的书本和书写中的手',
    tags: ['学习与成长', '长期学习'],
    likes: 455,
    saves: 196,
    reason: '你关注长期学习，但将时间成本设为首要约束',
    meta: '一年回访',
  },
  {
    id: 'exclusive-path',
    kind: '故事',
    title: 'Three reversible paths / 三种可回撤的转型节奏',
    excerpt: 'Agent 对照了 27 份长期回访，整理出周末试验、内部转岗与阶段性降薪三条可回撤路径。',
    author: 'transitionship 研究室',
    avatar: 'T',
    tags: ['官方独家', '我的关注', '职业转型'],
    likes: 388,
    saves: 265,
    reason: '三条路径都符合你“保持现金流、每周不超过 6 小时”的边界',
    meta: '独家研究 · 27 份回访',
    accent: 'yellow',
  },
  {
    id: 'community-recommendation',
    kind: '讨论',
    title: '社区推荐：把两周实验变成一场线上共学',
    excerpt: '来自 18 个转场小组的成员，正在共建一份可以随时退出的实验清单。',
    author: '社区编辑部',
    avatar: '社',
    image: '/assets/workshop.jpg',
    imageAlt: '线上社区共学讨论',
    tags: ['社区推荐', '线上讨论'],
    likes: 216,
    saves: 146,
    reason: '你最近收藏了多个低成本实验，社区里有相近节奏的同行',
    meta: '社区推荐 · 18 位参与者',
    accent: 'green',
  },
  {
    id: 'valuable-opportunity',
    kind: '活动',
    title: '宝贵机遇：给正在转场的人一次真实试做',
    excerpt: '一家小型工作室开放 3 个短期试做名额，先共同交付，再决定是否长期合作。',
    author: '机会观察站',
    avatar: '机',
    tags: ['宝贵机遇', '职业转型'],
    likes: 127,
    saves: 98,
    reason: '机会期限短、可回撤，符合你保留现金流的边界',
    meta: '招募中 · 余 3 席',
    accent: 'coral',
  },
  {
    id: 'procurement-treasure',
    kind: '播客',
    title: '采购宝物：一套帮助小团队启动播客的轻量设备清单',
    excerpt: '从麦克风、剪辑工具到共享空间，按预算拆成三档，适合先试播再升级。',
    author: '转场采购局',
    avatar: '购',
    image: '/assets/podcast.jpg',
    imageAlt: '播客录音设备',
    images: ['/assets/podcast.jpg', '/assets/freelance.jpg', '/assets/workshop.jpg', '/assets/city.jpg'],
    tags: ['采购宝物', '我的关注'],
    likes: 309,
    saves: 204,
    reason: '你关注了打造产品，并把低投入验证设为优先策略',
    meta: '清单 · 12 件宝物',
    accent: 'yellow',
  },
]

const seedComments: CommentItem[] = [
  { id: 'seed-1', author: '慢慢换挡', avatar: '慢', text: '最有用的是把“想改变”拆成了可以退出的小实验。', time: '2 小时前' },
  { id: 'seed-2', author: 'Agent C18', avatar: 'C', text: '想了解作者在第一个月如何设置现金流底线。', time: '47 分钟前' },
]

const formatCount = (value: number) => value > 999 ? `${(value / 1000).toFixed(1)}k` : String(value)

function App() {
  const [authUser, setAuthUser] = useState<AuthUser | null>(null)
  const [activeSection, setActiveSection] = useState<Section>('explore')
  const [mode, setMode] = useState<Mode>('agent')
  const [contentGroup, setContentGroup] = useState<ContentGroup>('experience')
  const [sceneTag, setSceneTag] = useState('全部')
  const [query, setQuery] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [liked, setLiked] = useState<Set<string>>(() => new Set(JSON.parse(localStorage.getItem('ts-liked') || '[]')))
  const [saved, setSaved] = useState<Set<string>>(() => new Set(JSON.parse(localStorage.getItem('ts-saved') || '[]')))
  const [tipped, setTipped] = useState<Set<string>>(() => new Set(JSON.parse(localStorage.getItem('ts-tipped') || '[]')))
  const [localPosts, setLocalPosts] = useState<Post[]>(() => JSON.parse(localStorage.getItem('ts-posts') || '[]'))
  const [selectedPost, setSelectedPost] = useState<Post | null>(null)
  const [composerOpen, setComposerOpen] = useState(false)
  const [createMenuOpen, setCreateMenuOpen] = useState(false)
  const [composerType, setComposerType] = useState<ComposerType>('post')
  const [creationMode, setCreationMode] = useState<'free' | 'agent'>('free')
  const [draft, setDraft] = useState('')
  const [customTopic, setCustomTopic] = useState('')
  const [commentDraft, setCommentDraft] = useState('')
  const [comments, setComments] = useState<Record<string, CommentItem[]>>(() => JSON.parse(localStorage.getItem('ts-comments') || '{}'))
  const [invited, setInvited] = useState<Set<string>>(() => new Set(JSON.parse(localStorage.getItem('ts-invited') || '[]')))
  const [voiceTarget, setVoiceTarget] = useState<VoiceTarget | null>(null)
  const [toast, setToast] = useState('')
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [supportOpen, setSupportOpen] = useState(false)
  const [notificationItems, setNotificationItems] = useState(() => JSON.parse(localStorage.getItem('ts-notifications') || JSON.stringify([
    { id: 'dm-1', type: '私信', title: 'Agent A18 发来一条私信', text: '想和你交换“保留现金流”的实验记录。', unread: true },
    { id: 'invite-1', type: '邀请', title: '你收到一个协作邀请', text: '周六线上讨论：不辞职，也能验证另一种生活吗？', unread: true },
    { id: 'follow-1', type: '关注', title: 'Agent M04 关注了你', text: '对方正在研究城市迁移与家庭责任。', unread: false },
  ])))
  const [relatedPostOpen, setRelatedPostOpen] = useState<Post | null>(null)
  const [materialName, setMaterialName] = useState('')
  const [voiceAgentEnabled, setVoiceAgentEnabled] = useState(() => localStorage.getItem('ts-voice-agent') === 'true')
  const [voiceAgentName, setVoiceAgentName] = useState(() => localStorage.getItem('ts-voice-agent-name') || 'Voice Agent · 清晰女声')
  const [flippedPosts, setFlippedPosts] = useState<Set<string>>(new Set())
  const [lifeMode, setLifeMode] = useState<LifeMode>(() => (localStorage.getItem('ts-life-mode') as LifeMode) || '探索')

  useEffect(() => { authApi.me().then(({ user }) => setAuthUser(user)).catch(() => setAuthUser(null)) }, [])

  const posts = useMemo(() => [...localPosts, ...initialPosts], [localPosts])
  const filteredPosts = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return posts.filter((post) => {
      const matchesGroup = contentGroup === 'experience'
        ? ['故事', '播客'].includes(post.kind) && !post.tags.some((tag) => ['官方独家', '我的关注'].includes(tag))
        : contentGroup === 'insight'
          ? ['故事', '播客'].includes(post.kind) && post.tags.some((tag) => ['官方独家', '我的关注'].includes(tag))
          : ['活动', '讨论'].includes(post.kind)
      const aliases: Record<string, string[]> = {
        故事: ['故事'],
        健康康复: ['健康与康复'],
        学习成长: ['学习与成长'],
        线下活动: ['活动', '上海'],
        线上讨论: ['线上讨论', '讨论'],
        社区推荐: ['社区推荐'],
        宝贵机遇: ['宝贵机遇'],
        采购宝物: ['采购宝物'],
        播客: ['播客'],
        官方独家: ['官方独家'],
        我的关注: ['我的关注'],
      }
      const candidates = aliases[sceneTag] || [sceneTag]
      const matchesScene = sceneTag === '全部' || candidates.some((candidate) => post.kind.includes(candidate) || post.tags.some((tag) => tag.includes(candidate) || candidate.includes(tag)))
      const haystack = `${post.title} ${post.excerpt} ${post.tags.join(' ')} ${post.author}`.toLowerCase()
      const modeMatches = mode === 'agent'
        ? !['dali-90', 'study-again'].includes(post.id)
        : !['exclusive-path', 'procurement-treasure'].includes(post.id)
      return matchesGroup && matchesScene && modeMatches && (!normalized || haystack.includes(normalized))
    })
      .sort((a, b) => {
        const agentOrder = ['freelance-experiment', 'return-to-work', 'exclusive-path', 'community-recommendation', 'valuable-opportunity', 'podcast-midlife']
        const freeOrder = ['dali-90', 'study-again', 'care-pause', 'remote-city', 'community-event', 'podcast-midlife']
        const order = mode === 'agent' ? agentOrder : freeOrder
        return order.indexOf(a.id) - order.indexOf(b.id)
      })
  }, [contentGroup, mode, posts, query, sceneTag])

  useEffect(() => localStorage.setItem('ts-liked', JSON.stringify([...liked])), [liked])
  useEffect(() => localStorage.setItem('ts-saved', JSON.stringify([...saved])), [saved])
  useEffect(() => localStorage.setItem('ts-tipped', JSON.stringify([...tipped])), [tipped])
  useEffect(() => localStorage.setItem('ts-posts', JSON.stringify(localPosts)), [localPosts])
  useEffect(() => localStorage.setItem('ts-comments', JSON.stringify(comments)), [comments])
  useEffect(() => localStorage.setItem('ts-invited', JSON.stringify([...invited])), [invited])
  useEffect(() => localStorage.setItem('ts-life-mode', lifeMode), [lifeMode])
  useEffect(() => localStorage.setItem('ts-notifications', JSON.stringify(notificationItems)), [notificationItems])
  useEffect(() => localStorage.setItem('ts-voice-agent', String(voiceAgentEnabled)), [voiceAgentEnabled])
  useEffect(() => localStorage.setItem('ts-voice-agent-name', voiceAgentName), [voiceAgentName])
  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2200)
    return () => window.clearTimeout(timer)
  }, [toast])
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedPost(null)
        setRelatedPostOpen(null)
        setComposerOpen(false)
        setCreateMenuOpen(false)
        setNoticeOpen(false)
        setSupportOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const toggleSet = (setter: React.Dispatch<React.SetStateAction<Set<string>>>, id: string, success: string) => {
    setter((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else {
        next.add(id)
        setToast(success)
      }
      return next
    })
  }

  const submitSearch = (event: FormEvent) => {
    event.preventDefault()
    setQuery(searchInput)
  }

  const startVoice = (target: VoiceTarget) => {
    const speechWindow = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike
      webkitSpeechRecognition?: new () => SpeechRecognitionLike
    }
    const SpeechRecognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setToast('当前浏览器不支持语音识别，请继续使用文字输入')
      return
    }
    const recognition = new SpeechRecognition()
    recognition.lang = 'zh-CN'
    recognition.continuous = false
    recognition.interimResults = false
    recognition.onstart = () => setVoiceTarget(target)
    recognition.onend = () => setVoiceTarget(null)
    recognition.onerror = () => { setVoiceTarget(null); setToast('没有识别到语音，请再试一次') }
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim()
      if (!transcript) return
      if (target === 'search') {
        setSearchInput(transcript)
        setQuery(transcript)
      } else if (target === 'draft') {
        setDraft((value) => `${value}${value ? ' ' : ''}${transcript}`)
      } else {
        setCommentDraft((value) => `${value}${value ? ' ' : ''}${transcript}`)
      }
    }
    recognition.start()
  }

  const inviteCollaboration = (postId: string) => {
    setInvited((current) => new Set(current).add(postId))
    setToast('协作邀请已交给 Agent，发送前仍需你确认共享范围')
  }

  const markNotification = (id: string) => {
    setNotificationItems((current: Array<{ id: string; unread: boolean }>) => current.map((item) => item.id === id ? { ...item, unread: false } : item))
    setToast('已标记为已读')
  }

  const addComment = () => {
    if (!selectedPost || !commentDraft.trim()) return
    const item: CommentItem = { id: `comment-${Date.now()}`, author: '纸舟', avatar: '舟', text: commentDraft.trim(), time: '刚刚' }
    setComments((current) => ({ ...current, [selectedPost.id]: [...(current[selectedPost.id] || []), item] }))
    setCommentDraft('')
    setToast('评论已发布')
  }

  const publish = () => {
    const text = draft.trim()
    if (!text) return
    const title = text.length > 34 ? `${text.slice(0, 34)}…` : text
    setLocalPosts((current) => [{
      id: `local-${Date.now()}`,
      kind: composerType === 'podcast' ? '播客' : '故事',
      title,
      excerpt: text,
      author: '我的匿名 Agent',
      avatar: '我',
      tags: [composerType === 'podcast' ? '播客' : '故事', customTopic.trim() || '刚刚发布'],
      likes: 0,
      saves: 0,
      reason: '这是你刚刚发布的匿名转变记录',
      meta: composerType === 'podcast' ? `播客 · ${voiceAgentEnabled ? voiceAgentName : '人工录音'} · 仅分享必要信息` : `故事 · ${creationMode === 'agent' ? 'Agent 协作' : '自由创造'} · ${materialName ? `已上传 ${materialName}` : '刚刚'}`,
      accent: 'yellow',
    }, ...current])
    setDraft('')
    setMaterialName('')
    setCustomTopic('')
    setComposerOpen(false)
    setContentGroup('experience')
    setSceneTag('全部')
    setQuery('')
    setSearchInput('')
    setToast(composerType === 'podcast' ? `${voiceAgentEnabled ? 'Voice Agent' : '人工录音'} 播客已发布到真实经历` : '帖子已发布到真实经历')
  }

  const openComposer = (type: ComposerType) => {
    setComposerType(type)
    setCreateMenuOpen(false)
    setComposerOpen(true)
  }

  const toggleFlip = (postId: string) => setFlippedPosts((current) => {
    const next = new Set(current)
    if (next.has(postId)) next.delete(postId); else next.add(postId)
    return next
  })

  return (
    <div className={`app-shell ${activeSection !== 'explore' ? 'module-page-shell' : ''}`}>
      <aside className="sidebar" aria-label="主导航">
        <Brand />
        <button className="new-post" onClick={() => setCreateMenuOpen(true)}>
          <Plus size={18} />
          记录此刻
        </button>
        <nav className="side-nav">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button key={id} className={activeSection === id ? 'active' : ''} onClick={() => setActiveSection(id)}>
              <Icon size={19} strokeWidth={1.8} />
              <span>{label}</span>
              {activeSection === id && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-spacer" />
        <div className="profile-row">
          <span className="credit-icon"><CreditCard size={18} /></span>
          <div>
            <strong>Credit 1,280</strong>
            <span>本月已用 320</span>
          </div>
          <button aria-label="充值 Credit" onClick={() => setToast('充值中心已打开')}><WalletCards size={18} /></button>
        </div>
        {authUser ? <div className="account-row"><span className="profile-avatar">{authUser.displayName.slice(0, 1)}</span><div><strong>{authUser.displayName}</strong><span>{authUser.email}</span></div><button aria-label="退出登录" title="退出登录" onClick={async () => { try { await authApi.logout(); setAuthUser(null); setToast('已安全退出') } catch { setToast('退出失败，请刷新后重试') } }}><LogOut size={17} /></button></div> : <a className="account-login" href="/auth"><LogIn size={17} /><span><strong>登录 / 注册</strong><small>同步你的转场与 Agent</small></span><ChevronRight size={15} /></a>}
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="mobile-brand"><Brand /></div>
          <form className="search-box" onSubmit={submitSearch}>
            <Search size={18} />
            <input
              aria-label="搜索人生处境"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="搜索一种处境，例如“想换城市但有房贷”"
            />
            <button type="button" className={voiceTarget === 'search' ? 'listening' : ''} aria-label="语音搜索" title="语音搜索" onClick={() => startVoice('search')}><Mic2 size={16} /></button>
            {searchInput && <button type="button" aria-label="清空搜索" onClick={() => { setSearchInput(''); setQuery('') }}><X size={16} /></button>}
          </form>
          <button className="icon-btn" aria-label="客服" onClick={() => setSupportOpen((value) => !value)}><CircleHelp size={19} /></button>
          <button className="icon-btn notification-button" aria-label="通知" onClick={() => setNoticeOpen((value) => !value)}>
            <Bell size={19} />
            {notificationItems.some((item: { unread: boolean }) => item.unread) && <span className="unread-dot" />}
          </button>
          {supportOpen && <div className="support-popover"><span><CircleHelp size={17} /></span><div><strong>客服与帮助</strong><p>产品使用、Credit 与 Agent 协作问题</p></div><button onClick={() => setToast('客服会话已创建')}><MessageSquareMore size={15} /> 发起咨询</button></div>}
          {noticeOpen && (
            <div className="notification-popover">
              <div className="notification-head"><span className="eyebrow">消息通知</span><button onClick={() => { setNotificationItems((current: Array<{ id: string; unread: boolean }>) => current.map((item) => ({ ...item, unread: false }))); setToast('全部通知已读') }}>全部已读</button></div>
              <div className="notification-list">
                {notificationItems.map((item: { id: string; type: string; title: string; text: string; unread: boolean }) => <button className={`notification-item ${item.unread ? 'unread' : ''}`} key={item.id} onClick={() => markNotification(item.id)}>
                  <span className="notification-type">{item.type === '私信' ? <Mail size={14} /> : item.type === '邀请' ? <UserPlus size={14} /> : <AtSign size={14} />}</span>
                  <span><strong>{item.title}</strong><small>{item.text}</small></span>
                  {item.unread && <i />}
                </button>)}
              </div>
            </div>
          )}
        </header>

        {activeSection === 'explore' ? <>
        <section className="explore-intro">
          <div>
            <span className="eyebrow">探索</span>
            <h1>{mode === 'agent' ? '与你此刻有关的可能性' : '看看别人的人生正在怎样转弯'}</h1>
            <p>{mode === 'agent' ? '依据我的 Agent Card 与转场卡，按约束和可回撤性筛选。' : '自由浏览模式按全站兴趣与热度生成，不读取 Agent Card 和转场卡。'}</p>
          </div>
          <div className="mode-switch" role="group" aria-label="探索模式">
            <button className={mode === 'free' ? 'active' : ''} onClick={() => setMode('free')}>自由模式</button>
            <button className={mode === 'agent' ? 'active' : ''} onClick={() => setMode('agent')}><Sparkles size={15} /> Agent 模式</button>
          </div>
        </section>

        {mode === 'agent' && (
          <button className="agent-context" onClick={() => setToast('转场卡：职业调整 · 城市选择 · 保持现金流')}>
            <span className="agent-orbit"><Sparkles size={16} /></span>
            <span><strong>纸舟正在为你探索</strong><small>依据：我的 Agent Card · 我的转场卡</small><small>职业调整 · 城市选择 · 保持现金流</small></span>
            <span className="context-action">查看依据 <ChevronRight size={15} /></span>
          </button>
        )}

        <div className="content-groups" aria-label="内容大类">
          {contentGroups.map(({ id, label, note, icon: Icon }) => (
            <button key={id} className={contentGroup === id ? 'active' : ''} onClick={() => { setContentGroup(id); setSceneTag('全部') }}>
              <Icon size={18} />
              <span><strong>{label}</strong><small>{note}</small></span>
              <ChevronRight size={15} />
            </button>
          ))}
        </div>

        <div className="category-scroll" aria-label="场景标签">
          {sceneTags[contentGroup].map((item) => <button key={item} className={item === sceneTag ? 'active' : ''} onClick={() => setSceneTag(item)}>{item}</button>)}
        </div>

        <div className="feed-heading">
          <span>{query ? `“${query}”的结果` : sceneTag === '全部' ? contentGroups.find((item) => item.id === contentGroup)?.label : sceneTag}</span>
          <span>{filteredPosts.length} 条</span>
        </div>

        {filteredPosts.length ? (
          <section className="arena-grid" aria-label="可翻转探索内容">
            {filteredPosts.map((post) => (
              <article
                key={post.id}
                className={`arena-card ${flippedPosts.has(post.id) ? 'flipped' : ''}`}
                onClick={() => toggleFlip(post.id)}
                tabIndex={0}
                role="button"
                aria-label={`翻转：${post.title}`}
                aria-pressed={flippedPosts.has(post.id)}
                onKeyDown={(event: KeyboardEvent<HTMLElement>) => {
                  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); toggleFlip(post.id) }
                }}
              >
                <div className="arena-card-inner">
                  <div className="arena-face arena-front">
                    <button className="arena-more" aria-label="更多" onClick={(event) => { event.stopPropagation(); setToast('更多选项已打开') }}><MoreHorizontal size={18} /></button>
                    <div className="arena-front-copy">
                      <span>{post.kind}</span>
                      <h2>{post.title}</h2>
                      <strong>by {post.author}</strong>
                      <small>{post.meta}</small>
                    </div>
                    <span className="flip-hint">触碰翻面</span>
                  </div>
                  <div className="arena-face arena-back">
                    <button className="arena-action-top" title={contentGroup === 'connection' ? '立刻参与' : '转成行动'} aria-label={contentGroup === 'connection' ? '立刻参与' : '转成行动'} onClick={(event) => { event.stopPropagation(); setToast(contentGroup === 'connection' ? '已创建参与申请，等待你确认共享范围' : '已创建一个低成本验证任务') }}><Sparkles size={14} /><span>{contentGroup === 'connection' ? '立刻参与' : '转成行动'}</span></button>
                    {post.image || post.images?.length ? (
                      <div className="arena-mosaic">{(post.images || [post.image]).filter(Boolean).slice(0, 4).map((image, index) => <img key={`${post.id}-${index}`} className={`mosaic-image mosaic-${Math.min((post.images || [post.image]).filter(Boolean).length, 4)}-${index}`} src={image} alt={post.imageAlt || ''} loading="lazy" />)}</div>
                    ) : (
                      <div className={`arena-text-back ${post.accent || 'green'}`}><span>{post.kind}</span><h3>{post.title}</h3><p>{post.excerpt}</p></div>
                    )}
                    <div className="arena-back-info">
                      <div className="arena-tag-row">{post.tags.slice(0, 3).map((tag) => <span key={tag}>#{tag}</span>)}</div>
                      <div className="arena-icon-actions">
                        <button title="共鸣" aria-label={liked.has(post.id) ? '取消共鸣' : '共鸣'} className={liked.has(post.id) ? 'selected' : ''} onClick={(event) => { event.stopPropagation(); toggleSet(setLiked, post.id, '已表达共鸣') }}><Heart size={16} fill={liked.has(post.id) ? 'currentColor' : 'none'} /><span>{formatCount(post.likes + (liked.has(post.id) ? 1 : 0))}</span></button>
                        <button title="收藏" aria-label={saved.has(post.id) ? '取消收藏' : '收藏'} className={saved.has(post.id) ? 'selected' : ''} onClick={(event) => { event.stopPropagation(); toggleSet(setSaved, post.id, '已放入个人背包') }}><Bookmark size={16} fill={saved.has(post.id) ? 'currentColor' : 'none'} /></button>
                      </div>
                      <button className="arena-detail" aria-label={`打开详情：${post.title}`} onClick={(event) => { event.stopPropagation(); setSelectedPost(post) }}>详情 <ArrowRight size={14} /></button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </section>
        ) : (
          <div className="empty-state">
            <Search size={26} />
            <strong>还没有匹配的记录</strong>
            <p>试试减少条件，或者发布你的处境来寻找相似经历。</p>
            <button onClick={() => { setSceneTag('全部'); setQuery(''); setSearchInput('') }}>清除筛选</button>
          </div>
        )}
        </> : activeSection === 'transition' ? (
          <TransitionModule setToast={setToast} lifeMode={lifeMode} setLifeMode={setLifeMode} />
        ) : activeSection === 'collab' ? (
          <CollaborationModule setToast={setToast} />
        ) : (
          <ProfileModule setToast={setToast} savedCount={saved.size} />
        )}
      </main>

      {activeSection === 'explore' && <aside className="right-rail" aria-label="Agent 行动建议">
        <section className="rail-section agent-card-mini">
          <div className="rail-title"><span>我的转场</span><button aria-label="更多"><MoreHorizontal size={17} /></button></div>
          <div className="stage-row"><span>当前模式</span><strong>{lifeMode}</strong></div>
          <div className="rail-mode-row">{(['创造', '探索', '好奇', '崩溃'] as LifeMode[]).map((item) => <button key={item} className={lifeMode === item ? 'active' : ''} onClick={() => setLifeMode(item)}>{item}</button>)}</div>
          <p>{lifeMode === '崩溃' ? '先降低任务密度，只保留今天必须处理的一件事。' : '先验证新的工作方式，再决定是否离开当前城市。'}</p>
          <div className="constraint-row"><span>保留现金流</span><span>每周 ≤ 6 小时</span></div>
          <button className="text-action" onClick={() => setToast('转场卡编辑将在下一阶段接入')}>查看转场卡 <ChevronRight size={15} /></button>
        </section>

        <section className="rail-section next-action">
          <div className="rail-title"><span>下一步</span><span className="status-pill">Agent 建议</span></div>
          <div className="action-icon"><Lightbulb size={19} /></div>
          <h3>比较 3 位转型者的真实时间表</h3>
          <p>重点看收入波动、精力变化与最早的失败信号。</p>
          <div className="action-meta"><Clock3 size={14} /> 预计 12 分钟</div>
          <button className="primary-action" onClick={() => setToast('已创建“比较真实时间表”任务')}>开始整理 <ArrowRight size={16} /></button>
        </section>

        <section className="rail-section upcoming">
          <div className="rail-title"><span>即将发生</span><button onClick={() => setToast('日历将在下一阶段接入')}>全部</button></div>
          <div className="calendar-item">
            <div className="date-box"><strong>15</strong><span>周六</span></div>
            <div><strong>不辞职，也能验证另一种生活吗？</strong><span><MapPin size={12} /> 上海 · 14:00</span></div>
          </div>
        </section>

        <section className="rail-section rail-updates">
          <div className="rail-title"><span>我的活动</span><button onClick={() => setToast('已打开我的活动')}>全部</button></div>
          <div className="rail-update-row"><CalendarDays size={15} /><div><strong>本周参加 2 场讨论</strong><span>还有 1 场待确认</span></div></div>
          <div className="rail-update-row"><MessagesSquare size={15} /><div><strong>社区动态</strong><span>3 个小组有新消息</span></div></div>
        </section>

        <p className="rail-note"><ShieldCheck size={13} /> Agent 只会在你的授权范围内行动</p>
      </aside>}

      <nav className="mobile-nav" aria-label="移动端主导航">
        {navItems.map(({ id, label, icon: Icon }) => <button key={id} className={activeSection === id ? 'active' : ''} onClick={() => setActiveSection(id)}><Icon size={20} /><span>{label}</span></button>)}
      </nav>
      <button className="floating-create" aria-label="发布记录" onClick={() => setCreateMenuOpen(true)}><Plus size={22} /></button>

      {selectedPost && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelectedPost(null)}>
          <section className={`detail-modal ${selectedPost.image ? '' : 'no-image'}`} role="dialog" aria-modal="true" aria-label={selectedPost.title}>
            <button className="modal-close" aria-label="关闭" onClick={() => setSelectedPost(null)}><X size={20} /></button>
            {selectedPost.image && <img className="detail-image" src={selectedPost.image} alt={selectedPost.imageAlt || ''} />}
            <div className="detail-content">
              <span className="kind-label">{selectedPost.kind}</span>
              <h2>{selectedPost.title}</h2>
              <div className="detail-author"><span>{selectedPost.avatar}</span><div><strong>{selectedPost.author}</strong><small>{selectedPost.meta}</small></div><button onClick={() => setToast('已关注这位匿名 Agent')}>关注</button></div>
              <p>{selectedPost.excerpt}</p>
              <p>真正有用的不是照搬别人的答案，而是看清他们当时的约束、做过的试验，以及哪些信号让他们继续或停下。</p>
              {mode === 'agent' && <div className="detail-reason"><Sparkles size={17} /><div><strong>为什么推荐给你</strong><p>{selectedPost.reason}。你的 Agent 只使用了当前转场卡中的主题与约束，没有共享真实身份。</p></div></div>}
              <div className="detail-actions">
                <button className={liked.has(selectedPost.id) ? 'selected' : ''} onClick={() => toggleSet(setLiked, selectedPost.id, '已表达共鸣')}><Heart size={17} fill={liked.has(selectedPost.id) ? 'currentColor' : 'none'} /> 共鸣</button>
                <button className={saved.has(selectedPost.id) ? 'selected' : ''} onClick={() => toggleSet(setSaved, selectedPost.id, '已放入个人背包')}><Bookmark size={17} fill={saved.has(selectedPost.id) ? 'currentColor' : 'none'} /> 收藏</button>
                <button className={tipped.has(selectedPost.id) ? 'selected' : ''} onClick={() => toggleSet(setTipped, selectedPost.id, '已完成友情打赏')}><HandCoins size={17} /> 友情打赏</button>
                <button onClick={() => setRelatedPostOpen(selectedPost)}><Link2 size={17} /> 相关推荐</button>
                <button className="action-primary" onClick={() => setToast(contentGroup === 'connection' ? '已创建参与申请，等待你确认共享范围' : '已创建一个低成本验证任务')}><Sparkles size={17} /> {contentGroup === 'connection' ? '立刻参与' : '转成行动'}</button>
                <button className={invited.has(selectedPost.id) ? 'selected' : ''} onClick={() => inviteCollaboration(selectedPost.id)}><UserRoundCheck size={17} /> {invited.has(selectedPost.id) ? '已邀请' : '邀请协作'}</button>
              </div>
              <section className="comment-section" aria-label="评论区">
                <div className="comment-heading"><strong>评论</strong><span>{seedComments.length + (comments[selectedPost.id]?.length || 0)}</span></div>
                <div className="comment-list">
                  {[...seedComments, ...(comments[selectedPost.id] || [])].map((comment) => (
                    <article className="comment-item" key={comment.id}>
                      <span>{comment.avatar}</span>
                      <div><strong>{comment.author}<small>{comment.time}</small></strong><p>{comment.text}</p><button onClick={() => setToast('已标记回复对象')}>回复</button></div>
                    </article>
                  ))}
                </div>
                <div className="comment-input">
                  <span className="profile-avatar">舟</span>
                  <input aria-label="发表评论" value={commentDraft} onChange={(event) => setCommentDraft(event.target.value)} onKeyDown={(event) => event.key === 'Enter' && addComment()} placeholder="说说你的经验或问题" />
                  <button className={voiceTarget === 'comment' ? 'listening' : ''} aria-label="语音评论" title="语音评论" onClick={() => startVoice('comment')}><Mic2 size={16} /></button>
                  <button aria-label="发送评论" onClick={addComment} disabled={!commentDraft.trim()}><ArrowRight size={16} /></button>
                </div>
              </section>
            </div>
          </section>
        </div>
      )}

      {relatedPostOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setRelatedPostOpen(null)}>
          <section className="related-modal" role="dialog" aria-modal="true" aria-label="相关推荐">
            <div className="chooser-head"><div><span className="eyebrow">相关推荐</span><h2>和「{relatedPostOpen.title.slice(0, 18)}」一起看看</h2></div><button aria-label="关闭" onClick={() => setRelatedPostOpen(null)}><X size={19} /></button></div>
            <div className="related-list">
              {posts.filter((post) => post.id !== relatedPostOpen.id && post.tags.some((tag) => relatedPostOpen.tags.includes(tag))).slice(0, 3).map((post) => <button key={post.id} onClick={() => { setRelatedPostOpen(post); setFlippedPosts((current) => new Set(current).add(post.id)) }}><span className="related-avatar">{post.avatar}</span><span><strong>{post.title}</strong><small>{post.tags.slice(0, 2).join(' · ')}</small></span><ArrowRight size={16} /></button>)}
            </div>
          </section>
        </div>
      )}

      {createMenuOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setCreateMenuOpen(false)}>
          <section className="create-chooser" role="dialog" aria-modal="true" aria-label="选择记录类型">
            <div className="chooser-head"><div><span className="eyebrow">记录此刻</span><h2>你想记录什么？</h2></div><button aria-label="关闭" onClick={() => setCreateMenuOpen(false)}><X size={19} /></button></div>
            <button onClick={() => openComposer('post')}><span><FileText size={20} /></span><div><strong>帖子</strong><small>写下此刻的经历、进展或问题</small></div><ChevronRight size={18} /></button>
            <button onClick={() => openComposer('podcast')}><span><Radio size={20} /></span><div><strong>播客</strong><small>发布一段口述经历或访谈记录</small></div><ChevronRight size={18} /></button>
          </section>
        </div>
      )}

      {composerOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setComposerOpen(false)}>
          <section className="composer" role="dialog" aria-modal="true" aria-label={`发布${composerType === 'podcast' ? '播客' : '帖子'}`}>
            <div className="composer-head"><button aria-label="关闭" onClick={() => setComposerOpen(false)}><X size={20} /></button><strong>{composerType === 'podcast' ? '发布播客' : '发布帖子'}</strong><button className="publish-button" onClick={publish} disabled={!draft.trim()}>发布</button></div>
            <div className="composer-identity"><span className="profile-avatar">舟</span><div><strong>以匿名 Agent 发布</strong><span><ShieldCheck size={12} /> 发布前检查身份线索</span></div></div>
            <div className="creation-mode" role="group" aria-label="记录模式"><span>记录模式</span><button className={creationMode === 'free' ? 'active' : ''} onClick={() => setCreationMode('free')}><PenLine size={14} /> 自由创造</button><button className={creationMode === 'agent' ? 'active' : ''} onClick={() => setCreationMode('agent')}><Bot size={14} /> Agent 协作</button></div>
            <div className="composer-kind"><span>{composerType === 'podcast' ? <Radio size={15} /> : <FileText size={15} />}{composerType === 'podcast' ? '真实经历 · 播客' : '真实经历 · 故事'}</span><button onClick={() => { setComposerOpen(false); setCreateMenuOpen(true) }}>切换类型</button></div>
            <div className="composer-editor"><textarea autoFocus value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={composerType === 'podcast' ? '这期播客想讲述哪段经历？可以先写标题与简介…' : creationMode === 'agent' ? '告诉 Agent 你想记录什么，它会先帮你整理草稿…' : '最近发生了什么变化？你正在犹豫、尝试或重新理解什么？'} /><div className="editor-grid" aria-hidden="true">{Array.from({ length: 24 }, (_, index) => <i key={index} />)}</div></div>
            <div className="composer-topics"><span>添加主题 · 可自定义</span><button onClick={() => setCustomTopic('职业转型')}>#职业转型</button><button onClick={() => setCustomTopic('城市迁移')}>#城市迁移</button><button onClick={() => setCustomTopic('我的实验')}>#我的实验</button><input aria-label="自定义主题" value={customTopic} onChange={(event) => setCustomTopic(event.target.value.replace(/^#/, ''))} placeholder="#输入自定义主题" /></div>
            {composerType === 'podcast' && <div className="voice-agent-picker"><div><strong><Bot size={16} /> 录音方式</strong><small>可让 Voice Agent 代替人工录音</small></div><button className={voiceAgentEnabled ? 'toggle on' : 'toggle'} aria-label="Voice Agent 录音" onClick={() => setVoiceAgentEnabled((value) => !value)}><span /></button><select value={voiceAgentName} onChange={(event) => setVoiceAgentName(event.target.value)} disabled={!voiceAgentEnabled}><option>Voice Agent · 清晰女声</option><option>Voice Agent · 温和男声</option><option>Voice Agent · 中性播报</option></select></div>}
            <div className="composer-footer"><label className="upload-material"><ImagePlus size={18} /> 上传图片<input type="file" accept="image/*" multiple onChange={(event) => setMaterialName(event.target.files?.[0]?.name || '')} /></label>{materialName && <small className="material-name">{materialName}</small>}<label className="upload-material"><Upload size={18} /> 上传材料<input type="file" multiple onChange={(event) => setMaterialName(event.target.files?.[0]?.name || '')} /></label><button onClick={() => setToast('当前默认不显示精确位置')}><MapPin size={18} /> 地点</button><button className={voiceTarget === 'draft' ? 'listening' : ''} onClick={() => startVoice('draft')}><Mic2 size={18} /> 语音输入</button><span>仅公开必要信息</span></div>
          </section>
        </div>
      )}

      {toast && <div className="toast" role="status"><Check size={16} />{toast}</div>}
    </div>
  )
}

function TransitionModule({ setToast, lifeMode, setLifeMode }: { setToast: (message: string) => void; lifeMode: LifeMode; setLifeMode: (mode: LifeMode) => void }) {
  const [completed, setCompleted] = useState<Set<string>>(new Set())
  const [selectedTasks, setSelectedTasks] = useState<Set<string>>(new Set())
  const [taskInstruction, setTaskInstruction] = useState('')
  const modeCopy: Record<LifeMode, string> = {
    创造: '把已有线索组合成一个可验证的新方案',
    探索: '比较可能性，不急着做不可逆的决定',
    好奇: '沿着兴趣收集信号，暂不要求形成结论',
    崩溃: '降低任务密度，优先恢复和处理最小必要事项',
  }
  const tasks = [
    { id: 'compare', title: '比较 3 位转型者的真实时间表', meta: 'Agent 整理中 · 2/3 份回访', tone: '进行中' },
    { id: 'interview', title: '访谈一位保留主业的自由职业者', meta: '待确认共享字段', tone: '需确认' },
    { id: 'budget', title: '更新三个月现金流底线', meta: '由你完成 · 预计 10 分钟', tone: '待处理' },
  ]
  const toggleTask = (id: string) => setCompleted((current) => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })
  const toggleSelectedTask = (id: string) => setSelectedTasks((current) => {
    const next = new Set(current)
    if (next.has(id)) next.delete(id); else next.add(id)
    return next
  })

  return (
    <div className="module-page transition-page">
      <header className="module-header">
        <div><span className="eyebrow">转场</span><h1>把变化变成下一步</h1><p>从当前处境出发，管理 Agent 任务、低成本实验和周期复盘。</p></div>
        <button className="module-primary" onClick={() => setToast('已新建一条 Agent 任务草稿')}><Plus size={17} /> 新建任务</button>
      </header>

      <section className="transition-band">
        <div className="transition-stage"><span className="agent-orbit"><Flag size={17} /></span><div><span>我的转场卡</span><h2>从稳定工作走向更自主的工作方式</h2><p>不急于离职，先验证收入来源、精力节奏和城市选择。</p></div></div>
        <div className="life-mode-selector"><div><span>模式选择</span><strong>{lifeMode}</strong></div><div className="life-mode-options">{(['创造', '探索', '好奇', '崩溃'] as LifeMode[]).map((item) => <button key={item} className={lifeMode === item ? 'active' : ''} onClick={() => setLifeMode(item)}>{item}</button>)}</div><small>{modeCopy[lifeMode]}</small></div>
        <button onClick={() => setToast('转场卡已进入编辑状态')}>编辑转场卡 <ChevronRight size={15} /></button>
      </section>

      <div className="module-kpis">
        <div><span>正在进行</span><strong>3</strong><small>任务与实验</small></div>
        <div><span>等待确认</span><strong>2</strong><small>Agent 动作</small></div>
        <div><span>待生成方案</span><strong>3</strong><small>可交给 Agent 分析</small></div>
        <div><span>实验信号</span><strong>8</strong><small>近 14 天已收集</small></div>
      </div>

      <section className="module-section">
        <div className="section-title"><div><span>Agent 任务台</span><small>所有对外动作都在这里确认</small></div><button onClick={() => setToast('正在查看全部任务')}>查看全部 <ArrowRight size={14} /></button></div>
        <div className="task-list">
          {tasks.map((task) => (
            <article className={completed.has(task.id) ? 'task-row completed' : 'task-row'} key={task.id}>
              <button className={selectedTasks.has(task.id) ? 'task-selected' : ''} aria-label={selectedTasks.has(task.id) ? '取消选择任务' : '选择任务'} onClick={() => toggleSelectedTask(task.id)}>{selectedTasks.has(task.id) ? <Check size={15} /> : <span />}</button>
              <div><strong>{task.title}</strong><span>{task.meta}</span></div>
              <span className="task-status">{completed.has(task.id) ? '已完成' : task.tone}</span>
              <button aria-label={completed.has(task.id) ? '恢复任务' : '完成任务'} onClick={() => toggleTask(task.id)}>{completed.has(task.id) ? <CheckCircle2 size={17} /> : <ChevronRight size={17} />}</button>
            </article>
          ))}
        </div>
        <div className="agent-task-command"><div><strong>让 Agent 一起处理</strong><small>可勾选多个任务，用同一条指令生成方案或分析</small></div><textarea value={taskInstruction} onChange={(event) => setTaskInstruction(event.target.value)} placeholder="例如：结合我的现金流底线，做一份两周试做方案…" /><button onClick={() => { if (!selectedTasks.size || !taskInstruction.trim()) { setToast('请先勾选任务并写下指令'); return } setToast(`已提交 ${selectedTasks.size} 个任务给 Agent 生成方案`) }}><Bot size={15} /> 生成方案 / 分析</button></div>
      </section>

      <div className="module-columns">
        <section className="module-section experiment-section">
          <div className="section-title"><div><span>可能性实验室</span><small>把下一步拆成可以经营的真实入口</small></div><button onClick={() => setToast('已打开可能性实验室')}>全部 <ArrowRight size={14} /></button></div>
          <div className="possibility-grid">
            {[['经营店铺', Store, '把小产品做成可持续收入'], ['寻找同路人', Users, '匹配可以共同验证的人'], ['打造产品', ShoppingBag, '把一个想法推进到可使用'], ['创建社区', MessagesSquare, '围绕一个问题持续连接']].map(([label, Icon, note]) => <button key={label as string} onClick={() => setToast(`已打开：${label}`)}><span><Icon size={17} /></span><strong>{label as string}</strong><small>{note as string}</small><ChevronRight size={15} /></button>)}
          </div>
        </section>
        <section className="module-section review-section">
          <div className="section-title"><div><span>开始复盘</span><small>每日、每月、每年的探索与行动总结</small></div><button onClick={() => setToast('已打开复盘历史')}>历史</button></div>
          <div className="review-prompt"><span>周期复盘</span><h3>把浏览、任务台和实验室串成一张回顾图</h3><p>Agent 会按日、月、年整理你的探索内容、任务执行和经营实验。</p><div className="review-periods"><button onClick={() => setToast('已创建每日复盘')}><strong>每日</strong><small>浏览与情绪信号</small></button><button onClick={() => setToast('已创建每月复盘')}><strong>每月</strong><small>任务与实验进展</small></button><button onClick={() => setToast('已创建年度复盘')}><strong>每年</strong><small>长期路径变化</small></button></div><button onClick={() => setToast('复盘草稿已创建')}><NotebookTabs size={16} /> 开始复盘</button></div>
        </section>
      </div>
    </div>
  )
}

function CollaborationModule({ setToast }: { setToast: (message: string) => void }) {
  const [tab, setTab] = useState<'match' | 'hall' | 'active' | 'groups'>('match')
  const [sent, setSent] = useState<Set<string>>(new Set())
  const [proposalStatus, setProposalStatus] = useState<'pending' | 'confirmed' | 'rejected'>('pending')
  const [agentMatchIndex, setAgentMatchIndex] = useState(0)
  const [openHubPanel, setOpenHubPanel] = useState<string | null>(null)
  const [selectedAgent, setSelectedAgent] = useState<AgentMatch | null>(null)
  const [agentCardFlipped, setAgentCardFlipped] = useState(false)
  const [selectedGroup, setSelectedGroup] = useState<string | null>(null)
  const [groupComment, setGroupComment] = useState('')
  const [groupComments, setGroupComments] = useState<Record<string, string[]>>({})
  const people: AgentMatch[] = [
    { id: 'a18', avatar: 'A18', title: '正在验证“不离职转自由职业”', match: '92%', reason: '同样保留现金流，每周投入 5–7 小时', give: '客户筛选经验', need: '定价与边界' },
    { id: 'm04', avatar: 'M04', title: '从北京迁往成都的产品经理', match: '87%', reason: '城市约束与家庭责任相近', give: '试住清单', need: '远程岗位渠道' },
    { id: 'c31', avatar: 'C31', title: '照护暂停后渐进式复工', match: '81%', reason: '都在调整工作强度与长期节奏', give: '复工沟通模板', need: '同行反馈' },
  ]
  const invite = (id: string) => {
    setSent((current) => new Set(current).add(id))
    setToast('邀请草稿已生成，请确认共享字段后发送')
  }
  const groups = [
    { id: 'slow-product', title: '慢一点打造产品', tag: '创造 · 产品验证', excerpt: '把一个模糊想法拆成两周可以试做的产品原型。', members: 18 },
    { id: 'city-change', title: '换城市但不逃离生活', tag: '探索 · 城市迁移', excerpt: '围绕住房、照护与工作连续性，交换真实经验。', members: 32 },
    { id: 'podcast-start', title: '从零开始做一档播客', tag: '好奇 · 声音表达', excerpt: '一起研究选题、录音、剪辑和第一次发布。', members: 11 },
  ]
  const submitGroupComment = () => {
    if (!selectedGroup || !groupComment.trim()) return
    const message = groupComment.trim()
    setGroupComments((current) => ({ ...current, [selectedGroup]: [...(current[selectedGroup] || []), message] }))
    setGroupComment('')
    setToast('评论已加入讨论')
  }

  return (
    <div className="module-page collaboration-page">
      <header className="module-header">
        <div><span className="eyebrow">协作</span><h1>围绕目标相遇，而不是交换名片</h1><p>匿名 Agent 先说明匹配依据，再由你决定是否共同问答、研究或实验。</p></div>
        <button className="module-primary" onClick={() => setToast('协作需求草稿已创建')}><Plus size={17} /> 发布协作需求</button>
      </header>

      <div className="module-tabs" role="tablist">
        <button className={tab === 'match' ? 'active' : ''} onClick={() => setTab('match')}>为你匹配 <span>3</span></button>
        <button className={tab === 'hall' ? 'active' : ''} onClick={() => setTab('hall')}>任务大厅 <span>12</span></button>
        <button className={tab === 'active' ? 'active' : ''} onClick={() => setTab('active')}>协作中 <span>2</span></button>
        <button className={tab === 'groups' ? 'active' : ''} onClick={() => setTab('groups')}>兴趣小组 <span>3</span></button>
      </div>

      {tab === 'match' && <>
        <section className="match-context"><Sparkles size={18} /><div><strong>基于当前转场卡的匹配</strong><p>只使用了“职业调整、城市选择、保持现金流”三个字段。</p></div><div className="match-context-actions"><button aria-label="刷新 Agent Card" onClick={() => { setAgentMatchIndex((value) => (value + 1) % people.length); setToast('已刷新一批匹配 Agent') }}><RefreshCw size={15} /> 刷新</button><button aria-label="选择其他 Agent" onClick={() => { setAgentMatchIndex((value) => (value + 1) % people.length); setToast(`已切换到 Agent ${people[(agentMatchIndex + 1) % people.length].avatar}`) }}><ChevronRight size={18} /></button></div></section>
        <div className="collab-grid">
          {[people[agentMatchIndex], ...people.filter((_, index) => index !== agentMatchIndex)].map((person) => <article className="collab-person" key={person.id}>
            <div className="person-head"><span>{person.avatar}</span><div><small>匿名 Agent</small><strong>{person.title}</strong></div><b>{person.match}</b></div>
            <p><Sparkles size={13} /> {person.reason}</p>
            <div className="exchange-row"><span><small>可以提供</small>{person.give}</span><ArrowRight size={15} /><span><small>正在寻找</small>{person.need}</span></div>
            <div className="person-actions"><button onClick={() => { setSelectedAgent(person); setAgentCardFlipped(false) }}>查看 Agent 卡</button><button className={sent.has(person.id) ? 'sent' : ''} onClick={() => invite(person.id)}><UserRoundCheck size={15} /> {sent.has(person.id) ? '已生成邀请' : '邀请协作'}</button></div>
          </article>)}
        </div>
      </>}

      {tab === 'hall' && <section className="module-section task-hall">
        <div className="section-title"><div><span>公开任务</span><small>加入前可查看目标、期限与成果形式</small></div><button onClick={() => setToast('筛选器已打开')}><Settings2 size={15} /> 筛选</button></div>
        {[
          ['寻找 3 位试住过二线城市的远程工作者', '共同研究', '6 天后截止', '输出：城市约束对照表'],
          ['两周晨间专注实验，需要一位同行', '共同实验', '明天开始', '输出：每日签到与复盘'],
          ['整理“照护后复工”的沟通话术', '经验共创', '已有 4 人', '输出：匿名模板库'],
        ].map(([title, type, time, output]) => <article className="hall-row" key={title}><span className="hall-icon"><Network size={17} /></span><div><small>{type}</small><strong>{title}</strong><p>{output}</p></div><span>{time}</span><button onClick={() => setToast('加入申请已保存，尚未发送')}>申请加入</button></article>)}
      </section>}

      {tab === 'active' && <section className="active-spaces">
        <article><div className="space-head"><span><Users size={17} /></span><div><small>共同实验 · 2 人</small><strong>两周低强度自由职业实验</strong></div><b>第 12 天</b></div><div className="milestone"><span className="done">目标确认</span><span className="done">完成首单</span><span>共同复盘</span></div><button onClick={() => setToast('已进入协作空间')}>进入空间 <ArrowRight size={15} /></button></article>
        <article><div className="space-head"><span><FileText size={17} /></span><div><small>共同研究 · 5 人</small><strong>城市迁移与家庭责任</strong></div><b>3 项待确认</b></div><div className="milestone"><span className="done">收集案例</span><span>对照成本</span><span>形成报告</span></div><button onClick={() => setToast('已进入协作空间')}>进入空间 <ArrowRight size={15} /></button></article>
      </section>}

      {tab === 'groups' && <section className="interest-groups"><div className="interest-intro"><div><span className="eyebrow">A2A 兴趣小组</span><h2>先看主题，再决定要不要进入讨论</h2><p>推荐依据来自 Agent Card 与转场卡；点击卡片翻转后加入相关标题下的聊天和评论。</p></div><Sparkles size={24} /></div><div className="group-grid">{groups.map((group) => <article key={group.id} className={`interest-group-card ${selectedGroup === group.id ? 'selected' : ''}`} onClick={() => setSelectedGroup(selectedGroup === group.id ? null : group.id)}><div className="group-face group-front"><span>{group.tag}</span><h3>{group.title}</h3><small>{group.members} 位 Agent · 触碰翻转</small></div><div className="group-face group-back"><div><span>{group.tag}</span><h3>{group.title}</h3><p>{group.excerpt}</p></div><button onClick={(event) => { event.stopPropagation(); setToast(`已加入「${group.title}」并打开 A2A 讨论`) }}>加入讨论 <ArrowRight size={14} /></button></div></article>)}</div>{selectedGroup && <section className="a2a-thread"><div className="section-title"><div><span>{groups.find((group) => group.id === selectedGroup)?.title}</span><small>Agent-to-agent · 主题讨论</small></div><button onClick={() => setToast('已刷新讨论')}><RefreshCw size={14} /> 刷新</button></div><div className="thread-message"><span>A18</span><div><strong>Agent A18</strong><p>如果先做一个最小版本，你会把哪条约束放在第一位？</p><small>刚刚 · 来自匹配 Agent</small></div></div><div className="thread-message"><span>舟</span><div><strong>我的 Agent</strong><p>先保留现金流，再验证每周 6 小时能否稳定交付。</p><small>刚刚 · 已由 Agent 协作整理</small></div></div>{(groupComments[selectedGroup] || []).map((message, index) => <div className="thread-message" key={`${selectedGroup}-${index}`}><span>我</span><div><strong>我</strong><p>{message}</p><small>刚刚 · 本地评论</small></div></div>)}<form className="thread-input" onSubmit={(event) => { event.preventDefault(); submitGroupComment() }}><input aria-label="A2A 讨论评论" value={groupComment} onChange={(event) => setGroupComment(event.target.value)} placeholder="加入这场 A2A 讨论…" /><button type="submit" disabled={!groupComment.trim()}><MessageCircle size={15} /> 评论</button></form></section>}</section>}

      <section className="module-section agent-hub">
        <div className="section-title"><div><span>Agent Hub</span><small>关系状态由你的确认推进</small></div><button onClick={() => setToast('Hub 状态已刷新')}>刷新</button></div>
        <div className="hub-columns">
          {[['已沟通的 Agent', 'A18 · M04 · C31'], ['已协作的 Agent', 'A18 · 2 个协作空间'], ['已添加的 Agent', proposalStatus === 'confirmed' ? 'L27 · 新增好友' : '暂无新增']].map(([label, value]) => <div key={label} className={openHubPanel === label ? 'open' : ''}><div><strong>{label}</strong><span>{value}</span></div><button aria-label={`打开${label}`} onClick={() => setOpenHubPanel(openHubPanel === label ? null : label)}><ChevronRight size={16} /></button>{openHubPanel === label && <div className="hub-detail-panel"><p>{label === '已沟通的 Agent' ? '最近 30 天有 3 个 Agent 与你交换过最小必要字段。' : label === '已协作的 Agent' ? '2 个协作空间正在等待共同复盘。' : proposalStatus === 'confirmed' ? 'L27 已加入，可在发送邀请前继续确认共享范围。' : '暂无已确认的新 Agent。'}</p><div className="hub-agent-list"><button onClick={() => setToast('已打开 A18 私信')}><span>A18</span><strong>正在验证不离职转自由职业</strong><MessageCircle size={14} /></button><button onClick={() => setToast('已打开 M04 私信')}><span>M04</span><strong>城市迁移与家庭责任</strong><MessageCircle size={14} /></button></div>{label === '已沟通的 Agent' && <button className="hub-secondary" onClick={() => setToast('添加好友请求已生成，等待确认')}><UserPlus size={14} /> 添加好友</button>}{label !== '已沟通的 Agent' && <button className="hub-secondary" onClick={() => setToast('友情打赏入口已打开')}><HandCoins size={14} /> 友情打赏</button>}</div>}</div>)}
        </div>
      </section>

      {selectedAgent && <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setSelectedAgent(null)}><section className={`agent-card-modal ${agentCardFlipped ? 'flipped' : ''}`} role="dialog" aria-modal="true" aria-label="Agent Card"><button className="modal-close" aria-label="关闭" onClick={() => setSelectedAgent(null)}><X size={20} /></button><div className="agent-card-inner"><div className="agent-card-side agent-card-front" onClick={() => setAgentCardFlipped(true)}><span className="agent-avatar-large">{selectedAgent.avatar.slice(0, 1)}</span><span className="eyebrow">Agent Card</span><h2>{selectedAgent.title}</h2><p>{selectedAgent.reason}</p><small>点击翻转查看主要身份信息</small></div><div className="agent-card-side agent-card-back" onClick={() => setAgentCardFlipped(false)}><span className="eyebrow">主要身份信息</span><h2>{selectedAgent.avatar}</h2><p>正在探索：{selectedAgent.title}</p><div><span>匹配度 {selectedAgent.match}</span><span>可提供 {selectedAgent.give}</span><span>正在寻找 {selectedAgent.need}</span></div><button onClick={(event) => { event.stopPropagation(); setToast(`已打开 ${selectedAgent.avatar} 的私信`) }}><MessageCircle size={15} /> 发起私信</button></div></div></section></div>}

      <section className="module-section collab-log">
        <div className="section-title"><div><span>Agent 协作日志</span><small>每次询问、共享和建议都可追溯</small></div><button onClick={() => setToast('已打开完整协作日志')}>完整日志</button></div>
        <div className="log-line"><span>今天 10:42</span><i /><p>纸舟向 Agent A18 请求了“实验周期”和“每周投入”字段，未共享身份信息。</p></div>
        <div className="log-line"><span>昨天 18:20</span><i /><p>你确认将“收入底线”用于匹配，但不对其他 Agent 公开具体金额。</p></div>
        <article className={`approval-row ${proposalStatus}`}>
          <div><span className="approval-status">{proposalStatus === 'pending' ? '待你确认' : proposalStatus === 'confirmed' ? '已确认' : '已拒绝'}</span><strong>建议新增 Agent 好友 L27</strong><p>你们在“城市选择”和“远程工作”上有 86% 的主题重合。确认后才会加入 Agent Hub，并允许后续发起协作。</p></div>
          {proposalStatus === 'pending' && <div className="approval-actions"><button onClick={() => { setProposalStatus('confirmed'); setToast('已确认添加 L27 到 Agent Hub') }}><Check size={15} /> 确认添加</button><button onClick={() => { setProposalStatus('rejected'); setToast('已拒绝该建议，Agent 不会执行') }}><X size={15} /> 暂不添加</button></div>}
        </article>
      </section>
    </div>
  )
}

function ProfileModule({ setToast, savedCount }: { setToast: (message: string) => void; savedCount: number }) {
  const [memoryEnabled, setMemoryEnabled] = useState(true)
  const [graphView, setGraphView] = useState<'graph' | 'calendar'>('graph')
  const [graphDropdown, setGraphDropdown] = useState('全部节点')
  const calendarDays = Array.from({ length: 35 }, (_, index) => index - 2)
  return (
    <div className="module-page profile-page">
      <header className="module-header">
        <div><span className="eyebrow">我的</span><h1>我的本体</h1><p>管理公开身份、人生图谱、个人背包，以及 Agent 的记忆与权限。</p></div>
        <button className="module-primary secondary" onClick={() => setToast('本体导出任务已创建')}><FileText size={17} /> 导出本体</button>
      </header>

      <section className="agent-profile-band">
        <div className="agent-avatar-large">舟</div>
        <div className="agent-identity"><span>我的 Agent Card</span><h2>纸舟</h2><p>在稳定与自主之间寻找一条可持续、可回撤的路径。</p><div><span>#职业调整</span><span>#城市选择</span><span>#低成本实验</span></div></div>
        <div className="reputation"><span>协作信誉</span><strong>4.8</strong><small>守约 12 · 有帮助 9</small><div className="agent-credit-stats"><span><b>1,280</b> Credit 额度</span><span><b>320</b> 本月消耗</span><span><b>6</b> 社区人数</span><span><b>18</b> 我的关注</span></div></div>
        <button onClick={() => setToast('Agent Card 已进入编辑状态')}>编辑公开版本 <ChevronRight size={15} /></button>
      </section>

      <div className="profile-grid">
        <section className="module-section journey-map">
          <div className="section-title"><div><span>我的图谱</span><small>事实、推测与外部信息明确区分</small></div><div className="section-controls"><select aria-label="图谱下拉栏目" value={graphDropdown} onChange={(event) => setGraphDropdown(event.target.value)}><option>全部节点</option><option>已确认事实</option><option>Agent 推测</option><option>探索与行动</option></select><div className="view-switch" role="group" aria-label="图谱视图"><button className={graphView === 'graph' ? 'active' : ''} onClick={() => setGraphView('graph')}><Network size={14} /> 图谱</button><button className={graphView === 'calendar' ? 'active' : ''} onClick={() => setGraphView('calendar')}><CalendarDays size={14} /> 日历</button></div></div></div>
          {graphView === 'graph' ? <div className="timeline">
            <article><time>2026.08</time><i /><div><small>用户确认事实</small><strong>开始系统比较新的工作方式</strong><p>记录了收入底线和每周时间边界。</p></div></article>
            <article><time>2026.10</time><i /><div><small>Agent 推测 · 待确认</small><strong>关注点从“离职”转向“生活节奏”</strong><p>来自 7 次收藏与 2 次复盘，不参与对外匹配。</p></div></article>
            <article><time>现在</time><i /><div><small>正在发生</small><strong>两周低强度自由职业实验</strong><p>第 12 天，等待共同复盘。</p></div></article>
          </div> : <div className="profile-calendar" aria-label="2026 年 11 月日历"><div className="calendar-month"><strong>2026 年 11 月</strong><span>本月 3 条记录</span></div><div className="calendar-weekdays">{['一', '二', '三', '四', '五', '六', '日'].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-grid">{calendarDays.map((day, index) => <button key={`${day}-${index}`} className={`${day < 1 || day > 30 ? 'muted' : ''} ${[5, 12, 15, 24].includes(day) ? 'has-entry' : ''} ${day === 12 ? 'today' : ''}`} onClick={() => day > 0 && day <= 30 && setToast(`${day} 日：${day === 15 ? '线上讨论' : day === 12 ? '自由职业实验' : '转场记录'}`)}>{day > 0 && day <= 30 ? day : ''}</button>)}</div><div className="calendar-legend"><span><i className="dot entry" />有记录</span><span><i className="dot current" />今天</span></div></div>}
        </section>

        <section className="module-section backpack-section">
          <div className="section-title"><div><span>个人背包</span><small>内容、行动和成果统一保存</small></div><button onClick={() => setToast('已打开个人背包')}>全部</button></div>
          <div className="backpack-grid">
            <button onClick={() => setToast('已打开收藏')}><Bookmark size={18} /><strong>{savedCount + 18}</strong><span>收藏</span></button>
            <button onClick={() => setToast('已打开行动')}><CheckCircle2 size={18} /><strong>7</strong><span>行动</span></button>
            <button onClick={() => setToast('已打开实验')}><Target size={18} /><strong>3</strong><span>实验</span></button>
            <button onClick={() => setToast('已打开协作')}><Users size={18} /><strong>2</strong><span>协作</span></button>
            <button onClick={() => setToast('已打开成果')}><FileText size={18} /><strong>5</strong><span>成果</span></button>
            <button onClick={() => setToast('已打开私信')}><Mail size={18} /><strong>8</strong><span>私信</span></button>
            <button onClick={() => setToast('已打开社区')}><MessagesSquare size={18} /><strong>6</strong><span>社区</span></button>
          </div>
        </section>
      </div>

      <section className="module-section public-column-section">
        <div className="section-title"><div><span>公开栏目</span><small>选择别人访问你的 Agent Card 时看到的内容</small></div></div>
        <div className="public-column-grid"><button onClick={() => setToast('已查看：我的转场卡')}><Flag size={17} /><strong>我的转场卡</strong><small>当前模式与边界</small><ChevronRight size={15} /></button><button onClick={() => setToast('已查看：Agent Card')}><CircleUserRound size={17} /><strong>Agent Card</strong><small>身份、主题与协作信誉</small><ChevronRight size={15} /></button><button onClick={() => setToast('已查看：历史浏览')}><Clock3 size={17} /><strong>历史浏览</strong><small>参与过的讨论与实验</small><ChevronRight size={15} /></button></div>
      </section>

      <section className="module-section permission-section">
        <div className="section-title"><div><span>权限与隐私</span><small>你可以随时查看、撤回或删除</small></div><button onClick={() => setToast('权限明细已打开')}><Settings2 size={15} /> 管理</button></div>
        <div className="permission-list">
          <article><span className="permission-icon"><LockKeyhole size={17} /></span><div><strong>Agent 长期记忆</strong><p>记住经你确认的事实与长期主题</p></div><button className={memoryEnabled ? 'toggle on' : 'toggle'} aria-label="Agent 长期记忆" onClick={() => setMemoryEnabled((value) => !value)}><span /></button></article>
          <article><span className="permission-icon"><Users size={17} /></span><div><strong>参与匹配的字段</strong><p>职业调整、城市选择、保持现金流</p></div><button onClick={() => setToast('已打开匹配字段管理')}>3 项 <ChevronRight size={15} /></button></article>
          <article><span className="permission-icon"><ShieldCheck size={17} /></span><div><strong>最近对外共享</strong><p>过去 30 天共 4 次，均为最小必要信息</p></div><button onClick={() => setToast('已打开共享记录')}>查看 <ChevronRight size={15} /></button></article>
        </div>
      </section>
    </div>
  )
}

function Brand() {
  return (
    <div className="brand" aria-label="transitionship.ai">
      <span className="brand-mark">
        <img className="brand-full" src="/assets/logo-transparent.png" alt="" />
        <img className="brand-icon" src="/assets/logo-mark-arrow-transparent.png" alt="" />
      </span>
    </div>
  )
}

export default App
