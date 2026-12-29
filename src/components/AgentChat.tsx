import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Maximize2,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Send,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AgentAvatar } from './AgentAvatar';
import { formatToolsLabel, type AgentChatController } from '../hooks/useAgentChat';

const QUICK_PROMPTS = [
  'Add ₹60 chai today',
  'Total spent today?',
  'How can I save money?',
];

interface AgentChatProps {
  agent: AgentChatController;
  onOpenBigScreen: () => void;
}

export function AgentChat({ agent, onOpenBigScreen }: AgentChatProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isSending]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isSending) return;
    const text = input;
    setInput('');
    void sendMessage(text);
  };

  const hasUserMessages = messages.some((m) => m.role === 'user');

  return (
    <section
      aria-label="Expense Buddy Agent chat"
      className="bg-white rounded-3xl shadow-[0_2px_16px_rgba(15,23,42,0.05)] flex flex-col h-[620px] lg:h-[calc(100vh-7.25rem)] lg:max-h-[760px] min-h-[520px] overflow-hidden"
    >
      {/* Animated clickable cartoon girl companion stage */}
      <AgentAvatar
        mood={mood}
        statusText={statusText}
        customPhotoUrl={customPhotoUrl}
        onChangeCustomPhoto={setCustomPhotoUrl}
        onExpand={onOpenBigScreen}
      />

      {/* Quiet controls strip: Voice auto-speak toggle + Big Screen + New chat */}
      <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between gap-2 shrink-0 bg-white">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={toggleAutoSpeak}
            aria-pressed={autoSpeak}
            className={`inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              autoSpeak
                ? 'bg-teal-50 text-teal-800 hover:bg-teal-100'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {autoSpeak ? (
              <>
                <Volume2 className="w-3.5 h-3.5" />
                Voice on
              </>
            ) : (
              <>
                <VolumeX className="w-3.5 h-3.5" />
                Muted
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenBigScreen}
            className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            Big screen
          </button>
        </div>

        {hasUserMessages && (
          <button
            type="button"
            onClick={() => {
              resetChat();
              setInput('');
            }}
            aria-label="Start a new chat"
            className="inline-flex items-center gap-1 min-h-[32px] px-2 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {/* Scrollable Message Thread */}
      <div
        className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4"
        aria-live="polite"
      >
        {messages.map((msg) => {
          if (msg.role === 'user') {
            return (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] bg-blue-600 text-white rounded-2xl rounded-br-md px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words">
                  {msg.text}
                </div>
              </div>
            );
          }

          if (msg.role === 'error') {
            return (
              <div key={msg.id} className="flex justify-start">
                <div className="max-w-[90%] bg-red-50 text-red-700 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm leading-relaxed">
                  {msg.text}
                </div>
              </div>
            );
          }

          const isThisSpeaking = speakingMsgId === msg.id;

          return (
            <div key={msg.id} className="flex flex-col items-start gap-1">
              <div className="max-w-[90%] bg-slate-100 text-slate-900 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words">
                {msg.text}
              </div>
              <div className="flex items-center gap-2.5 pl-1 flex-wrap">
                {msg.id !== 'welcome' && (
                  <p className="text-[11px] text-slate-500">
                    Tool used: {formatToolsLabel(msg.toolsUsed)}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isThisSpeaking) {
                      stopSpeaking();
                    } else {
                      void speakMessage(msg.text, msg.id, false);
                    }
                  }}
                  aria-label={isThisSpeaking ? 'Stop speaking' : 'Play voice reply'}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                >
                  {isThisSpeaking ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Play className="w-3 h-3 fill-current" />
                      Speak
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}

        {!hasUserMessages && (
          <div className="pt-1 flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void sendMessage(prompt)}
                className="text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}

        {isSending && (
          <div className="flex flex-col items-start gap-1">
            <div className="bg-slate-100 text-slate-500 rounded-2xl rounded-bl-md px-3.5 py-2.5 text-sm">
              Checking your expenses…
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Single Text Box + Optional Mic + Send Button */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 border-t border-slate-100 bg-white flex items-center gap-2 shrink-0"
      >
        <label htmlFor="agent-chat-input" className="sr-only">
          Message Expense Buddy Agent
        </label>
        <input
          id="agent-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isListening ? 'Listening...' : 'Ask or add an expense in ₹...'}
          disabled={isSending}
          maxLength={2000}
          className="flex-1 min-w-0 h-11 px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-100 transition-colors disabled:opacity-60"
        />
        {micSupported && (
          <button
            type="button"
            onClick={() => toggleMicrophone(false)}
            disabled={isSending}
            aria-label={isListening ? 'Stop listening' : 'Speak your question'}
            aria-pressed={isListening}
            className={`w-11 h-11 rounded-xl inline-flex items-center justify-center transition-colors shrink-0 cursor-pointer disabled:opacity-50 ${
              isListening
                ? 'bg-red-600 hover:bg-red-700 text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            {isListening ? (
              <MicOff className="w-4 h-4" />
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>
        )}
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors shrink-0 cursor-pointer disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </form>
    </section>
  );
}
