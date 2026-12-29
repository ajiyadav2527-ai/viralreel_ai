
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
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => { setActiveView(item.id); setMobileMenuOpen(false); }} className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold">
                <span className="flex items-center gap-2"><Icon className="w-4 h-4" />{item.label}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            );
          })}
        </div>
      )}

      <main className="flex-1 p-4 md:p-7 overflow-y-auto">
        <div className="max-w-5xl mx-auto space-y-5">
          {activeView === 'studio' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-black">AI Content Studio</h1>
                  <p className={`text-xs ${ui.muted}`}>Monochrome pro workspace • Hooks, media, pipeline & teleprompter.</p>
                </div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[11px] font-bold ${ui.input}`}>
                  <ShieldCheck className="w-3.5 h-3.5" /> Proxy Ready
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
                {TOOLS.map(t => {
                  const Icon = t.icon;
                  return (
                    <button key={t.id} onClick={() => { setSelectedTool(t.id); setErrorMsg(''); }} className={`p-3 rounded-xl border text-left ${selectedTool === t.id ? ui.pillActive : ui.panel}`}>
                      <Icon className="w-4 h-4 mb-1.5" />
                      <div className="text-[11px] font-bold leading-tight">{t.name}</div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className={`lg:col-span-5 rounded-2xl border p-5 space-y-3.5 h-fit ${ui.panel}`}>
                  <div className="flex items-center justify-between text-xs font-bold uppercase">
                    <span>Hook Templates</span><Flame className="w-3.5 h-3.5" />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {HOOK_TEMPLATES.map(h => (
                      <button key={h.label} type="button" onClick={() => setTopic(h.text)} className={`text-[10px] font-bold px-2.5 py-1 rounded-full border ${ui.input}`}>
                        {h.label}
                      </button>
                    ))}
                  </div>
                  <textarea rows={3} value={topic} onChange={e => setTopic(e.target.value)} placeholder="Enter topic or idea..." className={`w-full rounded-xl border p-3 text-sm outline-none resize-none ${ui.input}`} />
                  <div className="grid grid-cols-2 gap-2.5">
                    <SelectField label="Platform" value={platform} onChange={setPlatform} options={PLATFORMS} cls={ui.input} />
                    <SelectField label="Niche" value={niche} onChange={setNiche} options={NICHES} cls={ui.input} />
                    <SelectField label="Language" value={language} onChange={setLanguage} options={LANGUAGES} icon={Globe} cls={ui.input} />
                    <SelectField label="Tone" value={tone} onChange={setTone} options={TONES} icon={Sliders} cls={ui.input} />
                  </div>
                  <SelectField label="Duration" value={duration} onChange={setDuration} options={DURATIONS} icon={Clock} cls={ui.input} />
                  {(selectedTool === 'photo_gen' || selectedTool === 'video_gen') && (
                    <div className="grid grid-cols-2 gap-2.5">
                      <SelectField label="Aspect" value={mediaAspect} onChange={setMediaAspect} options={['9:16', '16:9']} icon={Maximize2} cls={ui.input} />
                      <SelectField label="Style" value={mediaStyle} onChange={setMediaStyle} options={['Monochrome Studio', 'High-Contrast Noir', 'Editorial', '3D Render']} icon={Sparkle} cls={ui.input} />
                    </div>
                  )}
                  <label className={`flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${ui.input}`}>
                    <span className="flex items-center gap-2"><Layers className="w-3.5 h-3.5" /> Brand Kit ({brandKit.brandName})</span>
                    <input type="checkbox" checked={applyBrandKit} onChange={e => setApplyBrandKit(e.target.checked)} />
                  </label>
                  {errorMsg && <div className="p-2.5 rounded-xl border border-current text-xs flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{errorMsg}</div>}
                  <div className="flex gap-2">
                    <button onClick={() => generateContent(false)} disabled={isLoading} className={`flex-1 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 ${ui.btnPrimary}`}>
                      {isLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating...</> : <><Sparkles className="w-4 h-4" /> Generate</>}
                    </button>
                    {isLoading && <button onClick={() => { abortRef.current?.abort(); setIsLoading(false); }} className={`px-3 rounded-xl border text-xs font-bold ${ui.input}`}>Cancel</button>}
                  </div>
                </div>

                <div className={`lg:col-span-7 rounded-2xl border p-5 min-h-[420px] flex flex-col ${ui.panel}`}>
                  {isLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center gap-2 text-xs">
                      <Loader2 className="w-7 h-7 animate-spin" />
                      <span>{mediaStatus || 'Generating...'}</span>
                    </div>
                  ) : (selectedTool === 'photo_gen' || selectedTool === 'video_gen') ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {generatedMedia.filter(m => m.kind === (selectedTool === 'video_gen' ? 'video' : 'photo')).map(m => (
                        <div key={m.id} className={`rounded-xl border overflow-hidden ${ui.input}`}>
                          {m.kind === 'video' ? <video src={m.url} controls playsInline className="w-full max-h-64 object-cover" /> : <img src={m.url} alt={m.prompt} className="w-full max-h-64 object-cover" />}
                          <div className="p-2.5 flex items-center justify-between gap-2">
                            <span className="text-xs font-bold truncate">{m.prompt}</span>
                            <a href={m.url} download={`${m.id}.${m.kind === 'video' ? 'mp4' : 'png'}`} className="p-1.5 rounded border border-current"><Download className="w-3.5 h-3.5" /></a>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : currentOutput ? (
                    <div className="space-y-3 flex-1 flex flex-col">
                      <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-current/15">
                        <div>
                          <h3 className="text-lg font-black">{currentOutput.content.title}</h3>
                          <p className={`text-xs ${ui.muted}`}>{currentOutput.content.summary}</p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button onClick={() => { setPrompterOpen(true); setPrompterPlaying(false); }} className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 ${ui.input}`}><Maximize2 className="w-3.5 h-3.5" /> Prompter</button>
                          <button onClick={() => handleCopy(formatMarkdown(currentOutput), 'md')} className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 ${ui.input}`}>{copiedKey === 'md' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} MD</button>
                          <button onClick={() => downloadFile(`viralreel-${currentOutput.id}.md`, formatMarkdown(currentOutput))} className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 ${ui.input}`}><FileDown className="w-3.5 h-3.5" /> Export</button>
                          <button onClick={() => generateContent(true)} className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 ${ui.input}`}><RefreshCw className="w-3.5 h-3.5" /> Retry</button>
                        </div>
                      </div>
                      <div className="space-y-2.5 flex-1 overflow-y-auto">
                        {currentOutput.content.sections?.map((s, i) => (
                          <div key={i} className={`p-3.5 rounded-xl border ${ui.input}`}>
                            <div className="flex justify-between text-[11px] font-bold uppercase mb-1">
                              <span>{s.label}</span>
                              <button onClick={() => handleCopy(s.text, `s-${i}`)}>{copiedKey === `s-${i}` ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}</button>
                            </div>
                            <p className="text-sm whitespace-pre-wrap">{s.text}</p>
                          </div>
                        ))}
                      </div>
                      <div className="pt-2 flex justify-between items-center text-xs">
                        <span className={`flex items-center gap-1 ${ui.muted}`}><Bookmark className="w-3.5 h-3.5" /> Saved locally</span>
                        <button onClick={() => { setCalendarItems(p => [{ id: `cal-${Date.now()}`, date: new Date().toISOString().split('T')[0], title: currentOutput.content?.title || currentOutput.topic, platform: currentOutput.platform, status: 'Scripted', type: currentOutput.toolName }, ...p]); showToast('Moved to Pipeline'); }} className={`px-3 py-1.5 rounded-lg font-bold ${ui.btnPrimary}`}>+ Pipeline</button>
                      </div>
                    </div>
                  ) : (
                    <div className={`flex-1 flex flex-col items-center justify-center text-sm ${ui.muted}`}>
                      <Bookmark className="w-6 h-6 mb-2" /> Output appears here.
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {activeView === 'calendar' && (
            <div className="space-y-3">
              <form onSubmit={e => { e.preventDefault(); if (!newCalTitle.trim()) return; setCalendarItems(p => [{ id: Date.now().toString(), date: newCalDate, title: newCalTitle.trim(), platform: newCalPlatform, status: newCalStatus, type: 'Post' }, ...p]); setNewCalTitle(''); }} className={`rounded-2xl border p-4 grid grid-cols-1 md:grid-cols-12 gap-2.5 ${ui.panel}`}>
                <input value={newCalTitle} onChange={e => setNewCalTitle(e.target.value)} placeholder="Post title..." className={`md:col-span-5 rounded-xl border px-3 py-2 text-sm ${ui.input}`} />
                <input type="date" value={newCalDate} onChange={e => setNewCalDate(e.target.value)} className={`md:col-span-2 rounded-xl border px-3 py-2 text-sm ${ui.input}`} />
                <select value={newCalPlatform} onChange={e => setNewCalPlatform(e.target.value)} className={`md:col-span-2 rounded-xl border px-3 py-2 text-sm ${ui.input}`}>{PLATFORMS.map(p => <option key={p}>{p}</option>)}</select>
                <select value={newCalStatus} onChange={e => setNewCalStatus(e.target.value)} className={`md:col-span-2 rounded-xl border px-3 py-2 text-sm ${ui.input}`}>{PIPELINE_STATUSES.map(s => <option key={s}>{s}</option>)}</select>
                <button className={`md:col-span-1 py-2 rounded-xl font-bold flex items-center justify-center ${ui.btnPrimary}`}><Plus className="w-4 h-4" /></button>
              </form>
              {calendarItems.map(item => (
                <div key={item.id} className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${ui.panel}`}>
                  <div><div className="font-bold text-sm">{item.title}</div><div className={`text-xs ${ui.muted}`}>{item.date} • {item.platform}</div></div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => cycleStatus(item.id)} className={`px-3 py-1 rounded-full border text-xs font-bold flex items-center gap-1 ${ui.input}`}><CheckCircle2 className="w-3 h-3" />{item.status}</button>
                    <button onClick={() => setCalendarItems(p => p.filter(c => c.id !== item.id))} className="p-1.5"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeView === 'history' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 opacity-60" />
                  <input value={historySearch} onChange={e => setHistorySearch(e.target.value)} placeholder="Search history..." className={`w-full pl-9 pr-3 py-2 rounded-xl border text-sm ${ui.input}`} />
                </div>
                <select value={historyToolFilter} onChange={e => setHistoryToolFilter(e.target.value)} className={`rounded-xl border px-3 py-2 text-sm ${ui.input}`}>
                  <option value="all">All Tools</option>
                  {TOOLS.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <button onClick={() => downloadFile('viralreel-history.json', JSON.stringify(history, null, 2), 'application/json')} className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 ${ui.input}`}><FileDown className="w-4 h-4" /> JSON</button>
              </div>
              {filteredHistory.map(item => (
                <div key={item.id} className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${ui.panel}`}>
                  <div><div className="font-bold text-sm">{item.content?.title || item.topic}</div><div className={`text-xs ${ui.muted}`}>{item.toolName} • {item.platform}</div></div>
                  <div className="flex gap-2">
                    <button onClick={() => { setCurrentOutput(item); setActiveView('studio'); }} className={`px-3 py-1.5 rounded-xl text-xs font-bold ${ui.btnPrimary}`}>Open</button>
                    <button onClick={() => setHistory(p => p.filter(h => h.id !== item.id))} className={`p-2 rounded-xl border ${ui.input}`}><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeView === 'pricing' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <PricingCard name="Free" price="$0" features={['15 runs/mo', 'All tools', 'Pipeline']} current={profile.plan === 'Free'} ui={ui} onSelect={() => showToast('Current: Free')} />
              <PricingCard name="Pro" price="$19" period="/mo" highlight features={['Unlimited text', 'Brand Kit', 'Export']} ui={ui} onSelect={() => showToast('Connect billing')} />
              <PricingCard name="Agency" price="$49" period="/mo" features={['Team seats', 'Client kits', 'Priority']} ui={ui} onSelect={() => showToast('Connect billing')} />
            </div>
          )}

          {activeView === 'profile' && (
            <div className={`max-w-xl p-5 rounded-2xl border space-y-3 ${ui.panel}`}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-bold"><Smartphone className="w-4 h-4" /> Brand Kit</span>
                <button onClick={() => setProfile(p => ({ ...p, usageCount: 0 }))} className="text-xs font-bold flex items-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Reset</button>
              </div>
              <input value={brandKit.brandName} onChange={e => setBrandKit({ ...brandKit, brandName: e.target.value })} placeholder="Brand name" className={`w-full rounded-xl border px-3.5 py-2 text-sm ${ui.input}`} />
              <input value={brandKit.audience} onChange={e => setBrandKit({ ...brandKit, audience: e.target.value })} placeholder="Audience" className={`w-full rounded-xl border px-3.5 py-2 text-sm ${ui.input}`} />
              <input value={brandKit.defaultCta} onChange={e => setBrandKit({ ...brandKit, defaultCta: e.target.value })} placeholder="Default CTA" className={`w-full rounded-xl border px-3.5 py-2 text-sm ${ui.input}`} />
              <input value={brandKit.bannedWords} onChange={e => setBrandKit({ ...brandKit, bannedWords: e.target.value })} placeholder="Banned words" className={`w-full rounded-xl border px-3.5 py-2 text-sm ${ui.input}`} />
              <button onClick={() => showToast('Brand Kit saved')} className={`px-4 py-2 rounded-xl text-xs font-bold ${ui.btnPrimary}`}>Save</button>
            </div>
          )}
        </div>
      </main>

      {prompterOpen && currentOutput && (
        <div className="fixed inset-0 z-50 bg-black text-white flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/15">
            <button onClick={() => setPrompterPlaying(p => !p)} className="px-3 py-1.5 rounded-lg bg-white text-black text-xs font-bold flex items-center gap-1">
              {prompterPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />} {prompterPlaying ? 'Pause' : 'Play'}
            </button>
            <div className="flex items-center gap-3">
              <input type="range" min="1" max="8" value={prompterSpeed} onChange={e => setPrompterSpeed(Number(e.target.value))} className="w-16 accent-white" />
              <input type="range" min="20" max="56" value={prompterFontSize} onChange={e => setPrompterFontSize(Number(e.target.value))} className="w-16 accent-white" />
              <button onClick={() => setPrompterMirror(m => !m)} className="p-1.5 rounded border border-white/20"><FlipHorizontal className="w-4 h-4" /></button>
              <button onClick={() => { setPrompterOpen(false); setPrompterPlaying(false); }} className="p-1.5 rounded border border-white/20"><X className="w-4 h-4" /></button>
            </div>
          </div>
          <div ref={prompterScrollRef} className="flex-1 overflow-y-auto px-6 py-16 text-center" style={{ transform: prompterMirror ? 'scaleX(-1)' : 'none' }}>
            <div className="max-w-3xl mx-auto font-bold space-y-8 pb-[70vh]" style={{ fontSize: `${prompterFontSize}px` }}>
              {currentOutput.content.sections?.map((s, i) => <div key={i}><div className="text-xs uppercase opacity-60 mb-1">{s.label}</div><p>{s.text}</p></div>)}
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${ui.pillActive}`}>
          <Info className="w-4 h-4" />{toast}
        </div>
      )}
    </div>
  );
}

function SelectField({ label, value, onChange, options, icon: Icon, cls }) {
  return (
    <div>
      <label className="text-[10px] font-bold uppercase mb-1 flex items-center gap-1 opacity-75">{Icon && <Icon className="w-3 h-3" />}{label}</label>
      <select value={value} onChange={e => onChange(e.target.value)} className={`w-full rounded-xl border px-2.5 py-2 text-xs outline-none ${cls}`}>
        {options.map(o => <option key={o}>{o}</option>)}
      </select>
    </div>
  );
}

function PricingCard({ name, price, period = '', features, highlight, current, ui, onSelect }) {
  return (
    <div className={`p-5 rounded-2xl border flex flex-col justify-between ${highlight ? ui.pillActive : ui.panel}`}>
      <div>
        <h3 className="text-base font-black">{name}</h3>
        <div className="my-3"><span className="text-3xl font-black">{price}</span><span className="text-xs opacity-70">{period}</span></div>
        <ul className="space-y-1.5 mb-5">{features.map((f, i) => <li key={i} className="text-xs flex items-center gap-2"><Check className="w-3.5 h-3.5" />{f}</li>)}</ul>
      </div>
      <button onClick={onSelect} className={`w-full py-2.5 rounded-xl text-xs font-bold border ${highlight ? ui.input : ui.btnPrimary}`}>
        {current ? 'Current Plan' : `Select ${name}`}
      </button>
    </div>
  );
}
 
