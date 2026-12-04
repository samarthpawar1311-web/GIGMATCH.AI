// VoiceHire AI Speech Recognition (STT) and Speech Synthesis (TTS) Engine
// Uses native Browser Web Speech API with multilingual support (en-IN, hi-IN, mr-IN)
// Modular design allows plug-and-play with external speech clouds if needed

class VoiceHireVoiceService {
  constructor() {
    this.recognition = null;
    this.synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    this.isListening = false;
    this.isSpeaking = false;
    this.currentUtterance = null;
    this.isMuted = false;
    this.voicesLoaded = false;
    this.cachedVoices = [];

    this.initRecognition();
    this.initVoices();
  }

  initRecognition() {
    if (typeof window === "undefined") return;

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      this.recognition = new SpeechRecognition();
      this.recognition.continuous = false; // Turn-by-turn conversational interaction
      this.recognition.interimResults = true;
      this.recognition.maxAlternatives = 1;
    }
  }

  initVoices() {
    if (!this.synth) return;

    const loadVoices = () => {
      this.cachedVoices = this.synth.getVoices();
      if (this.cachedVoices.length > 0) {
        this.voicesLoaded = true;
      }
    };

    loadVoices();
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }

  isSpeechRecognitionSupported() {
    return Boolean(this.recognition);
  }

  isSpeechSynthesisSupported() {
    return Boolean(this.synth);
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    if (this.isMuted) {
      this.stopSpeaking();
    }
  }

  // Start Speech-To-Text Recognition
  startListening({
    lang = "en-IN",
    onInterim = () => {},
    onFinal = () => {},
    onError = () => {},
    onEnd = () => {}
  } = {}) {
    if (!this.recognition) {
      onError({ error: "not_supported", message: "Speech recognition is not supported in this browser." });
      return false;
    }

    // If currently speaking, interrupt it before listening
    this.stopSpeaking();

    // Abort any ongoing listening session cleanly
    try {
      this.recognition.abort();
    } catch (e) {
      // ignore
    }

    this.recognition.lang = lang;
    this.isListening = true;

    let finalTranscript = "";

    this.recognition.onstart = () => {
      this.isListening = true;
    };

    this.recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcriptPart = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcriptPart;
        } else {
          interim += transcriptPart;
        }
      }

      if (interim) {
        onInterim(interim);
      }
      if (finalTranscript) {
        onFinal(finalTranscript.trim());
      }
    };

    this.recognition.onerror = (event) => {
      this.isListening = false;
      let msg = "Microphone error";
      if (event.error === "not-allowed") {
        msg = "Microphone access was denied. Please allow microphone permissions in your browser.";
      } else if (event.error === "no-speech") {
        msg = "No speech detected. You can speak again or type.";
      } else if (event.error === "network") {
        msg = "Network issue with voice recognition. Falling back to text.";
      }
      onError({ error: event.error, message: msg });
    };

    this.recognition.onend = () => {
      this.isListening = false;
      onEnd(finalTranscript ? finalTranscript.trim() : "");
    };

    try {
      this.recognition.start();
      return true;
    } catch (err) {
      this.isListening = false;
      onError({ error: "start_failed", message: err.message });
      return false;
    }
  }

  stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch (e) {
        // ignore
      }
    }
    this.isListening = false;
  }

  // Text-To-Speech Synthesis with Language Matching
  speakText(text, {
    lang = "en-IN",
    rate = 1.0,
    pitch = 1.0,
    onStart = () => {},
    onEnd = () => {},
    onError = () => {}
  } = {}) {
    if (!this.synth || this.isMuted || !text) return;

    // Clean text: strip markdown bold/bullet markers for clear spoken pronunciation
    const cleanSpeech = text
      .replace(/\*\*(.*?)\*\*/g, "$1")
      .replace(/\*(.*?)\*/g, "$1")
      .replace(/#+/g, "")
      .replace(/[`_]/g, "")
      .replace(/\[(.*?)\]\(.*?\)/g, "$1")
      .replace(/•/g, "")
      .trim();

    if (!cleanSpeech) return;

    this.stopSpeaking();

    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = pitch;

    // Attempt to pick optimal accent/language voice (prioritizing natural/Google voices)
    if (this.cachedVoices.length === 0 && this.synth.getVoices) {
      this.cachedVoices = this.synth.getVoices();
    }

    const targetLangPrefix = lang.split("-")[0].toLowerCase();
    
    // Sort available voices: prioritize high-quality natural/Google voices
    const isQualityVoice = (v) => {
      const name = (v.name || "").toLowerCase();
      return name.includes("natural") || name.includes("google") || name.includes("neural") || name.includes("online");
    };

    const exactQuality = this.cachedVoices.find(v => v.lang.toLowerCase() === lang.toLowerCase() && isQualityVoice(v));
    const exactAny = this.cachedVoices.find(v => v.lang.toLowerCase() === lang.toLowerCase());
    const prefixQuality = this.cachedVoices.find(v => v.lang.toLowerCase().startsWith(targetLangPrefix) && isQualityVoice(v));
    const prefixAny = this.cachedVoices.find(v => v.lang.toLowerCase().startsWith(targetLangPrefix));

    const optimalVoice = exactQuality || exactAny || prefixQuality || prefixAny;
    if (optimalVoice) {
      utterance.voice = optimalVoice;
    }

    utterance.onstart = () => {
      this.isSpeaking = true;
      this.currentUtterance = utterance;
      onStart();
    };

    utterance.onend = () => {
      this.isSpeaking = false;
      this.currentUtterance = null;
      onEnd();
    };

    utterance.onerror = (e) => {
      this.isSpeaking = false;
      this.currentUtterance = null;
      onError(e);
    };

    try {
      this.synth.speak(utterance);
    } catch (e) {
      this.isSpeaking = false;
      onError(e);
    }
  }

  stopSpeaking() {
    if (this.synth) {
      try {
        this.synth.cancel();
      } catch (e) {
        // ignore
      }
    }
    this.isSpeaking = false;
    this.currentUtterance = null;
  }
}

export const voiceService = new VoiceHireVoiceService();
