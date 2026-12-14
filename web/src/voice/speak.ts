// Plays one stored bot message, by id, through our server. One clip at a time; the blob URL
// is freed as soon as playback ends or is stopped.
import { api } from "../api/client";

let current: { audio: HTMLAudioElement; url: string; onEnd: () => void } | null = null;

export function stopPlayback(): void {
  if (!current) return;
  const { audio, url, onEnd } = current;
  current = null;
  audio.pause();
  audio.removeAttribute("src");
  URL.revokeObjectURL(url);
  onEnd();
}

/** Resolves once playback has started, with whether only the first part is read.
 *  Throws VoiceUnavailable (or a play error) on failure. */
export async function playMessage(messageId: string, onEnd: () => void): Promise<{ truncated: boolean }> {
  stopPlayback();
  const { audio: blob, truncated } = await api.speak(messageId);
  const url = URL.createObjectURL(blob);
  const audio = new Audio();
  current = { audio, url, onEnd };
  audio.onended = () => {
    if (current?.audio === audio) stopPlayback();
  };
  audio.onerror = () => {
    if (current?.audio === audio) stopPlayback();
  };
  audio.src = url;
  try {
    await audio.play();
  } catch (err) {
    if (current?.audio === audio) stopPlayback();
    throw err;
  }
  return { truncated };
}
