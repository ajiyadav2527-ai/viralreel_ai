
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Sparkles,
  Film,
  Type,
  Hash,
  Youtube,
  Image as ImageIcon,
  Calendar,
  History,
  CreditCard,
  User,
  Copy,
  Check,
  RefreshCw,
  Trash2,
  Menu,
  X,
  Zap,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Plus,
  ChevronRight,
  Globe,
  Clock,
  Sliders,
  Bookmark,
  Crown,
  Smartphone,
  Info,
  Play,
  Pause,
  Gauge,
  Repeat,
  FlipHorizontal,
  Maximize2,
  Video,
  Download,
  Sparkle,
  Search,
  FileDown,
  RotateCcw,
  Layers,
  CheckCircle2,
  Flame
} from 'lucide-react';

// ============================================================================
// Constants & Configuration
// ============================================================================

const API_ENDPOINTS = {
  generate: '/api/generate',
  generateImage: '/api/generate-image',
  generateVideo: '/api/generate-video',
};

const STORAGE_KEYS = {
  profile: 'viralreel_profile_v2',
  history: 'viralreel_history_v2',
  calendar: 'viralreel_calendar_v2',
  brandKit: 'viralreel_brandkit_v2',
};

const TOOLS = [
  { id: 'script', name: 'Reel Script', short: 'Script', icon: Film, desc: 'Viral hooks, visual cues & spoken script' },
  { id: 'caption', name: 'Caption Generator', short: 'Caption', icon: Type, desc: 'High-retention captions with strong CTAs' },
  { id: 'hashtag', name: 'Hashtag Strategy', short: 'Hashtags', icon: Hash, desc: 'Tiered reach, niche & community tags' },
  { id: 'yt_title', name: 'YouTube Titles', short: 'YT Titles', icon: Youtube, desc: 'High-CTR titles engineered for clicks' },
  { id: 'thumbnail', name: 'Thumbnail Text', short: 'Thumbnails', icon: ImageIcon, desc: 'Punchy 2–4 word visual text hooks' },
  { id: 'hook_score', name: 'Hook Scorer', short: 'Score Hook', icon: Gauge, desc: 'Score your first 3s (0–100) & get 3 rewrites' },
  { id: 'repurpose', name: '1→5 Repurpose', short: 'Repurpose', icon: Repeat, desc: 'Turn 1 idea into 5 multi-platform assets' },
  { id: 'photo_gen', name: 'AI Photo', short: 'Photo Gen', icon: ImageIcon, desc: 'Generate thumbnails, covers & B-roll stills' },
  { id: 'video_gen', name: 'AI Video', short: 'Video Gen', icon: Video, desc: 'Generate short-form AI clips for Reels/Shorts' },
];

const PLATFORMS = ['Instagram Reels', 'YouTube Shorts', 'YouTube Long-form', 'TikTok'];
const NICHES = [
  'Tech & AI', 'Personal Finance', 'Fitness & Health', 'E-commerce / Small Biz',
  'Food & Cooking', 'Travel & Lifestyle', 'Education', 'Fashion & Beauty', 'Entertainment'
];
const LANGUAGES = ['English', 'Hindi', 'Spanish', 'French', 'Portuguese', 'German', 'Arabic', 'Tamil', 'Telugu'];
const TONES = ['Bold & Energetic', 'Storytelling', 'Educational & Clear', 'Witty & Humorous', 'Luxury & Minimal', 'Urgent & Direct'];
const DURATIONS = ['15 seconds', '30 seconds', '45 seconds', '60 seconds', '90 seconds', '8-12 minutes'];
const PIPELINE_STATUSES = ['Idea', 'Scripted', 'Filmed', 'Editing', 'Posted'];
const FREE_PLAN_LIMIT = 15;

const HOOK_TEMPLATES = [
  { label: 'Contrarian Myth', text: 'Stop doing X if you want Y — here is the 30-second fix.' },
  { label: 'Mistake Audit', text: '3 mistakes killing your retention in the first 3 seconds.' },
  { label: 'Tool Stack', text: '3 free tools that automate 5 hours of weekly work.' },
  { label: 'Case Study', text: 'How we went from 400 views to 120K without paid ads.' },
];

// ============================================================================
// Safe LocalStorage Helpers
// ============================================================================

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or privacy-mode storage errors
  }
}

