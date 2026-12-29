import { useCallback, useEffect, useRef, useState } from 'react';
import type { Expense } from '../types/expense';
import { getTodayISO } from '../utils/format';
import type { AvatarMood } from '../components/AgentAvatar';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'error';
  text: string;
  toolsUsed?: string[];
  createdAt: number;
}

interface HistoryEntry {
  role: 'user' | 'model';
  text: string;
}

interface AgentApiResponse {
  reply?: string;
  toolsUsed?: string[];
  addedExpenses?: Expense[];
  updatedHistory?: HistoryEntry[];
  error?: string;
}

interface SpeakApiResponse {
  audioBase64?: string;
  mimeType?: string;
  error?: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult:
    | ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void)
    | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

const STORAGE_MESSAGES_KEY = 'expense_buddy_agent_messages_v1';
const STORAGE_HISTORY_KEY = 'expense_buddy_agent_history_v1';
const STORAGE_AUTOSPEAK_KEY = 'expense_buddy_agent_autospeak_v1';
const STORAGE_CUSTOM_AVATAR_KEY = 'expense_buddy_agent_avatar_v1';

export const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Hi! Tap me and ask about your rupees, or tell me an expense to add.',
  toolsUsed: [],
  createdAt: 0,
};

function loadMessages(): ChatMessage[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_MESSAGES_KEY);
    if (!raw) return [WELCOME_MESSAGE];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.filter(
        (m): m is ChatMessage =>
          Boolean(m) &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant' || m.role === 'error') &&
          typeof m.text === 'string'
      );
    }
    return [WELCOME_MESSAGE];
  } catch {
    return [WELCOME_MESSAGE];
  }
}

function loadHistory(): HistoryEntry[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (h): h is HistoryEntry =>
          Boolean(h) &&
          (h.role === 'user' || h.role === 'model') &&
          typeof h.text === 'string'
      );
    }
    return [];
  } catch {
    return [];
  }
}

function loadAutoSpeak(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_AUTOSPEAK_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

function loadCustomAvatar(): string | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_CUSTOM_AVATAR_KEY);
    if (raw && raw.startsWith('data:image/')) return raw;
    return null;
  } catch {
    return null;
  }
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function formatToolsLabel(toolsUsed?: string[]): string {
  if (!toolsUsed || toolsUsed.length === 0) return 'none';
  return Array.from(new Set(toolsUsed)).join(', ');
}

interface UseAgentChatOptions {
  expenses: Expense[];
  onExpensesAdded: (added: Expense[]) => void;
}

