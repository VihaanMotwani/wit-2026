import { useCallback } from 'react';

export const useTTS = () => {
    const speak = useCallback((text: string, onEnd?: () => void) => {
        if ('speechSynthesis' in window) {
            const utterance = new SpeechSynthesisUtterance(text);
            // Select a clear voice if available
            const voices = window.speechSynthesis.getVoices();
            const preferredVoice = voices.find(v => v.lang.includes('en') && v.name.includes('Google')) || voices[0];
            if (preferredVoice) utterance.voice = preferredVoice;

            utterance.rate = 1.0;
            utterance.pitch = 1.0;

            utterance.onend = () => {
                if (onEnd) onEnd();
            };

            window.speechSynthesis.cancel(); // Cancel previous
            window.speechSynthesis.speak(utterance);
        } else {
            // Fallback if no TTS
            if (onEnd) onEnd();
        }
    }, []);

    return { speak };
};
