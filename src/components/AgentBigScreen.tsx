import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ImagePlus,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
  Square,
  UserRound,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { AvatarMood } from './AgentAvatar';
import { formatToolsLabel, type AgentChatController } from '../hooks/useAgentChat';

const POSE_IMAGES: Record<Exclude<AvatarMood, 'listening'>, string> = {
  idle: '/src/assets/images/avatar_girl_idle_1798535930733.jpg',
  thinking: '/src/assets/images/avatar_girl_thinking_1798535932294.jpg',
  speaking: '/src/assets/images/avatar_girl_speaking_1798535932224.jpg',
  happy: '/src/assets/images/avatar_girl_happy_1798535933452.jpg',
};

const MOOD_FRAME_BG: Record<AvatarMood, string> = {
  idle: '#EEF4FF',
  thinking: '#FFF7EA',
  listening: '#EEF4FF',
  speaking: '#EBF8F7',
  happy: '#EEF4FF',
};

const MOOD_STAGE_BG: Record<AvatarMood, string> = {
  idle: 'from-[#EEF4FF] via-[#F5F7FB] to-[#E9F1FF]',
  thinking: 'from-[#FFF8EA] via-[#FBF7F0] to-[#EEF4FF]',
  listening: 'from-[#E8F1FF] via-[#F2F7FF] to-[#E6FAF8]',
  speaking: 'from-[#E6FAF8] via-[#F2FAF9] to-[#EEF4FF]',
  happy: 'from-[#EEF4FF] via-[#FFF9EC] to-[#E8F8F5]',
};

const MOOD_RING: Record<AvatarMood, string> = {
  idle: 'ring-blue-200/80 shadow-[0_24px_70px_rgba(37,99,235,0.18)]',
  thinking: 'ring-amber-300/80 shadow-[0_24px_70px_rgba(217,119,6,0.18)]',
  listening: 'ring-blue-500/80 shadow-[0_24px_80px_rgba(37,99,235,0.28)]',
  speaking: 'ring-teal-400/90 shadow-[0_24px_80px_rgba(13,148,136,0.28)]',
  happy: 'ring-emerald-400/80 shadow-[0_24px_80px_rgba(16,185,129,0.24)]',
};

const MOOD_ANIMATION: Record<AvatarMood, string> = {
  idle: 'avatar-action-idle',
  thinking: 'avatar-action-thinking',
  listening: 'avatar-action-thinking',
  speaking: 'avatar-action-speaking',
  happy: 'avatar-action-happy',
};

const QUICK_PROMPTS = [
  'Add ₹60 chai today',
  'Total spent today?',
  'What did I spend on Food?',
  'How can I save money?',
];

interface AgentBigScreenProps {
  open: boolean;
  onClose: () => void;
  agent: AgentChatController;
}