export function useAgentChat({ expenses, onExpensesAdded }: UseAgentChatOptions) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => loadMessages());
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [autoSpeak, setAutoSpeak] = useState<boolean>(() => loadAutoSpeak());
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string | null>(() =>
    loadCustomAvatar()
  );
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [mood, setMood] = useState<AvatarMood>('idle');
  const [statusText, setStatusText] = useState('Tap her or type to chat in ₹');

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const moodTimerRef = useRef<number | null>(null);

  const micSupported = getSpeechRecognitionCtor() !== null;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_MESSAGES_KEY, JSON.stringify(messages));
    } catch {
      // Ignore storage errors
    }
  }, [messages]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_AUTOSPEAK_KEY, String(autoSpeak));
    } catch {
      // Ignore storage errors
    }
  }, [autoSpeak]);

  useEffect(() => {
    try {
      if (customPhotoUrl) {
        window.localStorage.setItem(STORAGE_CUSTOM_AVATAR_KEY, customPhotoUrl);
      } else {
        window.localStorage.removeItem(STORAGE_CUSTOM_AVATAR_KEY);
      }
    } catch {
      // Ignore quota errors
    }
  }, [customPhotoUrl]);

  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMsgId(null);
    setMood('idle');
    setStatusText('Tap her or type to chat in ₹');
  }, []);

  useEffect(() => {
    return () => {
      if (moodTimerRef.current !== null) {
        window.clearTimeout(moodTimerRef.current);
      }
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, [stopSpeaking]);

  const speakWithBrowserFallback = useCallback(
    (text: string, messageId: string, afterMood: AvatarMood = 'idle') => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setSpeakingMsgId(null);
        setMood(afterMood);
        setStatusText(
          afterMood === 'happy'
            ? 'Added to your list!'
            : 'Tap her or type to chat in ₹'
        );
        return;
      }

      window.speechSynthesis.cancel();
      const spokenText = text.replace(/₹\s*/g, 'rupees ');
      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.rate = 1.02;
      utterance.pitch = 1.1;

      const voices = window.speechSynthesis.getVoices();
      const femaleVoice =
        voices.find(
          (v) =>
            v.lang.startsWith('en-IN') &&
            /female|neerja|heera|raveena|priya|aditi/i.test(v.name)
        ) ??
        voices.find((v) =>
          /female|samantha|victoria|karen|zira|aria|google us english/i.test(v.name)
        );
      if (femaleVoice) utterance.voice = femaleVoice;

      utterance.onstart = () => {
        setSpeakingMsgId(messageId);
        setMood('speaking');
        setStatusText('Speaking to you...');
      };
      utterance.onend = () => {
        setSpeakingMsgId(null);
        setMood(afterMood);
        setStatusText(
          afterMood === 'happy'
            ? 'Added to your list!'
            : 'Tap her or type to chat in ₹'
        );
        if (afterMood === 'happy') {
          if (moodTimerRef.current !== null) window.clearTimeout(moodTimerRef.current);
          moodTimerRef.current = window.setTimeout(() => {
            setMood('idle');
            setStatusText('Tap her or type to chat in ₹');
          }, 2600);
        }
      };
      utterance.onerror = () => {
        setSpeakingMsgId(null);
        setMood('idle');
        setStatusText('Tap her or type to chat in ₹');
      };

      window.speechSynthesis.speak(utterance);
    },
    []
  );

  const speakMessage = useCallback(
    async (text: string, messageId: string, celebrateAfter = false) => {
      stopSpeaking();
      const afterMood: AvatarMood = celebrateAfter ? 'happy' : 'idle';
      setSpeakingMsgId(messageId);
      setMood('speaking');
      setStatusText('Speaking to you...');

      try {
        const res = await fetch('/api/speak', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });

        if (!res.ok) {
          speakWithBrowserFallback(text, messageId, afterMood);
          return;
        }

        const data = (await res.json()) as SpeakApiResponse;
        if (!data.audioBase64) {
          speakWithBrowserFallback(text, messageId, afterMood);
          return;
        }

        const binary = window.atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i += 1) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;

        const audio = new Audio(url);
        audioRef.current = audio;

        audio.onended = () => {
          setSpeakingMsgId(null);
          if (audioUrlRef.current === url) {
            URL.revokeObjectURL(url);
            audioUrlRef.current = null;
          }
          setMood(afterMood);
          setStatusText(
            celebrateAfter ? 'Added to your list!' : 'Tap her or type to chat in ₹'
          );
          if (celebrateAfter) {
            if (moodTimerRef.current !== null) window.clearTimeout(moodTimerRef.current);
            moodTimerRef.current = window.setTimeout(() => {
              setMood('idle');
              setStatusText('Tap her or type to chat in ₹');
            }, 2600);
          }
        };

        audio.onerror = () => {
          speakWithBrowserFallback(text, messageId, afterMood);
        };

        await audio.play();
      } catch {
        speakWithBrowserFallback(text, messageId, afterMood);
      }
    },
    [stopSpeaking, speakWithBrowserFallback]
  );

  const sendMessage = useCallback(
    async (rawText: string, forceSpeak = false) => {
      const text = rawText.trim();
      if (!text || isSending) return;

      stopSpeaking();
      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        text,
        createdAt: Date.now(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setIsSending(true);
      setMood('thinking');
      setStatusText('Checking your expenses...');

      try {
        const response = await fetch('/api/agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: text,
            expenses,
            history,
            todayISO: getTodayISO(),
          }),
        });

        const data = (await response.json().catch(() => ({}))) as AgentApiResponse;

        if (!response.ok) {
          setMessages((prev) => [
            ...prev,
            {
              id: `err-${Date.now()}`,
              role: 'error',
              text:
                data.error ||
                'Something went wrong talking to Expense Buddy Agent. Please try again.',
              createdAt: Date.now(),
            },
          ]);
          setMood('idle');
          setStatusText('Tap her to try again');
          return;
        }

        const didAddExpense =
          Array.isArray(data.addedExpenses) && data.addedExpenses.length > 0;
        if (didAddExpense && data.addedExpenses) {
          onExpensesAdded(data.addedExpenses);
        }

        if (Array.isArray(data.updatedHistory)) {
          setHistory(data.updatedHistory);
        }

        const replyText = data.reply?.trim() || 'Done!';
        const botMsgId = `bot-${Date.now()}`;

        setMessages((prev) => [
          ...prev,
          {
            id: botMsgId,
            role: 'assistant',
            text: replyText,
            toolsUsed: Array.isArray(data.toolsUsed) ? data.toolsUsed : [],
            createdAt: Date.now(),
          },
        ]);

        if (autoSpeak || forceSpeak) {
          void speakMessage(replyText, botMsgId, didAddExpense);
        } else if (didAddExpense) {
          setMood('happy');
          setStatusText('Added to your list!');
          if (moodTimerRef.current !== null) window.clearTimeout(moodTimerRef.current);
          moodTimerRef.current = window.setTimeout(() => {
            setMood('idle');
            setStatusText('Tap her or type to chat in ₹');
          }, 2800);
        } else {
          setMood('idle');
          setStatusText('Tap her or type to chat in ₹');
        }
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `err-${Date.now()}`,
            role: 'error',
            text: 'Could not reach the server. Please check your connection and try again.',
            createdAt: Date.now(),
          },
        ]);
        setMood('idle');
        setStatusText('Tap her to try again');
      } finally {
        setIsSending(false);
      }
    },
    [
      isSending,
      stopSpeaking,
      expenses,
      history,
      onExpensesAdded,
      autoSpeak,
      speakMessage,
    ]
  );

  const toggleMicrophone = useCallback(
    (forceSpeakOnReply = false) => {
      if (isListening) {
        recognitionRef.current?.stop();
        setIsListening(false);
        setMood('idle');
        setStatusText('Tap her or type to chat in ₹');
        return;
      }

      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) return;

      stopSpeaking();
      const recognition = new Ctor();
      recognition.lang = 'en-IN';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;

      setIsListening(true);
      setMood('listening');
      setStatusText('Listening... speak your question');

      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript?.trim() ?? '';
        setIsListening(false);
        if (transcript) {
          void sendMessage(transcript, forceSpeakOnReply);
        } else {
          setMood('idle');
          setStatusText('Tap her or type to chat in ₹');
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
        setMood('idle');
        setStatusText('Could not hear clearly — tap again or type below');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    },
    [isListening, stopSpeaking, sendMessage]
  );

  const toggleAutoSpeak = useCallback(() => {
    setAutoSpeak((prev) => {
      if (prev) stopSpeaking();
      return !prev;
    });
  }, [stopSpeaking]);

  const resetChat = useCallback(() => {
    stopSpeaking();
    setMessages([WELCOME_MESSAGE]);
    setHistory([]);
  }, [stopSpeaking]);

  return {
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
  };
}

export type AgentChatController = ReturnType<typeof useAgentChat>;
