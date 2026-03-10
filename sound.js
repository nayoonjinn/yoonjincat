// sound.js - Cosmic Cat Minigame Audio System (Web Audio API)

const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;

// Initialize audio context only after user interaction
window.initAudio = function() {
    if (!audioCtx) {
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

// Play a short synth tone for sound effects
window.playTone = function(freq, type, duration, vol = 0.1) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.type = type; // 'sine', 'square', 'sawtooth', 'triangle'
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    
    // Envelope
    gainNode.gain.setValueAtTime(0, audioCtx.currentTime);
    gainNode.gain.linearRampToValueAtTime(vol, audioCtx.currentTime + 0.05);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc.start();
    osc.stop(audioCtx.currentTime + duration);
}

// Sound Effects
window.sfx = {
    coin: () => {
        window.playTone(987.77, 'sine', 0.1, 0.1); // B5
        setTimeout(() => window.playTone(1318.51, 'sine', 0.2, 0.1), 100); // E6
    },
    hit: () => {
        window.playTone(150, 'sawtooth', 0.3, 0.2);
        setTimeout(() => window.playTone(100, 'square', 0.2, 0.2), 50);
    },
    powerup: () => {
        window.playTone(440, 'triangle', 0.1);
        setTimeout(() => window.playTone(554.37, 'triangle', 0.1), 100);
        setTimeout(() => window.playTone(659.25, 'triangle', 0.3), 200);
    },
    gameOver: () => {
        window.playTone(300, 'sawtooth', 0.5, 0.2);
        setTimeout(() => window.playTone(250, 'sawtooth', 0.5, 0.2), 300);
        setTimeout(() => window.playTone(200, 'sawtooth', 1.0, 0.2), 600);
    }
};

// Simple BGM sequence
let bgmOsc;
let bgmInterval;
const melody = [
    261.63, 0, 329.63, 0, 392.00, 0, 329.63, 0, // C E G E
    440.00, 0, 392.00, 0, 349.23, 0, 293.66, 0  // A G F D
];
let noteIndex = 0;

window.startBGM = function() {
    if (!audioCtx) window.initAudio();
    window.stopBGM(); // Ensure no duplicates
    
    bgmInterval = setInterval(() => {
        if (!audioCtx) return;
        const note = melody[noteIndex];
        if (note > 0) {
            window.playTone(note, 'sine', 0.2, 0.05); // Quiet BGM
        }
        noteIndex = (noteIndex + 1) % melody.length;
    }, 250); // 16th notes at roughly 120bpm
}

window.stopBGM = function() {
    if (bgmInterval) {
        clearInterval(bgmInterval);
        bgmInterval = null;
    }
}
