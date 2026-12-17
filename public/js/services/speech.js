const LANG_CODE_MAP = {
    en: 'en-IN',
    hi: 'hi-IN',
    gu: 'gu-IN',
    ta: 'ta-IN',
    te: 'te-IN',
    bn: 'bn-IN'
};

export function createVoiceController({ onTranscript, onStateChange }) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return null;

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    let isListening = false;

    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        recognition.stop();
        onTranscript(transcript);
    };

    recognition.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        let errorMessage = 'An error occurred with voice input.';
        if (event.error === 'not-allowed') {
            errorMessage = 'Microphone access was denied. Please allow microphone access in your browser settings.';
        } else if (event.error === 'no-speech') {
            errorMessage = 'No speech was detected. Please try again.';
        }
        alert(errorMessage);
    };

    recognition.onend = () => {
        if (isListening) {
            isListening = false;
            onStateChange(false);
        }
    };

    return {
        toggle(language) {
            if (isListening) {
                recognition.stop();
                return;
            }
            recognition.lang = LANG_CODE_MAP[language] || 'en-IN';
            try {
                recognition.start();
                isListening = true;
                onStateChange(true);
            } catch (err) {
                console.error('Voice recognition start error:', err);
                alert('Could not start voice recognition. Please check microphone permissions.');
            }
        }
    };
}