function sanitizeJsonText(rawText) {
  if (!rawText || typeof rawText !== 'string') return '';
  return rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

// ============================================================================
// Error Boundary
// ============================================================================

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
        <div className="min-h-screen bg-[#07060b] text-zinc-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full p-6 rounded-3xl bg-[#120d1d] border border-rose-500/30 space-y-4 text-center">
            <AlertCircle className="w-10 h-10 text-rose-400 mx-auto" />
            <h2 className="text-lg font-black">Studio Recovery Mode</h2>
            <p className="text-xs text-zinc-400">{this.state.message}</p>
            <button
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-5 py-2.5 rounded-xl bg-purple-600 text-xs font-bold text-white"
            >
              Reload Studio View
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// ============================================================================
// Main Application
// ============================================================================

export default function App() {
  return (
    <StudioErrorBoundary>
      <ViralReelStudio />
    </StudioErrorBoundary>
  );
}

function ViralReelStudio() {
  const [activeView, setActiveView] = useState('studio');
  const [selectedTool, setSelectedTool] = useState('script');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [profile, setProfile] = useState(() =>
    readStorage(STORAGE_KEYS.profile, {
      name: 'Creator Studio',
      handle: '@yourbrand',
      plan: 'Free',
      usageCount: 3,
      usageLimit: FREE_PLAN_LIMIT,
    })
  );

  const [brandKit, setBrandKit] = useState(() =>
    readStorage(STORAGE_KEYS.brandKit, {
      brandName: 'ViralReel Studio',
      audience: 'Creators, founders & solo marketers',
      defaultCta: 'Save this for later & comment "KIT" for the checklist.',
      bannedWords: 'guru, hustle, hack, unlock',
    })
  );

  const [topic, setTopic] = useState('');
  const [platform, setPlatform] = useState('Instagram Reels');
  const [niche, setNiche] = useState('Tech & AI');
  const [language, setLanguage] = useState('English');
  const [tone, setTone] = useState('Bold & Energetic');
  const [duration, setDuration] = useState('30 seconds');
  const [applyBrandKit, setApplyBrandKit] = useState(true);

  const [mediaAspect, setMediaAspect] = useState('9:16');
  const [mediaStyle, setMediaStyle] = useState('Cinematic Studio');
  const [mediaStatus, setMediaStatus] = useState('');
  const [generatedMedia, setGeneratedMedia] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [currentOutput, setCurrentOutput] = useState(null);
  const [copiedKey, setCopiedKey] = useState(null);

  const [historySearch, setHistorySearch] = useState('');
  const [historyToolFilter, setHistoryToolFilter] = useState('all');
  const [history, setHistory] = useState(() =>
    readStorage(STORAGE_KEYS.history, [
      {
        id: 'sample-1',
        toolId: 'script',
        toolName: 'Reel Script',
        topic: '3 free AI tools that save 5 hours a week',
        platform: 'Instagram Reels',
        niche: 'Tech & AI',
        language: 'English',
        tone: 'Bold & Energetic',
        duration: '30 seconds',
        createdAt: new Date(Date.now() - 86400000).toISOString(),
        content: {
          title: '3 Free AI Tools for Creators',
          summary: 'Fast-paced tool breakdown with immediate visual proof.',
          sections: [
            { label: '0-3s Hook', text: 'Stop editing for 4 hours a day. These 3 free AI tools do it in 10 minutes.' },
            { label: '3-22s Body', text: 'Auto-cut silence, generate B-roll prompts, and add instant captions.' },
            { label: '22-30s CTA', text: 'Comment "STACK" and I will DM you the links.' }
          ],
          items: ['Show screen recording for 1.5s per cut', 'Use high-contrast yellow subtitles'],
          cta: 'Comment "STACK" for links.'
        }
      }
    ])
  );

  const [calendarItems, setCalendarItems] = useState(() =>
    readStorage(STORAGE_KEYS.calendar, [
      { id: 'cal-1', date: new Date().toISOString().split('T')[0], title: '3 AI Tools Hook Reel', platform: 'Instagram Reels', status: 'Scripted', type: 'Reel Script' },
      { id: 'cal-2', date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0], title: 'Creator Workflow Breakdown', platform: 'YouTube Shorts', status: 'Idea', type: 'YouTube Titles' },
    ])
  );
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

  useEffect(() => writeStorage(STORAGE_KEYS.profile, profile), [profile]);
  useEffect(() => writeStorage(STORAGE_KEYS.history, history), [history]);
  useEffect(() => writeStorage(STORAGE_KEYS.calendar, calendarItems), [calendarItems]);
  useEffect(() => writeStorage(STORAGE_KEYS.brandKit, brandKit), [brandKit]);

  useEffect(() => {
    if (!prompterOpen || !prompterPlaying) return;
    const id = setInterval(() => {
      if (prompterScrollRef.current) {
        prompterScrollRef.current.scrollTop += prompterSpeed;
      }
    }, 30);
    return () => clearInterval(id);
  }, [prompterOpen, prompterPlaying, prompterSpeed]);

  const [toast, setToast] = useState(null);
  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), 3000);
  }, []);

  const handleCopy = useCallback((text, key) => {
    if (!text) return;
    const finish = () => {
      setCopiedKey(key);
      showToast('Copied to clipboard!', 'success');
      setTimeout(() => setCopiedKey(null), 1800);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(finish).catch(() => showToast('Copy failed', 'error'));
    }
  }, [showToast]);

  const formatOutputAsMarkdown = useCallback((record) => {
    if (!record?.content) return '';
    const { title, summary, sections = [], items = [], cta } = record.content;
    const lines = [
      `# ${title || record.topic}`,
      `> ${summary || ''}`,
      `**Platform:** ${record.platform} | **Tool:** ${record.toolName} | **Language:** ${record.language}`,
      '',
      ...sections.flatMap(s => [`## ${s.label}`, s.text, '']),
      items.length ? `## Highlights\n${items.map((x) => `- ${x}`).join('\n')}\n` : '',
      cta ? `## CTA\n${cta}` : ''
    ];
    return lines.filter(Boolean).join('\n').trim();
  }, []);

  const downloadFile = useCallback((filename, content, mime = 'text/plain;charset=utf-8') => {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${filename}`, 'success');
    } catch {
      showToast('Export failed in this browser.', 'error');
    }
  }, [showToast]);

  const buildPrompt = useCallback(() => {
    const toolObj = TOOLS.find(t => t.id === selectedTool);
    const brandContext = applyBrandKit
      ? `\nBrand Kit: Name="${brandKit.brandName}", Audience="${brandKit.audience}", DefaultCTA="${brandKit.defaultCta}", AvoidWords="${brandKit.bannedWords}".`
      : '';

    const taskMap = {
      script: 'Provide time-stamped segments (0-3s Hook, Visual Cue, Spoken Script, Pacing/Edit Note, CTA) in sections, and 3 filming tips in items.',
      caption: 'Provide 3 caption variants (Short & Punchy, Storytelling, Engagement Question) in sections, and 3 CTA variations in items.',
      hashtag: 'Group hashtags into Broad, Niche, and Community in sections; put the single best copy-paste block in cta.',
      yt_title: 'List 6 high-CTR YouTube titles in items; explain the psychology behind the top 2 in sections.',
      thumbnail: 'List 6 punchy 2-4 word thumbnail overlays in items; describe 3 visual compositions in sections.',
      hook_score: 'Title must be "Hook Score: XX/100". Break down Curiosity, Clarity, and Retention in sections; give 3 rewritten hooks in items.',
      repurpose: 'Create 5 assets in sections: Reel Script, Carousel Outline, X/Threads Post, LinkedIn Post, Story CTA Sequence.'
    };

    return [
      `You are ViralReel AI, a senior short-form strategist.`,
      `Tool: ${toolObj?.name} | Platform: ${platform} | Niche: ${niche} | Language: ${language} | Tone: ${tone} | Duration: ${duration}`,
      brandContext,
      `Topic/Idea: ${topic.trim()}`,
      `Task: ${taskMap[selectedTool] || 'Generate structured high-retention output.'}`,
      `Respond strictly in ${language}.`
    ].join('\n');
  }, [selectedTool, applyBrandKit, brandKit, platform, niche, language, tone, duration, topic]);

  const cancelGeneration = () => {
    abortRef.current?.abort();
    setIsLoading(false);
    setMediaStatus('');
    showToast('Generation cancelled.', 'info');
  };

  const generatePhoto = async (isRegenerate = false, signal) => {
    setMediaStatus('Rendering high-contrast visual...');
    const prompt = `${mediaStyle} ${platform} visual for ${niche}. Subject: ${topic.trim()}. Tone: ${tone}.${isRegenerate ? ' Fresh lighting variation.' : ''}`;

    const res = await fetch(API_ENDPOINTS.generateImage, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: { sampleCount: 1, aspectRatio: mediaAspect }
      })
    });
    if (!res.ok) throw new Error(`Photo proxy returned ${res.status}.`);
    const data = await res.json();
    const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
    if (!b64) throw new Error('No image payload returned.');

    setGeneratedMedia(prev => [
      {
        id: 'photo-' + Date.now(),
        kind: 'photo',
        prompt: topic.trim(),
        aspect: mediaAspect,
        style: mediaStyle,
        url: `data:image/png;base64,${b64}`
      },
      ...prev
    ]);
    setProfile(prev => ({ ...prev, usageCount: prev.usageCount + 1 }));
    showToast('AI Photo generated!', 'success');
  };

  const generateVideo = async (isRegenerate = false, signal) => {
    setMediaStatus('Submitting video job to Veo...');
    const prompt = `${mediaStyle} short-form clip for ${platform}. Scene: ${topic.trim()}. Mood: ${tone}.${isRegenerate ? ' Alternative camera angle.' : ''}`;

    const startRes = await fetch(API_ENDPOINTS.generateVideo, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        instances: [{ prompt }],
        parameters: { aspectRatio: mediaAspect === '16:9' ? '16:9' : '9:16', durationSeconds: 5 }
      })
    });
    if (!startRes.ok) throw new Error(`Video proxy returned ${startRes.status}.`);
    const op = await startRes.json();
    const opName = op?.name;
    let videoUri = op?.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;

    for (let i = 0; !videoUri && opName && i < 12; i++) {
      setMediaStatus(`Rendering video frames... (${(i + 1) * 5}s)`);
      await new Promise(r => setTimeout(r, 5000));
      const pollRes = await fetch(`${API_ENDPOINTS.generateVideo}?op=${encodeURIComponent(opName)}`, { signal });
      if (!pollRes.ok) break;
      const pollData = await pollRes.json();
      if (pollData?.done) {
        videoUri =
          pollData?.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri ||
          pollData?.response?.videos?.[0]?.uri;
        break;
      }
    }

    if (!videoUri) throw new Error('Video still rendering or unavailable.');
    setGeneratedMedia(prev => [
      {
        id: 'video-' + Date.now(),
        kind: 'video',
        prompt: topic.trim(),
        aspect: mediaAspect === '16:9' ? '16:9' : '9:16',
        style: mediaStyle,
        url: videoUri
      },
      ...prev
    ]);
    setProfile(prev => ({ ...prev, usageCount: prev.usageCount + 1 }));
    showToast('AI Video clip ready!', 'success');
  };

  const generateContent = async (isRegenerate = false) => {
    if (!topic.trim()) {
      setErrorMsg('Enter a topic, product, or hook idea before generating.');
      return;
    }
    if (profile.plan === 'Free' && profile.usageCount >= profile.usageLimit) {
      setErrorMsg(`Free plan limit (${profile.usageLimit}) reached. Upgrade or reset demo counter in Brand Kit.`);
      return;
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setErrorMsg('');
    setIsLoading(true);
    if (!isRegenerate) setCurrentOutput(null);

    try {
      if (selectedTool === 'photo_gen') {
        await generatePhoto(isRegenerate, controller.signal);
        return;
      }
      if (selectedTool === 'video_gen') {
        await generateVideo(isRegenerate, controller.signal);
        return;
      }

      const payload = {
        contents: [{ parts: [{ text: buildPrompt() }] }],
        generationConfig: {
          temperature: isRegenerate ? 0.95 : 0.72,
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              title: { type: 'STRING' },
              summary: { type: 'STRING' },
              sections: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: { label: { type: 'STRING' }, text: { type: 'STRING' } },
                  required: ['label', 'text']
                }
              },
              items: { type: 'ARRAY', items: { type: 'STRING' } },
              cta: { type: 'STRING' }
            },
            required: ['title', 'summary', 'sections', 'items', 'cta']
          }
        }
      };

      const res = await fetch(API_ENDPOINTS.generate, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(payload)
      });

      if (!res.ok) throw new Error(`AI proxy returned ${res.status}. Verify GEMINI_API_KEY in Vercel.`);
      const data = await res.json();
      const rawText = sanitizeJsonText(data?.candidates?.[0]?.content?.parts?.[0]?.text || '');
      if (!rawText) throw new Error('Empty AI response.');

      const parsed = JSON.parse(rawText);
      const record = {
        id: Date.now().toString(),
        toolId: selectedTool,
        toolName: TOOLS.find(t => t.id === selectedTool)?.name || 
