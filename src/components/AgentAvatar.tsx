import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, RotateCcw, UserRound } from 'lucide-react';

export type AvatarMood = 'idle' | 'thinking' | 'speaking' | 'happy' | 'listening';

interface AgentAvatarProps {
  mood: AvatarMood;
  statusText: string;
  customPhotoUrl: string | null;
  onChangeCustomPhoto: (dataUrl: string | null) => void;
  onExpand?: () => void;
}

const POSE_IMAGES: Record<Exclude<AvatarMood, 'listening'>, string> = {
  idle: '/src/assets/images/avatar_girl_idle_1798535930733.jpg',
  thinking: '/src/assets/images/avatar_girl_thinking_1798535932294.jpg',
  speaking: '/src/assets/images/avatar_girl_speaking_1798535932224.jpg',
  happy: '/src/assets/images/avatar_girl_happy_1798535933452.jpg',
};

const MOOD_BG: Record<AvatarMood, string> = {
  idle: '#EEF4FF',
  thinking: '#FFF7EA',
  listening: '#EEF4FF',
  speaking: '#EBF8F7',
  happy: '#EEF4FF',
};

const MOOD_ANIMATION: Record<AvatarMood, string> = {
  idle: 'avatar-action-idle',
  thinking: 'avatar-action-thinking',
  listening: 'avatar-action-thinking',
  speaking: 'avatar-action-speaking',
  happy: 'avatar-action-happy',
};

const MOOD_ALT: Record<AvatarMood, string> = {
  idle: 'Cartoon girl Expense Buddy smiling and waving',
  thinking: 'Cartoon girl Expense Buddy thinking and checking expenses',
  listening: 'Cartoon girl Expense Buddy listening carefully',
  speaking: 'Cartoon girl Expense Buddy speaking happily',
  happy: 'Cartoon girl Expense Buddy celebrating with a thumbs-up and coin',
};

export function AgentAvatar({
  mood,
  statusText,
  customPhotoUrl,
  onChangeCustomPhoto,
  onExpand,
}: AgentAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const poseKey: Exclude<AvatarMood, 'listening'> =
    mood === 'listening' ? 'thinking' : mood;
  const activeSrc = customPhotoUrl || POSE_IMAGES[poseKey];

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Please pick an image file (PNG, JPG, or WebP).');
      return;
    }
    if (file.size > 1.5 * 1024 * 1024) {
      setUploadError('Please pick an image under 1.5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        setUploadError(null);
        setImgFailed(false);
        onChangeCustomPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div
      className="relative px-4 pt-3 pb-3 border-b border-slate-100 flex items-center gap-3.5 transition-colors duration-300 shrink-0"
      style={{ backgroundColor: MOOD_BG[mood] }}
    >
      {/* Hidden preload stack so pose switches are instant */}
      {!customPhotoUrl && (
        <div className="hidden" aria-hidden="true">
          {Object.values(POSE_IMAGES).map((src) => (
            <img key={src} src={src} alt="" referrerPolicy="no-referrer" />
          ))}
        </div>
      )}

      {/* Animated clickable cartoon girl portrait frame */}
      <button
        type="button"
        onClick={onExpand}
        aria-label="Open big screen speaking agent"
        style={{ backgroundColor: MOOD_BG[mood] }}
        className="relative w-20 h-20 sm:w-[88px] sm:h-[88px] rounded-2xl overflow-hidden shadow-[0_4px_14px_rgba(37,99,235,0.12)] hover:ring-2 hover:ring-blue-500 active:scale-[0.97] transition-all shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 p-1 flex items-center justify-center"
      >
        {imgFailed ? (
          <div className="w-full h-full flex items-center justify-center text-blue-600 bg-blue-50 rounded-xl">
            <UserRound className="w-9 h-9" />
          </div>
        ) : (
          <img
            key={activeSrc}
            src={activeSrc}
            alt={MOOD_ALT[mood]}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-contain rounded-xl ${MOOD_ANIMATION[mood]}`}
          />
        )}
      </button>

      {/* Name, action caption, and live voice wave bars */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="text-sm sm:text-base font-bold text-slate-900 font-display truncate">
            Expense Buddy Agent
          </p>
          {(mood === 'speaking' || mood === 'listening') && (
            <span
              className="inline-flex items-end gap-[2.5px] h-4 shrink-0"
              aria-hidden="true"
            >
              {[0, 0.16, 0.32, 0.1].map((delay, i) => (
                <span
                  key={i}
                  className={`w-[3px] rounded-full voice-bar ${
                    mood === 'speaking' ? 'bg-teal-600' : 'bg-blue-600'
                  }`}
                  style={{
                    height: `${i === 1 || i === 2 ? 14 : 9}px`,
                    animationDelay: `${delay}s`,
                  }}
                />
              ))}
            </span>
          )}
        </div>

        <p className="text-xs font-medium text-slate-600 mt-0.5 truncate">
          {statusText}
        </p>

        <div className="mt-2 flex items-center gap-1.5 flex-wrap">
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
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-800 hover:underline cursor-pointer"
          >
            <ImagePlus className="w-3 h-3" />
            {customPhotoUrl ? 'Change photo' : 'Use my cartoon image'}
          </button>
          {customPhotoUrl && (
            <button
              type="button"
              onClick={() => {
                setImgFailed(false);
                setUploadError(null);
                onChangeCustomPhoto(null);
              }}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer ml-1"
            >
              <RotateCcw className="w-3 h-3" />
              Default
            </button>
          )}
        </div>

        {uploadError && (
          <p className="text-[11px] text-red-600 mt-1">{uploadError}</p>
        )}
      </div>
    </div>
  );
}
