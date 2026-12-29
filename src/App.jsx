
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Sparkles, Film, Type, Hash, Youtube, Image as ImageIcon, Calendar, History,
  CreditCard, User, Copy, Check, RefreshCw, Trash2, Menu, X, Zap, ShieldCheck,
  AlertCircle, Loader2, Plus, ChevronRight, Globe, Clock, Sliders, Bookmark,
  Crown, Smartphone, Info, Play, Pause, Gauge, Repeat, FlipHorizontal, Maximize2,
  Video, Download, Sparkle, Search, FileDown, RotateCcw, Layers, CheckCircle2, Flame
} from 'lucide-react';

const API_ENDPOINTS = {
  generate: '/api/generate',
  generateImage: '/api/generate-image',
  generateVideo: '/api/generate-video',
};

const STORAGE_KEYS = {
  profile: 'viralreel_profile_bw_v1',
  history: 'viralreel_history_bw_v1',
  calendar: 'viralreel_calendar_bw_v1',
  brandKit: 'viralreel_brandkit_bw_v1',
};

const TOOLS = [
  { id: 'script', name: 'Reel Script', icon: Film },
  { id: 'caption', name: 'Caption Gen', icon: Type },
  { id: 'hashtag', name: 'Hashtags', icon: Hash },
  { id: 'yt_title', name: 'YT Titles', icon: Youtube },
  { id: 'thumbnail', name: 'Thumbnails', icon: ImageIcon },
  { id: 'hook_score', name: 'Hook Scorer', icon: Gauge },
  { id: 'repurpose', name: '1->5 Repurpose', icon: Repeat },
  { id: 'photo_gen', name: 'AI Photo', icon: ImageIcon },
  { id: 'video_gen', name: 'AI Video', icon: Video },
];

const PLATFORMS = ['Instagram Reels', 'YouTube Shorts', 'YouTube Long-form', 'TikTok'];
const NICHES = ['Tech & AI', 'Personal Finance', 'Fitness & Health', 'E-commerce', 'Food', 'Education'];
const LANGUAGES = ['English', 'Hindi', 'Spanish', 'French', 'Portuguese', 'Tamil', 'Telugu'];
const TONES = ['Bold & Direct', 'Storytelling', 'Educational', 'Witty', 'Minimalist', 'Urgent'];
const DURATIONS = ['15 seconds', '30 seconds', '45 seconds', '60 seconds', '90 seconds'];
const PIPELINE_STATUSES = ['Idea', 'Scripted', 'Filmed', 'Editing', 'Posted'];
const FREE_PLAN_LIMIT = 15;

