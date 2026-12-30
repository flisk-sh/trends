// The microphone of the search box: a person talks, and it types (flisk-sh/flisk-inference ADR 0010).
// The listening is done by public/voice-mic.js, the shared Flisk mic (copied from flisk-sh/gel), in a frame of Flisk Inference.
import { useEffect, useRef, type RefObject } from 'react';
import { IconButton } from '@astryxdesign/core/IconButton';
import { MicrophoneIcon } from '@heroicons/react/24/outline';

declare global {
  interface Window { voiceMic?: (button: HTMLElement, box: HTMLInputElement) => (() => void) | undefined }
}

/** `around`: the element that holds the box. */
export function Mic({ around }: { around: RefObject<HTMLElement | null> }) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const at = button.current;
    const box = around.current?.querySelector('input');
    if (!at || !box) return;
    // React holds the words of the box: it hears of each one, so it does not put the old ones back.
    at.dataset.voiceLive = '';
    // What the mic says goes above the box: the list of found things opens under it.
    at.dataset.voiceSay = '#voice-say';
    return window.voiceMic?.(at, box);
  }, [around]);
  return <IconButton ref={button} label="Talk" variant="ghost" size="lg" icon={<MicrophoneIcon />} />;
}
