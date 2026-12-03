import * as Speech from 'expo-speech';
import { useCallback, useRef, useState } from 'react';
import { Platform } from 'react-native';

export const speechLanguages = { en: 'en-KE', sw: 'sw-KE', fr: 'fr-FR', es: 'es-ES', pt: 'pt-PT' };

export function appendDictation(draft: string, transcript: string) {
  return [draft.trim(), transcript].filter(Boolean).join(' ').slice(0, 3000);
}

type VoiceStatus = 'idle' | 'starting' | 'listening' | 'finishing';
type Recording = {
  subscriptions: { remove: () => void }[];
  transcript: string;
  stop?: () => void;
  abort?: () => void;
};

function removeListeners(recording: Recording) {
  recording.subscriptions.forEach(subscription => subscription.remove());
}

export function useChatVoice() {
  const recording = useRef<Recording | undefined>(undefined);
  const playback = useRef<{ id: string } | undefined>(undefined);
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [speaking, setSpeaking] = useState<string>();
  const [voiceNotice, setVoiceNotice] = useState('');
  const [transcriptPreview, setTranscriptPreview] = useState('');

  const cancelDictation = useCallback(() => {
    const attempt = recording.current;
    if (!attempt) return;
    recording.current = undefined;
    removeListeners(attempt);
    try { attempt.abort?.(); } catch { /* The recognizer may have already stopped. */ }
    setTranscriptPreview('');
    setStatus('idle');
  }, []);

  const stopSpeaking = useCallback(async () => {
    if (!playback.current) return;
    playback.current = undefined;
    setSpeaking(undefined);
    await Speech.stop().catch(() => {});
  }, []);

  const stopVoice = useCallback(() => {
    cancelDictation();
    void stopSpeaking();
  }, [cancelDictation, stopSpeaking]);

  const readReply = useCallback(async (id: string, text: string) => {
    if (recording.current || !text.trim()) return;
    if (playback.current?.id === id) {
      await stopSpeaking();
      return;
    }
    const replacePlayback = !!playback.current;
    const attempt = { id };
    playback.current = attempt;
    setSpeaking(id);
    setVoiceNotice('');
    const finish = () => {
      if (playback.current !== attempt) return;
      playback.current = undefined;
      setSpeaking(undefined);
    };
    const fail = () => {
      if (playback.current !== attempt) return;
      setVoiceNotice('Could not read this reply aloud. The text is available in the chat.');
      finish();
    };
    try {
      if (Platform.OS === 'web' && (typeof window.speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined')) {
        fail();
        return;
      }
      if (replacePlayback) await Speech.stop();
      if (playback.current !== attempt) return;
      Speech.speak(text.slice(0, Speech.maxSpeechInputLength), { language: 'en', onDone: finish, onStopped: finish, onError: fail });
    } catch {
      fail();
    }
  }, [stopSpeaking]);

  async function startDictation(lang: string, onTranscript: (text: string) => void, showInterim = false) {
    if (recording.current) return;
    const attempt: Recording = { subscriptions: [], transcript: '' };
    recording.current = attempt;
    setStatus('starting');
    setVoiceNotice('');
    setTranscriptPreview('');

    const finish = () => {
      if (recording.current !== attempt) return false;
      recording.current = undefined;
      removeListeners(attempt);
      setStatus('idle');
      setTranscriptPreview('');
      return true;
    };

    try {
      if (playback.current) await stopSpeaking();
      const { ExpoSpeechRecognitionModule: recognizer } = await import('expo-speech-recognition');
      if (recording.current !== attempt) return;
      if (!recognizer.isRecognitionAvailable()) {
        if (finish()) setVoiceNotice('Voice input is unavailable on this device or browser. You can still type your message.');
        return;
      }
      if (Platform.OS !== 'web') {
        const permission = await recognizer.requestPermissionsAsync();
        if (recording.current !== attempt) return;
        if (!permission.granted) {
          if (finish()) setVoiceNotice('Allow microphone and speech recognition access to use voice input.');
          return;
        }
      }
      attempt.stop = () => recognizer.stop();
      attempt.abort = () => recognizer.abort();
      attempt.subscriptions.push(
        recognizer.addListener('start', () => {
          if (recording.current === attempt) setStatus('listening');
        }),
        recognizer.addListener('result', event => {
          const text = event.results[0]?.transcript.trim();
          if (recording.current !== attempt || !text) return;
          if (event.isFinal) attempt.transcript = text;
          if (showInterim) setTranscriptPreview(text);
        }),
        recognizer.addListener('end', () => {
          if (!finish()) return;
          if (attempt.transcript) {
            onTranscript(attempt.transcript);
            setVoiceNotice('Review your voice message, then send it.');
          } else setVoiceNotice('No speech was recognized. Try again.');
        }),
        recognizer.addListener('error', event => {
          if (!finish()) return;
          setVoiceNotice(event.error === 'not-allowed' || event.error === 'service-not-allowed'
            ? 'Allow microphone and speech recognition access to use voice input.'
            : event.error === 'no-speech' ? 'No speech was recognized. Try again.' : 'Voice input could not transcribe your message. Try again or type it instead.');
        }),
      );
      recognizer.start({ lang, interimResults: showInterim, continuous: false });
    } catch {
      if (recording.current === attempt) {
        cancelDictation();
        setVoiceNotice('Voice input is unavailable in this app build or browser. You can still type your message.');
      }
    }
  }

  function finishDictation() {
    const attempt = recording.current;
    if (!attempt?.stop) return;
    setStatus('finishing');
    try { attempt.stop(); }
    catch {
      cancelDictation();
      setVoiceNotice('Could not finish voice input. Try again.');
    }
  }

  return { status, speaking, voiceNotice, transcriptPreview, setVoiceNotice, startDictation, finishDictation, readReply, stopSpeaking, stopVoice };
}