const HOOK_TEMPLATES = [
  { label: 'Myth Killer', text: 'Stop doing X if you want Y — here is the 30s fix.' },
  { label: 'Mistake Audit', text: '3 mistakes killing retention in the first 3 seconds.' },
  { label: 'Tool Stack', text: '3 free tools that automate 5 hours of weekly work.' },
  { label: 'Case Study', text: 'How we went from 400 views to 120K without ads.' },
];

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) ?? fallback : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeJsonText(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  return rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/```\s*$/i, '').trim();
}

class StudioErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected UI error.' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-black text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full p-6 rounded-2xl bg-neutral-950 border border-white/20 text-center space-y-4">
            <AlertCircle className="w-9 h-9 mx-auto text-white" />
            <h2 className="text-lg font-bold">Recovery Mode</h2>
            <p className="text-xs text-neutral-400">{this.state.message}</p>
            <button onClick={() => this.setState({ hasError: false, message: '' })} className="px-4 py-2 rounded-xl bg-white text-black text-xs font-bold">
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <StudioErrorBoundary>
      <ViralReelStudio />
    </StudioErrorBoundary>
  );
}

function ViralReelStudio() {
  const [themeMode, setThemeMode] = useState('black'); // 'black' | 'white'
  const [activeView, setActiveView] = useState('studio');
  const [selectedTool, setSelectedTool] = useState('script');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState(() => readStorage(STORAGE_KEYS.profile, {
    name: 'Creator Studio', handle: '@yourbrand', plan: 'Free', usageCount: 3, usageLimit: FREE_PLAN_LIMIT,
  }));
  const [brandKit, setBrandKit] = useState(() => readStorage(STORAGE_KEYS.brandKit, {
    brandName: 'ViralReel Studio', audience: 'Creators & founders',
    defaultCta: 'Save this & comment "KIT".', bannedWords: 'guru, hustle, hack',
  }));

  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState('Instagram Reels');
  const [niche, setNiche] = useState('Tech & AI');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Bold & Direct');
  const [duration, setDuration] = useState('30 seconds');
  const [applyBrandKit, setApplyBrandKit] = useState(true);

  const [mediaAspect, setMediaAspect] = useState('9:16');
  const [mediaStyle, setMediaStyle] = useState('Monochrome Studio');
  const [mediaStatus, setMediaStatus] = useState('');
  const [generatedMedia, setGeneratedMedia] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [currentOutput, setCurrentOutput] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  const [historySearch, setHistorySearch] = useState('');
  const [historyToolFilter, setHistoryToolFilter] = useState('all');
  const [history, setHistory] = useState(() => readStorage(STORAGE_KEYS.history, [{
    id: 'sample-1', toolId: 'script', toolName: 'Reel Script',
    topic: '3 free AI tools that save 5 hours a week', platform: 'Instagram Reels',
    niche: 'Tech & AI', language: 'English', tone: 'Bold & Direct', duration: '30 seconds',
    createdAt: new Date().toISOString(),
    content: {
      title: '3 Free AI Tools', summary: 'Fast hook with clear proof.',
      sections: [
        { label: '0-3s Hook', text: 'Stop editing for 4 hours a day. Use these 3 tools.' },
        { label: '3-30s Body', text: 'Auto-cut silence, generate B-roll prompts, export captions.' }
      ],
      items: ['Tight cuts every 1.5s', 'High-contrast subtitles'], cta: 'Comment "STACK".'
    }
  }]));

  const [calendarItems, setCalendarItems] = useState(() => readStorage(STORAGE_KEYS.calendar, [
    { id: 'cal-1', date: new Date().toISOString().split('T')[0], title: 'AI Workflow Reel', platform: 'Instagram Reels', status: 'Scripted', type: 'Reel Script' },
  ]));
  const [newCalTitle, setNewCalTitle] = useState('');
  const [newCalDate, setNewCalDate] = useState(new Date().toISOString().split('T')[0]);
  const [newCalPlatform, setNewCalPlatform] = useState('Instagram Reels');
  const [newCalStatus, setNewCalStatus] = useState('Idea');

  const [prompterOpen, setPrompterOpen] = useState(false);
  const [prompterPlaying, setPrompterPlaying] = useState(false);
  const [prompterSpeed, setPrompterSpeed] = useState(2);
  const [prompterFontSize, setPrompterFontSize] = useState(34);
  const [prompterMirror, setPrompterMirror] = useState(false);
  const prompterScrollRef = useRef(null);
  const abortRef = useRef(null);
  const toastTimerRef = useRef(null);
  const [toast, setToast] = useState(null);

  const isLight = themeMode === 'white';
  const ui = {
    page: isLight ? 'bg-white text-black' : 'bg-black text-white',
    panel: isLight ? 'bg-neutral-50 border-black/15' : 'bg-neutral-950 border-white/15',
    input: isLight ? 'bg-white border-black/20 text-black' : 'bg-black border-white/20 text-white',
    muted: isLight ? 'text-neutral-600' : 'text-neutral-400',
    pillActive: isLight ? 'bg-black text-white border-black' : 'bg-white text-black border-white',
    btnPrimary: isLight ? 'bg-black text-white hover:bg-neutral-800' : 'bg-white text-black hover:bg-neutral-200',
  };

  useEffect(() => writeStorage(STORAGE_KEYS.profile, profile), [profile]);
  useEffect(() => writeStorage(STORAGE_KEYS.history, history), [history]);
  useEffect(() => writeStorage(STORAGE_KEYS.calendar, calendarItems), [calendarItems]);
  useEffect(() => writeStorage(STORAGE_KEYS.brandKit, brandKit), [brandKit]);

  useEffect(() => {
    if (!prompterOpen || !prompterPlaying) return;
    const id = setInterval(() => {
      if (prompterScrollRef.current) prompterScrollRef.current.scrollTop += prompterSpeed;
    }, 30);
    return () => clearInterval(id);
  }, [prompterOpen, prompterPlaying, prompterSpeed]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const handleCopy = useCallback((text, key) => {
    if (!text || !navigator.clipboard?.writeText) return;
    navigator.clipboard.writeText(text).then(() => {
      setCopiedKey(key);
      showToast('Copied');
      setTimeout(() => setCopiedKey(null), 1600);
    }).catch(() => showToast('Copy failed'));
  }, [showToast]);

  const formatMarkdown = useCallback((rec) => {
    if (!rec?.content) return '';
    const { title, summary, sections = [], items = [], cta } = rec.content;
    return [
      `# ${title || rec.topic}`, summary || '',
      ...sections.flatMap(s => [`## ${s.label}`, s.text]),
      items.length ? `## Highlights\n${items.map(x => `- ${x}`).join('\n')}` : '',
      cta ? `## CTA\n${cta}` : ''
    ].filter(Boolean).join('\n\n');
  }, []);

  const downloadFile = useCallback((filename, content, mime = 'text/plain;charset=utf-8') => {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Exported ${filename}`);
    } catch {
      showToast('Export failed');
    }
  }, [showToast]);

  const buildPrompt = useCallback(() => {
    const toolObj = TOOLS.find(t => t.id === selectedTool);
    const brandCtx = applyBrandKit ? `Brand="${brandKit.brandName}", Audience="${brandKit.audience}", CTA="${brandKit.defaultCta}", Avoid="${brandKit.bannedWords}".` : '';
    return [
      `ViralReel AI strategist. Tool: ${toolObj?.name} | Platform: ${platform} | Niche: ${niche} | Language: ${language} | Tone: ${tone} | Duration: ${duration}`,
      brandCtx, `Topic: ${topic.trim()}`, `Respond strictly in ${language}.`
    ].filter(Boolean).join('\n');
  }, [selectedTool, applyBrandKit, brandKit, platform, niche, language, tone, duration, topic]);

  const generatePhoto = async (isRegenerate, signal) => {
    setMediaStatus('Rendering visual...');
    const res = await fetch(API_ENDPOINTS.generateImage, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
      body: JSON.stringify({
        instances: [{ prompt: `${mediaStyle} ${platform} visual for ${niche}: ${topic.trim()}${isRegenerate ? ' (alt)' : ''}` }],
        parameters: { sampleCount: 1, aspectRatio: mediaAspect }
      })
    });
    if (!res.ok) throw new Error(`Photo proxy ${res.status}`);
    const data = await res.json();
    const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
    if (!b64) throw new Error('No image returned');
    setGeneratedMedia(prev => [{ id: `img-${Date.now()}`, kind: 'photo', prompt: topic.trim(), url: `data:image/png;base64,${b64}` }, ...prev]);
    setProfile(p => ({ ...p, usageCount: p.usageCount + 1 }));
    showToast('AI Photo ready');
  };

  const generateVideo = async (isRegenerate, signal) => {
    setMediaStatus('Starting Veo job...');
    const startRes = await fetch(API_ENDPOINTS.generateVideo, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal,
      body: JSON.stringify({
        instances: [{ prompt: `${mediaStyle} ${platform} clip: ${topic.trim()}${isRegenerate ? ' (alt)' : ''}` }],
        parameters: { aspectRatio: mediaAspect === '16:9' ? '16:9' : '9:16', durationSeconds: 5 }
      })
    });
    if (!startRes.ok) throw new Error(`Video proxy ${startRes.status}`);
    const op = await startRes.json();
    const opName = op?.name;
    let uri = op?.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;
    for (let i = 0; !uri && opName && i < 12; i++) {
      setMediaStatus(`Rendering frames... (${(i + 1) * 5}s)`);
      await new Promise(r => setTimeout(r, 5000));
      const pollRes = await fetch(`${API_ENDPOINTS.generateVideo}?op=${encodeURIComponent(opName)}`, { signal });
      if (!pollRes.ok) break;
      const pollData = await pollRes.json();
      if (pollData?.done) {
        uri = pollData?.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri || pollData?.response?.videos?.[0]?.uri;
        break;
      }
    }
    if (!uri) throw new Error('Video still rendering');
    setGeneratedMedia(prev => [{ id: `vid-${Date.now()}`, kind: 'video', prompt: topic.trim(), url: uri }, ...prev]);
    setProfile(p => ({ ...p, usageCount: p.usageCount + 1 }));
    showToast('AI Video ready');
  };

  const generateContent = async (isRegenerate = false) => {
    if (!topic.trim()) return setErrorMsg('Enter a topic first.');
    if (profile.plan === 'Free' && profile.usageCount >= profile.usageLimit) {
      return setErrorMsg(`Free limit (${profile.usageLimit}) reached.`);
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setErrorMsg(''); setIsLoading(true);
    if (!isRegenerate) setCurrentOutput(null);
    try {
      if (selectedTool === 'photo_gen') return await generatePhoto(isRegenerate, controller.signal);
      if (selectedTool === 'video_gen') return await generateVideo(isRegenerate, controller.signal);
      const res = await fetch(API_ENDPOINTS.generate, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: buildPrompt() }] }],
          generationConfig: {
            temperature: isRegenerate ? 0.95 : 0.72,
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'OBJECT',
              properties: {
                title: { type: 'STRING' }, summary: { type: 'STRING' },
                sections: { type: 'ARRAY', items: { type: 'OBJECT', properties: { label: { type: 'STRING' }, text: { type: 'STRING' } }, required: ['label', 'text'] } },
                items: { type: 'ARRAY', items: { type: 'STRING' } }, cta: { type: 'STRING' }
              },
              required: ['title', 'summary', 'sections', 'items', 'cta']
            }
          }
        })
      });
      if (!res.ok) throw new Error(`AI proxy ${res.status}`);
      const data = await res.json();
      const raw = sanitizeJsonText(data?.candidates?.[0]?.content?.parts?.[0]?.text || '');
      if (!raw) throw new Error('Empty AI response');
      const record = {
        id: Date.now().toString(), toolId: selectedTool,
        toolName: TOOLS.find(t => t.id === selectedTool)?.name || 'Content',
        topic: topic.trim(), platform, niche, language, tone, duration,
        createdAt: new Date().toISOString(), content: JSON.parse(raw)
      };
      setCurrentOutput(record);
      setHistory(prev => [record, ...prev]);
      setProfile(p => ({ ...p, usageCount: p.usageCount + 1 }));
      showToast('Generated');
    } catch (err) {
      if (err?.name !== 'AbortError') setErrorMsg(err?.message || 'Generation failed.');
    } finally {
      setMediaStatus(''); setIsLoading(false);
    }
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return history.filter(item =>
      (historyToolFilter === 'all' || item.toolId === historyToolFilter) &&
      (!q || item.topic?.toLowerCase().includes(q) || item.content?.title?.toLowerCase().includes(q))
    );
  }, [history, historySearch, historyToolFilter]);

  const usagePercent = Math.min(100, Math.round((profile.usageCount / profile.usageLimit) * 100));
  const navItems = [
    { id: 'studio', label: 'AI Studio', icon: Sparkles },
    { id: 'calendar', label: 'Pipeline', icon: Calendar, badge: calendarItems.length },
    { id: 'history', label: 'History', icon: History, badge: history.length },
    { id: 'pricing', label: 'Pricing', icon: CreditCard },
    { id: 'profile', label: 'Brand Kit', icon: User },
  ];

  const cycleStatus = (id) => setCalendarItems(p => p.map(c => c.id === id ? { ...c, status: PIPELINE_STATUSES[(PIPELINE_STATUSES.indexOf(c.status) + 1) % PIPELINE_STATUSES.length] } : c));

  return (
    <div className={`min-h-screen flex flex-col md:flex-row ${ui.page}`}>
      <aside className={`hidden md:flex md:w-64 flex-col border-r p-5 sticky top-0 h-screen ${ui.panel}`}>
        <div className="flex items-center justify-between mb-7">
          <div className="flex items-center gap-2.5">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center border ${ui.pillActive}`}>
              <Zap className="w-4 h-4" />
            </div>
            <span className="font-black text-base tracking-tight">ViralReel</span>
          </div>
          <button onClick={() => setThemeMode(m => m === 'black' ? 'white' : 'black')} className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold ${ui.input}`}>
            {isLight ? 'Black' : 'White'}
          </button>
        </div>
        <nav className="flex-1 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button key={item.id} onClick={() => setActiveView(item.id)} className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold border ${active ? ui.pillActive : 'border-transparent opacity-75 hover:opacity-100'}`}>
                <span className="flex items-center gap-2.5"><Icon className="w-4 h-4" />{item.label}</span>
                {item.badge !== undefined && <span className="text-[10px] px-2 py-0.5 rounded-full border border-current">{item.badge}</span>}
              </button>
            );
          })}
        </nav>
        <div className={`p-3.5 rounded-2xl border ${ui.input}`}>
          <div className="flex justify-between text-xs font-bold mb-2">
            <span className="flex items-center gap-1"><Crown className="w-3.5 h-3.5" />{profile.plan}</span>
            <span>{profile.usageCount}/{profile.usageLimit}</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-neutral-500/20 overflow-hidden">
            <div className={`h-full ${isLight ? 'bg-black' : 'bg-white'}`} style={{ width: `${usagePercent}%` }} />
          </div>
        </div>
      </aside>

      <header className={`md:hidden sticky top-0 z-40 flex items-center justify-between px-4 py-3 border-b ${ui.panel}`}>
        <span className="font-black">ViralReel AI</span>
        <div className="flex items-center gap-2">
          <button onClick={() => setThemeMode(m => m === 'black' ? 'white' : 'black')} className={`px-2.5 py-1 rounded-lg border text-xs font-bold ${ui.input}`}>
            {isLight ? 'Black' : 'White'}
          </button>
          <button onClick={() => setMobileMenuOpen(o => !o)} className={`p-2 rounded-lg border ${ui.input}`}>
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <div className={`md:hidden fixed inset-x-0 top-14 z-30 border-b p-3 space-y-1 ${ui.panel}`}>
          {navItems.map(item => {
 
