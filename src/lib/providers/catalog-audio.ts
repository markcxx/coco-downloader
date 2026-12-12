const formats = /\.(mp3|flac|wav|ogg|oga|opus|m4a)$/i;

export function originalFormat(filename?: string) {
  const ext = filename?.match(formats)?.[1]?.toLowerCase();
  return ext === 'oga' ? 'ogg' : ext;
}

export function formatSeconds(value?: number) {
  if (!Number.isFinite(value) || !value || value < 0) return undefined;
  const seconds = Math.floor(value);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