export function AgentBigScreen({ open, onClose, agent }: AgentBigScreenProps) {
  const [input, setInput] = useState('');
  const [imgFailed, setImgFailed] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const {
    messages,
    autoSpeak,
    toggleAutoSpeak,
    customPhotoUrl,
    setCustomPhotoUrl,
    isSending,
    isListening,
    speakingMsgId,
    mood,
    statusText,
    micSupported,
    sendMessage,
    speakMessage,
    stopSpeaking,
    toggleMicrophone,
    resetChat,
  } = agent;

  const poseKey: Exclude<AvatarMood, 'listening'> =
    mood === 'listening' ? 'thinking' : mood;
  const activeSrc = customPhotoUrl || POSE_IMAGES[poseKey];

  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user');
  const lastReplyMsg = [...messages]
    .reverse()
    .find((m) => m.role === 'assistant' || m.role === 'error');
  const isReplySpeaking =
    lastReplyMsg !== undefined && speakingMsgId === lastReplyMsg.id;

  const handleBigCharacterClick = () => {
    if (isSending) return;
    if (speakingMsgId) {
      stopSpeaking();
      return;
    }
    if (micSupported) {
      toggleMicrophone(true);
    } else {
      textInputRef.current?.focus();
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    const text = input;
    setInput('');
    void sendMessage(text, true);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError('Please choose an image under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        setUploadError(null);
        setImgFailed(false);
        setCustomPhotoUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const characterHint = isListening
    ? 'Tap her to finish speaking'
    : speakingMsgId
      ? 'Tap her to stop speaking'
      : isSending
        ? 'Checking your expenses...'
        : micSupported
          ? 'Tap her to ask out loud'
          : 'Type your question below';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Expense Buddy Agent full screen"
      className={`fixed inset-0 z-50 flex flex-col bg-gradient-to-b ${MOOD_STAGE_BG[mood]} transition-colors duration-500 animate-fade-in`}
    >
      {/* Hidden preload stack for instant pose switching */}
      {!customPhotoUrl && (
        <div className="hidden" aria-hidden="true">
          {Object.values(POSE_IMAGES).map((src) => (
            <img key={src} src={src} alt="" referrerPolicy="no-referrer" />
          ))}
        </div>
      )}

      {/* Top Bar */}
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-white/85 hover:bg-white text-slate-800 text-sm font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </button>

        <h1 className="text-base sm:text-lg font-bold text-slate-900 font-display truncate">
          Expense Buddy Agent
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleAutoSpeak}
            aria-pressed={autoSpeak}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl text-xs font-semibold shadow-sm transition-colors cursor-pointer ${
              autoSpeak
                ? 'bg-teal-600 hover:bg-teal-700 text-white'
                : 'bg-white/85 hover:bg-white text-slate-600'
            }`}
          >
            {autoSpeak ? (
              <>
                <Volume2 className="w-4 h-4" />
                <span className="hidden sm:inline">Voice on</span>
              </>
            ) : (
              <>
                <VolumeX className="w-4 h-4" />
                <span className="hidden sm:inline">Muted</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={resetChat}
            aria-label="Start a new chat"
            className="w-10 h-10 rounded-xl bg-white/85 hover:bg-white text-slate-600 hover:text-slate-900 inline-flex items-center justify-center shadow-sm transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Center Stage: Giant Clickable Cartoon Girl + Live Spoken Subtitle */}
      <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 flex flex-col items-center py-3 sm:py-4">
        <div className="w-full max-w-2xl my-auto flex flex-col items-center gap-4 sm:gap-5">
          <div className="flex flex-col items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleBigCharacterClick}
              disabled={isSending}
              aria-label={characterHint}
              style={{ backgroundColor: MOOD_FRAME_BG[mood] }}
              className={`relative shrink-0 w-52 h-52 sm:w-64 sm:h-64 md:w-72 md:h-72 lg:w-[min(320px,39vh)] lg:h-[min(320px,39vh)] rounded-[2.25rem] overflow-hidden ring-4 transition-all duration-300 cursor-pointer active:scale-[0.97] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-blue-600 flex items-center justify-center p-1.5 ${MOOD_RING[mood]}`}
            >
              {imgFailed ? (
                <div className="w-full h-full flex items-center justify-center text-blue-600 bg-blue-50 rounded-[1.75rem]">
                  <UserRound className="w-24 h-24" />
                </div>
              ) : (
                <img
                  key={activeSrc}
                  src={activeSrc}
                  alt={`Cartoon girl Expense Buddy in ${mood} pose`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className={`w-full h-full object-contain rounded-[1.75rem] ${MOOD_ANIMATION[mood]}`}
                />
              )}
            </button>

          {/* Status & live voice bars */}
          <div className="flex items-center gap-2.5 min-h-[28px]">
            {(mood === 'speaking' || mood === 'listening') && (
              <span className="inline-flex items-end gap-[3px] h-5" aria-hidden="true">
                {[0, 0.14, 0.28, 0.08, 0.22].map((delay, i) => (
                  <span
                    key={i}
                    className={`w-[4px] rounded-full voice-bar ${
                      mood === 'speaking' ? 'bg-teal-600' : 'bg-blue-600'
                    }`}
                    style={{
                      height: `${i === 2 ? 20 : i === 1 || i === 3 ? 15 : 10}px`,
                      animationDelay: `${delay}s`,
                    }}
                  />
                ))}
              </span>
            )}
            <p className="text-sm sm:text-base font-semibold text-slate-700">
              {statusText}
            </p>
          </div>

          {/* Customize cartoon photo control */}
          <div className="flex items-center gap-3">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              className="sr-only"
              onChange={handleFileChange}
              aria-label="Upload your favorite cartoon character image"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              {customPhotoUrl ? 'Change character photo' : 'Use my favourite cartoon image'}
            </button>
            {customPhotoUrl && (
              <button
                type="button"
                onClick={() => {
                  setImgFailed(false);
                  setUploadError(null);
                  setCustomPhotoUrl(null);
                }}
                className="text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Use default
              </button>
            )}
          </div>
          {uploadError && (
            <p className="text-xs text-red-600 font-medium">{uploadError}</p>
          )}
        </div>

        {/* Live Subtitle Card */}
        <div className="w-full max-w-2xl bg-white/95 rounded-3xl p-5 sm:p-6 shadow-[0_6px_30px_rgba(15,23,42,0.06)] text-center space-y-2.5">
          {lastUserMsg && (
            <p className="text-xs sm:text-sm font-medium text-slate-500">
              You: &ldquo;{lastUserMsg.text}&rdquo;
            </p>
          )}

          <p
            aria-live="polite"
            className={`text-lg sm:text-2xl font-semibold font-display leading-snug ${
              lastReplyMsg?.role === 'error' ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {isSending
              ? 'Checking your expenses…'
              : lastReplyMsg?.text || 'Hi! Tap me and ask me anything about your expenses.'}
          </p>

          {lastReplyMsg && lastReplyMsg.role === 'assistant' && (
            <div className="pt-1 flex items-center justify-center gap-4 flex-wrap">
              {lastReplyMsg.id !== 'welcome' && (
                <p className="text-xs text-slate-500">
                  Tool used: {formatToolsLabel(lastReplyMsg.toolsUsed)}
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  if (isReplySpeaking) {
                    stopSpeaking();
                  } else {
                    void speakMessage(lastReplyMsg.text, lastReplyMsg.id, false);
                  }
                }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                {isReplySpeaking ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    Stop voice
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    Replay answer
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Quick tap prompts */}
        <div className="flex flex-wrap items-center justify-center gap-2 max-w-2xl">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isSending}
              onClick={() => void sendMessage(prompt, true)}
              className="min-h-[36px] px-3.5 rounded-xl bg-white/90 hover:bg-white text-xs sm:text-sm font-medium text-blue-700 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
        </div>
      </div>

      {/* Bottom Voice & Text Control Bar */}
      <footer className="w-full max-w-2xl mx-auto px-4 sm:px-6 pb-5 pt-2 shrink-0">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl p-2 shadow-[0_8px_30px_rgba(15,23,42,0.08)] flex items-center gap-2"
        >
          {micSupported && (
            <button
              type="button"
              onClick={() => toggleMicrophone(true)}
              disabled={isSending}
              aria-label={isListening ? 'Stop listening' : 'Speak your question'}
              aria-pressed={isListening}
              className={`w-12 h-12 rounded-xl inline-flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer disabled:opacity-50 ${
                isListening
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {isListening ? (
                <MicOff className="w-5 h-5" />
              ) : (
                <Mic className="w-5 h-5" />
              )}
            </button>
          )}

          <label htmlFor="big-screen-agent-input" className="sr-only">
            Ask Expense Buddy Agent a question
          </label>
          <input
            ref={textInputRef}
            id="big-screen-agent-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isListening ? 'Listening...' : 'Or type your question in ₹...'}
            disabled={isSending}
            maxLength={2000}
            className="flex-1 min-w-0 h-12 px-3 bg-transparent text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={isSending || !input.trim()}
            className="h-12 px-5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
        <p className="text-center text-[11px] text-slate-500 mt-2">
          {characterHint} · Answers always play aloud in rupee friend voice
        </p>
      </footer>
    </div>
  );
}
