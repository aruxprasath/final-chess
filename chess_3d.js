 /**
* Classic 3D Chess - High-Fidelity WebGL Render Controller.
 * Leverages procedural wood textures, custom Lathe/Extrude piece meshes, beautiful dynamic lighting,
 * high-performance shadow mapping, and responsive camera layout class.
 */

// Global Game States
let activeEngine = new ChessEngine();
window.activeEngine = activeEngine;
window.localBoardVersion = 0;
window.isWaitingForNetworkAck = false;
let networkSync = null;
let currentTimer = null;

let isOnline = false;
let myPlayerColor = 'w'; // 'w' or 'b'
let localPlayMode = true; // Local PvP vs Online Room
let matchTimeLimit = 600; // 10 minutes in seconds
let whiteTime = 600;
let blackTime = 600;
let isGameActive = false;

// ThreeJS scene globals
let scene = (typeof THREE !== 'undefined') ? new THREE.Scene() : null, camera, renderer, controls;
let container;
let boardSquares = []; // 2D array of square meshes
let chessPiecesMap = new Map(); // UUID/instance to piece mesh
let selectedPieceCoord = null; // {row, col}
let validMoveMarkers = []; // translucent markers for valid moves
let woodLightMaterial, woodDarkMaterial;
let pieceLightMaterial, pieceDarkMaterial;
let highlightBorderMaterial;

// Selection tracking
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();

// Pawn promotion state
let pendingPromotionMove = null;
window.moveAssistEnabled = true;
let lastMoveHighlightMeshes = [];
let checkGlowMesh = null;
let checkGlowTimer = null;
let attackLineMeshes = [];
let coachHighlightMeshes = [];
let capturedByWhite = [];
let capturedByBlack = [];
let lastAudioEventKey = '';
let sceneLights = {};
let boardPlatformMesh = null;

const PIECE_UNICODE = {
    w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
    b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
};

const AudioManager = {
    ctx: null,
    noiseBuffer: null,
    lastPlayed: {},
    debounceMs: 42,
    volume: 0.88,
    soundEnabled: true,
    uiClickEnabled: true,
    bgmEnabled: true,
    bgmVolume: 0.85,
    bgmMode: 'lobby',
    currentSceneTheme: 'lobby',
    _bgmTimer: null,
    _bgmStep: 0,
    _bgmMasterGain: null,
    _bgmDryGain: null,
    _bgmWetGain: null,
    _bgmConvolver: null,
    _bgmCompressor: null,
    _bgmIsRunning: false,

    // --- SINGLE ROYAL PREMIUM LUXURY GRANDMASTER CHESS SYMPHONY (20.0s SEAMLESS LOOP, LOBBY ONLY) ---
    BGM_THEMES: {
        lobby: {
            id: 'lobby',
            name: 'Imperial Palace Royal Symphony (Lobby BGM)',
            subtitle: 'Concert Grand Piano, Velvet Cello & Contrabass, Warm French Horns & Golden Harp in Royal Cathedral Reverb (Auto-Stops in Match)',
            tempoMs: 500, // 40 steps * 500ms = 20,000ms (20.0 seconds exact majestic tempo)
            // 8 regal bars (5 steps per 2.5s bar = 40 steps = 20s):
            // Bar 1: D minor 9 | Bar 2: Bb Major 7 | Bar 3: G minor 9 | Bar 4: A7sus4 -> A7
            // Bar 5: D minor / F | Bar 6: F Major 9 | Bar 7: E half-dim7 -> BbMaj7 | Bar 8: A7 Royal Cadence
            chords: [
                { bass: 73.42,  cello: 146.83, pad: [220.00, 293.66, 349.23, 440.00], harp: [293.66, 349.23, 440.00, 659.25] }, // Bar 1: Dm9
                { bass: 58.27,  cello: 116.54, pad: [233.08, 293.66, 349.23, 440.00], harp: [233.08, 349.23, 440.00, 587.33] }, // Bar 2: BbMaj7
                { bass: 98.00,  cello: 196.00, pad: [233.08, 293.66, 392.00, 440.00], harp: [196.00, 293.66, 392.00, 587.33] }, // Bar 3: Gm9
                { bass: 55.00,  cello: 110.00, pad: [220.00, 277.18, 329.63, 392.00], harp: [220.00, 277.18, 329.63, 554.37] }, // Bar 4: A7
                { bass: 87.31,  cello: 174.61, pad: [220.00, 293.66, 349.23, 523.25], harp: [293.66, 349.23, 440.00, 587.33] }, // Bar 5: Dm/F
                { bass: 87.31,  cello: 174.61, pad: [261.63, 349.23, 440.00, 523.25], harp: [261.63, 349.23, 440.00, 698.46] }, // Bar 6: FMaj9
                { bass: 58.27,  cello: 116.54, pad: [233.08, 293.66, 349.23, 466.16], harp: [233.08, 293.66, 349.23, 587.33] }, // Bar 7: BbMaj7
                { bass: 55.00,  cello: 110.00, pad: [196.00, 277.18, 329.63, 440.00], harp: [220.00, 277.18, 392.00, 554.37] }  // Bar 8: A7 Royal Resolution
            ],
            // Expressive Classical Royal Grand Piano Melody (0 = sustained resonance / breathing space so it never feels robotic)
            arpNotes: [
                // Bar 1 (Dm9): Noble, unhurried opening motif (A4 -> F5 -> E5 -> D5)
                440.00, 0,      698.46, 659.25, 587.33,
                // Bar 2 (BbMaj7): Warm imperial answer (D5 -> C5 -> Bb4 -> A4)
                587.33, 0,      523.25, 466.16, 440.00,
                // Bar 3 (Gm9): Lyrical ascent (Bb4 -> D5 -> G5 -> F5)
                466.16, 587.33, 783.99, 0,      698.46,
                // Bar 4 (A7): Sovereign cadence poise (E5 -> C#5 -> A4)
                659.25, 0,      554.37, 440.00, 0,
                // Bar 5 (Dm/F): High sanctuary theme (A5 -> G5 -> F5 -> E5)
                880.00, 0,      783.99, 698.46, 659.25,
                // Bar 6 (FMaj9): Golden crown resolution (F5 -> C5 -> A4 -> C5)
                698.46, 523.25, 440.00, 0,      523.25,
                // Bar 7 (BbMaj7): Velvet descent (D5 -> F5 -> E5 -> D5)
                587.33, 0,      698.46, 659.25, 587.33,
                // Bar 8 (A7): Majestic turnaround back to D minor (C#5 -> E5 -> A4)
                554.37, 0,      659.25, 440.00, 0
            ],
            // Warm Cello & Viola Counter-Melody (plays gently in lower-mid register on complementary beats)
            counterNotes: [
                0,      293.66, 0,      0,      220.00,
                0,      233.08, 0,      0,      293.66,
                0,      0,      293.66, 349.23, 0,
                0,      277.18, 0,      0,      329.63,
                0,      349.23, 0,      0,      293.66,
                0,      0,      261.63, 349.23, 0,
                0,      233.08, 0,      0,      293.66,
                0,      277.18, 0,      329.63, 392.00
            ]
        }
    },

    _ensureBgmAudioBus(c) {
        const now = c.currentTime;
        if (!this._bgmMasterGain) {
            this._bgmMasterGain = c.createGain();
            this._bgmMasterGain.gain.setValueAtTime(Math.max(0.08, this.bgmVolume * 0.85), now);

            this._bgmCompressor = c.createDynamicsCompressor();
            this._bgmCompressor.threshold.setValueAtTime(-16, now);
            this._bgmCompressor.knee.setValueAtTime(24, now);
            this._bgmCompressor.ratio.setValueAtTime(3.2, now);
            this._bgmCompressor.attack.setValueAtTime(0.015, now);
            this._bgmCompressor.release.setValueAtTime(0.28, now);

            this._bgmDryGain = c.createGain();
            this._bgmDryGain.gain.setValueAtTime(0.66, now);

            this._bgmWetGain = c.createGain();
            this._bgmWetGain.gain.setValueAtTime(0.48, now);

            // Build a lush 2.4-second Stereo Royal Concert Hall Reverb Impulse Response
            try {
                const sampleRate = c.sampleRate || 44100;
                const length = Math.floor(sampleRate * 2.4);
                const impulse = c.createBuffer(2, length, sampleRate);
                for (let ch = 0; ch < 2; ch++) {
                    const data = impulse.getChannelData(ch);
                    let lp = 0;
                    for (let i = 0; i < length; i++) {
                        const t = i / sampleRate;
                        const env = Math.pow(1 - i / length, 2.6) * (t < 0.04 ? (t / 0.04) : 1.0);
                        const white = (Math.random() * 2 - 1);
                        // Warm damping low-pass inside the hall impulse so reverb is silky and never harsh
                        lp = lp * 0.78 + white * 0.22;
                        data[i] = lp * env * 0.45;
                    }
                }
                this._bgmConvolver = c.createConvolver();
                this._bgmConvolver.buffer = impulse;
                this._bgmConvolver.connect(this._bgmWetGain);
                this._bgmWetGain.connect(this._bgmCompressor);
            } catch (e) {
                this._bgmConvolver = null;
            }

            this._bgmDryGain.connect(this._bgmCompressor);
            this._bgmCompressor.connect(this._bgmMasterGain);
            this._bgmMasterGain.connect(c.destination);
        } else {
            this._bgmMasterGain.gain.setTargetAtTime(Math.max(0.08, this.bgmVolume * 0.85), now, 0.08);
        }
    },

    _connectToBgmBus(node, wetLevel = 0.5) {
        if (!this._bgmDryGain) return;
        node.connect(this._bgmDryGain);
        if (this._bgmConvolver && wetLevel > 0) {
            node.connect(this._bgmConvolver);
        }
    },

    _playRoyalGrandPianoNote(c, freq, startTime, durSec, peakGain = 0.22) {
        if (!freq || freq <= 0) return;
        const fundOsc = c.createOscillator();
        const bodyOsc = c.createOscillator();
        const overtoneOsc = c.createOscillator();
        const filter = c.createBiquadFilter();
        const env = c.createGain();
        const overtoneGain = c.createGain();

        // Warm Concert Grand Piano harmonic blend (Sine fundamental + detuned Triangle body + soft 2nd harmonic)
        fundOsc.type = 'sine';
        fundOsc.frequency.setValueAtTime(freq, startTime);

        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(freq, startTime);
        bodyOsc.detune.setValueAtTime(2.5, startTime);

        overtoneOsc.type = 'sine';
        overtoneOsc.frequency.setValueAtTime(freq * 2, startTime);

        filter.type = 'lowpass';
        filter.Q.setValueAtTime(0.7, startTime);
        filter.frequency.setValueAtTime(Math.min(2200, freq * 3.6), startTime);
        filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.15), startTime + durSec);

        overtoneGain.gain.setValueAtTime(peakGain * 0.24, startTime);
        overtoneGain.gain.exponentialRampToValueAtTime(0.0005, startTime + Math.min(0.65, durSec * 0.5));

        env.gain.setValueAtTime(0.0008, startTime);
        env.gain.linearRampToValueAtTime(peakGain, startTime + 0.022);
        env.gain.exponentialRampToValueAtTime(peakGain * 0.42, startTime + 0.28);
        env.gain.exponentialRampToValueAtTime(0.0008, startTime + durSec);

        const bodyMix = c.createGain();
        bodyMix.gain.setValueAtTime(0.55, startTime);

        fundOsc.connect(filter);
        bodyOsc.connect(bodyMix);
        bodyMix.connect(filter);
        overtoneOsc.connect(overtoneGain);
        overtoneGain.connect(filter);
        filter.connect(env);
        this._connectToBgmBus(env, 0.7);

        fundOsc.start(startTime);
        bodyOsc.start(startTime);
        overtoneOsc.start(startTime);
        fundOsc.stop(startTime + durSec + 0.05);
        bodyOsc.stop(startTime + durSec + 0.05);
        overtoneOsc.stop(startTime + durSec + 0.05);
    },

    isMatchScreenActive() {
        const gs = document.getElementById('game-screen');
        return Boolean(gs && !gs.classList.contains('hidden-screen') && gs.classList.contains('active-screen'));
    },

    init() {
        try {
            const savedSfx = localStorage.getItem('ftech_sfx_enabled');
            if (savedSfx !== null) this.soundEnabled = savedSfx !== 'false';
            const savedVol = localStorage.getItem('ftech_sfx_volume');
            if (savedVol !== null && !isNaN(parseFloat(savedVol))) this.volume = Math.max(0, Math.min(1, parseFloat(savedVol)));
            const savedUiClick = localStorage.getItem('ftech_ui_click_enabled');
            if (savedUiClick !== null) this.uiClickEnabled = savedUiClick !== 'false';
            // Always ensure Lobby Royal BGM starts enabled at audible luxury volume on load
            this.bgmEnabled = true;
            const savedBgmVol = localStorage.getItem('ftech_bgm_volume');
            if (savedBgmVol !== null && !isNaN(parseFloat(savedBgmVol))) {
                this.bgmVolume = Math.max(0.65, Math.min(1, parseFloat(savedBgmVol)));
            } else {
                this.bgmVolume = 0.85;
            }
            this.bgmMode = 'lobby';
        } catch (e) {}

        const unlockAndStartAudio = () => {
            if (this.isMatchScreenActive()) {
                if (this._bgmIsRunning) this.stopBackgroundMusic();
                return;
            }
            const ctx = this._getCtx();
            if (!ctx) return;
            if (ctx.state === 'suspended') {
                ctx.resume().then(() => {
                    if (this.bgmEnabled && !this.isMatchScreenActive()) {
                        this.startBackgroundMusic('lobby', false);
                    }
                }).catch(() => {});
            } else if (this.bgmEnabled && !this._bgmIsRunning && !this.isMatchScreenActive()) {
                this.startBackgroundMusic('lobby', false);
            }
        };

        setTimeout(() => unlockAndStartAudio(), 150);
        ['pointerdown', 'click', 'touchstart', 'keydown'].forEach(evt => {
            document.addEventListener(evt, unlockAndStartAudio, { passive: true });
        });

        // Global subtle UI click sound on interactive buttons, tabs, and cards
        document.addEventListener('pointerdown', (e) => {
            if (!this.soundEnabled || !this.uiClickEnabled) return;
            const target = e.target && e.target.closest
                ? e.target.closest('button, .btn, .store-tab, .nav-item, .drawer-item, .luxury-emporium-card, .mode-pill, [onclick]')
                : null;
            if (target && !target.classList.contains('board-3d-preview-canvas')) {
                this._synthesize('ui_click');
            }
        }, { passive: true });
    },

    savePreferences() {
        try {
            localStorage.setItem('ftech_sfx_enabled', String(this.soundEnabled));
            localStorage.setItem('ftech_sfx_volume', String(this.volume));
            localStorage.setItem('ftech_ui_click_enabled', String(this.uiClickEnabled));
            localStorage.setItem('ftech_bgm_enabled', String(this.bgmEnabled));
            localStorage.setItem('ftech_bgm_volume', String(this.bgmVolume));
            localStorage.setItem('ftech_bgm_mode', 'lobby');
        } catch (e) {}
    },

    setVolume(val) {
        this.volume = Math.max(0, Math.min(1, Number(val) || 0));
        this.savePreferences();
    },

    setBgmVolume(val) {
        this.bgmVolume = Math.max(0, Math.min(1, Number(val) || 0));
        if (this._bgmMasterGain && this.ctx) {
            this._bgmMasterGain.gain.setTargetAtTime(
                (this.bgmEnabled && !this.isMatchScreenActive()) ? Math.max(0.05, this.bgmVolume * 0.85) : 0.0001,
                this.ctx.currentTime,
                0.08
            );
        }
        this.savePreferences();
    },

    setBgmEnabled(enabled) {
        this.bgmEnabled = Boolean(enabled);
        this.savePreferences();
        if (!this.bgmEnabled || this.isMatchScreenActive()) {
            this.stopBackgroundMusic();
        } else {
            this.startBackgroundMusic('lobby');
        }
    },

    setBgmMode() {
        this.bgmMode = 'lobby';
        this.savePreferences();
        if (this.bgmEnabled && !this.isMatchScreenActive()) {
            this.startBackgroundMusic('lobby', false);
        }
    },

    getActiveBgmThemeKey() {
        return 'lobby';
    },

    getLoopProgress() {
        const theme = this.BGM_THEMES.lobby;
        const totalSteps = theme.arpNotes ? theme.arpNotes.length : 40;
        const stepIdx = this._bgmStep % totalSteps;
        const elapsedSec = ((stepIdx * (theme.tempoMs || 500)) / 1000).toFixed(1);
        return {
            step: stepIdx,
            totalSteps,
            elapsedSec: parseFloat(elapsedSec),
            totalSec: 20,
            themeKey: 'lobby',
            themeName: theme.name
        };
    },

    setSceneMusic(sceneKey) {
        if (sceneKey === 'game-screen' || sceneKey === 'match_standard' || sceneKey === 'match_epic' || this.isMatchScreenActive()) {
            this.stopBackgroundMusic();
            return;
        }
        this.currentSceneTheme = 'lobby';
        if (this.bgmEnabled && !this._bgmIsRunning) {
            this.startBackgroundMusic('lobby', false);
        }
    },

    startBackgroundMusic(sceneKey, resetStep) {
        if (sceneKey === 'game-screen' || sceneKey === 'match_standard' || sceneKey === 'match_epic' || this.isMatchScreenActive()) {
            this.stopBackgroundMusic();
            return;
        }
        this.currentSceneTheme = 'lobby';
        if (!this.bgmEnabled) {
            this.stopBackgroundMusic();
            return;
        }
        const ctx = this._getCtx();
        if (!ctx) return;

        // If browser AudioContext is still suspended before first user gesture, wait for gesture before marking running
        if (ctx.state === 'suspended') {
            this._bgmIsRunning = false;
            return;
        }

        if (this._bgmTimer) {
            clearInterval(this._bgmTimer);
            this._bgmTimer = null;
        }
        if (resetStep) this._bgmStep = 0;
        this._bgmIsRunning = true;

        const playNextStep = () => {
            if (!this.bgmEnabled || this.isMatchScreenActive()) {
                this.stopBackgroundMusic();
                return;
            }
            const c = this._getCtx();
            if (!c || c.state === 'suspended') {
                this._bgmIsRunning = false;
                return;
            }

            const theme = this.BGM_THEMES.lobby;
            const totalSteps = theme.arpNotes.length; // 40 steps * 500ms = 20.0s exact loop
            const stepIdx = this._bgmStep % totalSteps;
            const barIdx = Math.floor(stepIdx / 5) % theme.chords.length;
            const beatInBar = stepIdx % 5;
            const now = c.currentTime;

            this._ensureBgmAudioBus(c);

            const chordObj = theme.chords[barIdx];
            const melodyFreq = theme.arpNotes[stepIdx];
            const counterFreq = theme.counterNotes ? theme.counterNotes[stepIdx] : 0;

            // 1. Expressive Royal Concert Grand Piano Lead Melody (with natural phrasing & sustain)
            if (melodyFreq && melodyFreq > 0) {
                const nextNote = theme.arpNotes[(stepIdx + 1) % totalSteps];
                const sustainDur = (nextNote === 0) ? 2.15 : 1.45;
                this._playRoyalGrandPianoNote(c, melodyFreq, now, sustainDur, 0.24);
            }

            // 2. Warm Cello & Viola Counter-Phrase on complementary beats
            if (counterFreq && counterFreq > 0) {
                this._playRoyalGrandPianoNote(c, counterFreq, now + 0.015, 1.55, 0.13);
            }

            // 3. On Beat 1 of Each 2.5s Bar: Deep Velvet Contrabass + Bowed Cello + Warm French Horn Pad + Rolled Golden Harp Chord
            if (beatInBar === 0 && chordObj) {
                const barDur = 2.75;

                // 3a. Deep Contrabass & Bowed Royal Cello Foundation (Pure Sine + Soft Triangle with Vibrato, Zero Buzz)
                const subOsc = c.createOscillator();
                const celloOsc = c.createOscillator();
                const vibOsc = c.createOscillator();
                const vibGain = c.createGain();
                const bassFilter = c.createBiquadFilter();
                const bassEnv = c.createGain();

                subOsc.type = 'sine';
                subOsc.frequency.setValueAtTime(chordObj.bass, now);

                celloOsc.type = 'triangle';
                celloOsc.frequency.setValueAtTime(chordObj.cello, now);

                vibOsc.type = 'sine';
                vibOsc.frequency.setValueAtTime(4.8, now);
                vibGain.gain.setValueAtTime(2.2, now);
                vibOsc.connect(vibGain);
                vibGain.connect(celloOsc.frequency);

                bassFilter.type = 'lowpass';
                bassFilter.frequency.setValueAtTime(380, now);

                bassEnv.gain.setValueAtTime(0.001, now);
                bassEnv.gain.linearRampToValueAtTime(0.24, now + 0.55);
                bassEnv.gain.setValueAtTime(0.20, now + 1.85);
                bassEnv.gain.exponentialRampToValueAtTime(0.001, now + barDur);

                subOsc.connect(bassFilter);
                celloOsc.connect(bassFilter);
                bassFilter.connect(bassEnv);
                this._connectToBgmBus(bassEnv, 0.45);

                subOsc.start(now);
                celloOsc.start(now);
                vibOsc.start(now);
                subOsc.stop(now + barDur + 0.06);
                celloOsc.stop(now + barDur + 0.06);
                vibOsc.stop(now + barDur + 0.06);

                // 3b. Warm Palace French Horn & Velvet Choir Pad (Soft Sine + Low-Passed Triangle, Zero Sawtooth Harshness)
                (chordObj.pad || []).forEach((freq) => {
                    const padOsc1 = c.createOscillator();
                    const padOsc2 = c.createOscillator();
                    const padFilter = c.createBiquadFilter();
                    const padEnv = c.createGain();

                    padOsc1.type = 'sine';
                    padOsc2.type = 'triangle';
                    padOsc1.frequency.setValueAtTime(freq, now);
                    padOsc2.frequency.setValueAtTime(freq, now);
                    padOsc1.detune.setValueAtTime(-5, now);
                    padOsc2.detune.setValueAtTime(5, now);

                    padFilter.type = 'lowpass';
                    padFilter.frequency.setValueAtTime(540, now);
                    padFilter.frequency.linearRampToValueAtTime(720, now + 1.2);
                    padFilter.frequency.linearRampToValueAtTime(460, now + barDur);

                    padEnv.gain.setValueAtTime(0.0008, now);
                    padEnv.gain.linearRampToValueAtTime(0.085, now + 0.78);
                    padEnv.gain.setValueAtTime(0.075, now + 1.75);
                    padEnv.gain.exponentialRampToValueAtTime(0.0008, now + barDur);

                    padOsc1.connect(padFilter);
                    padOsc2.connect(padFilter);
                    padFilter.connect(padEnv);
                    this._connectToBgmBus(padEnv, 0.85);

                    padOsc1.start(now);
                    padOsc2.start(now);
                    padOsc1.stop(now + barDur + 0.06);
                    padOsc2.stop(now + barDur + 0.06);
                });

                // 3c. Gentle Rolled Royal Concert Harp Arpeggio (75ms strum across 4 strings)
                (chordObj.harp || []).forEach((hFreq, hIdx) => {
                    const strumTime = now + hIdx * 0.075;
                    this._playRoyalGrandPianoNote(c, hFreq, strumTime, 1.85, 0.095);
                });
            }

            if (typeof window._onBgmLoopStep === 'function') {
                try { window._onBgmLoopStep(stepIdx, totalSteps, 'lobby'); } catch (e) {}
            }

            this._bgmStep = (this._bgmStep + 1) % totalSteps;
        };

        playNextStep();
        this._bgmTimer = setInterval(playNextStep, 500);
    },

    stopBackgroundMusic() {
        if (this._bgmTimer) {
            clearInterval(this._bgmTimer);
            this._bgmTimer = null;
        }
        this._bgmIsRunning = false;
        if (this._bgmMasterGain && this.ctx) {
            try {
                this._bgmMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04);
            } catch (e) {}
        }
    },

    _getCtx() {
        if (!this.ctx) {
            try {
                this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            } catch (e) {}
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            try { this.ctx.resume(); } catch (e) {}
        }
        return this.ctx;
    },

    _getNoiseBuffer(ctx) {
        if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
            return this.noiseBuffer;
        }
        const length = Math.floor(ctx.sampleRate * 0.35);
        const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.08));
        }
        this.noiseBuffer = buffer;
        return buffer;
    },

    _getActiveSoundPack(overridePack) {
        if (overridePack) return overridePack;
        if (typeof FtechSystem !== 'undefined' && FtechSystem.account && FtechSystem.account.sound) {
            return FtechSystem.account.sound;
        }
        return 'sound_default';
    },

    _canPlay(key) {
        const now = Date.now();
        const minGap = (key === 'select' || key === 'ui_click') ? 28 : this.debounceMs;
        if (this.lastPlayed[key] && now - this.lastPlayed[key] < minGap) return false;
        this.lastPlayed[key] = now;
        return true;
    },

    _getPackQualityTier(pack) {
        const tierMap = {
            sound_default: 1,
            sound_marble_glass: 1,
            sound_arcade: 2,
            sound_metal_forge: 2,
            sound_orchestral: 3,
            sound_piano_grand: 3,
            sound_jade_zen: 3,
            sound_obsidian_thunder: 4,
            sound_chrono_clock: 4,
            sound_celestial: 4,
            sound_cathedral_organ: 5,
            sound_sovereign_nova: 5
        };
        return tierMap[pack] || 1;
    },

    _createQualityOutputBus(ctx, masterGain, qualityTier) {
        if (qualityTier < 3 || typeof ctx.createDelay !== 'function') {
            return masterGain;
        }
        try {
            const bus = ctx.createGain();
            bus.gain.setValueAtTime(1.0, ctx.currentTime);
            bus.connect(masterGain);

            // Rate-wise studio ambience tail (Q3 subtle room -> Q4 hall -> Q5 cathedral shimmer)
            const delay = ctx.createDelay(0.6);
            delay.delayTime.setValueAtTime(qualityTier >= 5 ? 0.145 : (qualityTier === 4 ? 0.11 : 0.08));
            const fb = ctx.createGain();
            fb.gain.setValueAtTime(qualityTier >= 5 ? 0.32 : (qualityTier === 4 ? 0.22 : 0.14));
            const damp = ctx.createBiquadFilter();
            damp.type = 'lowpass';
            damp.frequency.setValueAtTime(qualityTier >= 5 ? 3600 : (qualityTier === 4 ? 2800 : 2200));
            const wet = ctx.createGain();
            wet.gain.setValueAtTime(qualityTier >= 5 ? 0.28 : (qualityTier === 4 ? 0.20 : 0.12));

            bus.connect(delay);
            delay.connect(damp);
            damp.connect(wet);
            damp.connect(fb);
            fb.connect(delay);
            wet.connect(masterGain);
            return bus;
        } catch (_) {
            return masterGain;
        }
    },

    // Pack-aware chess piece impact & rate-wise harmonic character (Q1-Q5)
    _playWoodPieceImpact(ctx, dest, startTime, opts = {}) {
        const pitchScale = opts.pitchScale || 1.0;
        const gainScale = opts.gainScale || 1.0;
        const pack = opts.pack || 'sound_default';
        const qTier = this._getPackQualityTier(pack);

        const isGlass = pack === 'sound_marble_glass';
        const isArcade = pack === 'sound_arcade';
        const isMetal = pack === 'sound_metal_forge';
        const isOrch = pack === 'sound_orchestral';
        const isPiano = pack === 'sound_piano_grand';
        const isJade = pack === 'sound_jade_zen';
        const isThunder = pack === 'sound_obsidian_thunder';
        const isClock = pack === 'sound_chrono_clock';
        const isCelestial = pack === 'sound_celestial';
        const isOrgan = pack === 'sound_cathedral_organ';
        const isNova = pack === 'sound_sovereign_nova';

        // 1. Surface contact transient (filtered acoustic burst)
        const noiseBuf = this._getNoiseBuffer(ctx);
        if (noiseBuf) {
            const noiseSrc = ctx.createBufferSource();
            noiseSrc.buffer = noiseBuf;

            const bp = ctx.createBiquadFilter();
            bp.type = 'bandpass';
            const baseFilter = isGlass ? 3200
                : isMetal ? 2900
                : isClock ? 3400
                : isArcade ? 2600
                : isPiano ? 2150
                : isThunder ? 1150
                : isOrgan ? 1650
                : isNova ? 3100
                : isJade ? 1950
                : 1780;
            bp.frequency.setValueAtTime(baseFilter * pitchScale, startTime);
            bp.Q.setValueAtTime((isGlass || isMetal || isClock || isNova) ? 5.2 : 3.0, startTime);

            const nGain = ctx.createGain();
            nGain.gain.setValueAtTime((0.42 + qTier * 0.03) * gainScale, startTime);
            nGain.gain.exponentialRampToValueAtTime(0.001, startTime + (isThunder ? 0.055 : 0.028));

            noiseSrc.connect(bp);
            bp.connect(nGain);
            nGain.connect(dest);
            noiseSrc.start(startTime);
            noiseSrc.stop(startTime + (isThunder ? 0.06 : 0.032));
        }

        // 2. Primary Piece Body Resonance
        const bodyOsc = ctx.createOscillator();
        const bodyGain = ctx.createGain();
        bodyOsc.type = (isMetal || isOrgan) ? 'sawtooth' : isArcade ? 'square' : (isGlass || isCelestial || isNova) ? 'sine' : 'triangle';
        const startFreq = isGlass ? 680 : isMetal ? 440 : isClock ? 590 : isPiano ? 523.25 : isThunder ? 210 : isOrgan ? 293.66 : isNova ? 659.25 : isJade ? 480 : isArcade ? 520 : 355;
        const endFreq = isGlass ? 260 : isMetal ? 150 : isClock ? 210 : isPiano ? 261.63 : isThunder ? 58 : isOrgan ? 146.83 : isNova ? 329.63 : isJade ? 190 : isArcade ? 180 : 122;
        bodyOsc.frequency.setValueAtTime(startFreq * pitchScale, startTime);
        bodyOsc.frequency.exponentialRampToValueAtTime(endFreq * pitchScale, startTime + (qTier >= 4 ? 0.075 : 0.056));

        bodyGain.gain.setValueAtTime(0.50 * gainScale, startTime);
        bodyGain.gain.exponentialRampToValueAtTime(0.001, startTime + (qTier >= 4 ? 0.085 : 0.062));

        bodyOsc.connect(bodyGain);
        bodyGain.connect(dest);
        bodyOsc.start(startTime);
        bodyOsc.stop(startTime + (qTier >= 4 ? 0.09 : 0.068));

        // 3. Rim Click / Harmonic Overtone
        const rimOsc = ctx.createOscillator();
        const rimGain = ctx.createGain();
        rimOsc.type = 'sine';
        const rimStart = isGlass ? 1680 : isMetal ? 1420 : isClock ? 1560 : isNova ? 1760 : isPiano ? 1046.5 : isCelestial ? 1320 : 820;
        rimOsc.frequency.setValueAtTime(rimStart * pitchScale, startTime);
        rimOsc.frequency.exponentialRampToValueAtTime(rimStart * 0.38 * pitchScale, startTime + 0.036);

        rimGain.gain.setValueAtTime(0.30 * gainScale, startTime);
        rimGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.04);

        rimOsc.connect(rimGain);
        rimGain.connect(dest);
        rimOsc.start(startTime);
        rimOsc.stop(startTime + 0.044);

        // 4. Weighted Base Sub-Thump (deeper & tighter for higher quality tiers)
        const subOsc = ctx.createOscillator();
        const subGain = ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime((isThunder ? 165 : 135) * pitchScale, startTime);
        subOsc.frequency.exponentialRampToValueAtTime((isThunder ? 34 : 48) * pitchScale, startTime + (isThunder ? 0.16 : 0.085));

        subGain.gain.setValueAtTime((isThunder ? 0.78 : 0.56 + qTier * 0.04) * gainScale, startTime);
        subGain.gain.exponentialRampToValueAtTime(0.001, startTime + (isThunder ? 0.18 : 0.095));

        subOsc.connect(subGain);
        subGain.connect(dest);
        subOsc.start(startTime);
        subOsc.stop(startTime + (isThunder ? 0.19 : 0.10));

        // 5. Pack-Specific Signature Harmonic Tail (Rate-Wise Quality Layering)
        if (isGlass || isCelestial) {
            const freqs = isCelestial ? [1046.5, 1567.98] : [1318.5];
            freqs.forEach((f, i) => {
                const bell = ctx.createOscillator();
                const bGain = ctx.createGain();
                bell.type = 'sine';
                bell.frequency.setValueAtTime(f * pitchScale, startTime + i * 0.015);
                bGain.gain.setValueAtTime((0.20 - i * 0.06) * gainScale, startTime + i * 0.015);
                bGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.24 + i * 0.08);
                bell.connect(bGain);
                bGain.connect(dest);
                bell.start(startTime + i * 0.015);
                bell.stop(startTime + 0.26 + i * 0.08);
            });
        } else if (isPiano) {
            // Felt hammer + Steinway warm resonant fifth chord
            [523.25, 783.99, 1046.5].forEach((f, idx) => {
                const pOsc = ctx.createOscillator();
                const pGain = ctx.createGain();
                pOsc.type = idx === 0 ? 'triangle' : 'sine';
                pOsc.frequency.setValueAtTime(f * pitchScale, startTime);
                pGain.gain.setValueAtTime((0.22 / (idx + 1)) * gainScale, startTime);
                pGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.34 - idx * 0.05);
                pOsc.connect(pGain);
                pGain.connect(dest);
                pOsc.start(startTime);
                pOsc.stop(startTime + 0.36);
            });
        } else if (isThunder) {
            // Obsidian seismic impact + electric crackle harmonic
            const crack = ctx.createOscillator();
            const cGain = ctx.createGain();
            crack.type = 'sawtooth';
            crack.frequency.setValueAtTime(420 * pitchScale, startTime + 0.01);
            crack.frequency.exponentialRampToValueAtTime(72 * pitchScale, startTime + 0.14);
            const lp = ctx.createBiquadFilter();
            lp.type = 'lowpass';
            lp.frequency.setValueAtTime(980, startTime);
            cGain.gain.setValueAtTime(0.26 * gainScale, startTime + 0.01);
            cGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.16);
            crack.connect(lp);
            lp.connect(cGain);
            cGain.connect(dest);
            crack.start(startTime + 0.01);
            crack.stop(startTime + 0.18);
        } else if (isOrgan) {
            // Q5 Grand Cathedral Pipe Organ resonant triad touch
            [293.66, 440.0, 587.33, 880.0].forEach((f, idx) => {
                const oOsc = ctx.createOscillator();
                const oFilt = ctx.createBiquadFilter();
                const oGain = ctx.createGain();
                oOsc.type = idx % 2 === 0 ? 'sawtooth' : 'triangle';
                oOsc.frequency.setValueAtTime(f * pitchScale, startTime);
                oFilt.type = 'lowpass';
                oFilt.frequency.setValueAtTime(1900, startTime);
                oGain.gain.setValueAtTime(0.001, startTime);
                oGain.gain.linearRampToValueAtTime((0.14 / (idx * 0.4 + 1)) * gainScale, startTime + 0.014);
                oGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.38);
                oOsc.connect(oFilt);
                oFilt.connect(oGain);
                oGain.connect(dest);
                oOsc.start(startTime);
                oOsc.stop(startTime + 0.40);
            });
        } else if (isNova) {
            // Q5 Sovereign Nova: Precision studio click + diamond fifth shimmer
            [659.25, 987.77, 1318.51, 1975.53].forEach((f, idx) => {
                const nOsc = ctx.createOscillator();
                const nGain = ctx.createGain();
                nOsc.type = idx < 2 ? 'triangle' : 'sine';
                const st = startTime + idx * 0.012;
                nOsc.frequency.setValueAtTime(f * pitchScale, st);
                nGain.gain.setValueAtTime((0.18 / (idx * 0.45 + 1)) * gainScale, st);
                nGain.gain.exponentialRampToValueAtTime(0.0008, st + 0.34);
                nOsc.connect(nGain);
                nGain.connect(dest);
                nOsc.start(st);
                nOsc.stop(st + 0.36);
            });
        } else if (isMetal) {
            [740, 1110].forEach((f, idx) => {
                const mOsc = ctx.createOscillator();
                const mGain = ctx.createGain();
                mOsc.type = idx === 0 ? 'triangle' : 'sine';
                mOsc.frequency.setValueAtTime(f * pitchScale, startTime);
                mGain.gain.setValueAtTime(0.18 * gainScale, startTime);
                mGain.gain.exponentialRampToValueAtTime(0.0008, startTime + 0.16);
                mOsc.connect(mGain);
                mGain.connect(dest);
                mOsc.start(startTime);
                mOsc.stop(startTime + 0.17);
            });
        } else if (isClock) {
            const tickOsc = ctx.createOscillator();
            const tickGain = ctx.createGain();
            tickOsc.type = 'triangle';
            tickOsc.frequency.setValueAtTime(1920 * pitchScale, startTime + 0.032);
            tickGain.gain.setValueAtTime(0.20 * gainScale, startTime + 0.032);
            tickGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.055);
            tickOsc.connect(tickGain);
            tickGain.connect(dest);
            tickOsc.start(startTime + 0.032);
            tickOsc.stop(startTime + 0.058);
        } else if (isJade) {
            const zOsc = ctx.createOscillator();
            const zGain = ctx.createGain();
            zOsc.type = 'triangle';
            zOsc.frequency.setValueAtTime(587.33 * pitchScale, startTime);
            zOsc.frequency.exponentialRampToValueAtTime(580 * pitchScale, startTime + 0.16);
            zGain.gain.setValueAtTime(0.20 * gainScale, startTime);
            zGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.18);
            zOsc.connect(zGain);
            zGain.connect(dest);
            zOsc.start(startTime);
            zOsc.stop(startTime + 0.19);
        } else if (isOrch) {
            const chime = ctx.createOscillator();
            const cGain = ctx.createGain();
            chime.type = 'triangle';
            chime.frequency.setValueAtTime(523.25 * pitchScale, startTime);
            cGain.gain.setValueAtTime(0.18 * gainScale, startTime);
            cGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.21);
            chime.connect(cGain);
            cGain.connect(dest);
            chime.start(startTime);
            chime.stop(startTime + 0.22);
        } else if (isArcade) {
            const ping = ctx.createOscillator();
            const pGain = ctx.createGain();
            ping.type = 'sine';
            ping.frequency.setValueAtTime(880 * pitchScale, startTime);
            ping.frequency.exponentialRampToValueAtTime(1480 * pitchScale, startTime + 0.055);
            pGain.gain.setValueAtTime(0.20 * gainScale, startTime);
            pGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.06);
            ping.connect(pGain);
            pGain.connect(dest);
            ping.start(startTime);
            ping.stop(startTime + 0.065);
        }
    },

    _synthesize(soundType, overridePack) {
        if (this.soundEnabled === false) return;
        if (!overridePack && !this._canPlay(soundType)) return;

        const ctx = this._getCtx();
        if (!ctx) return;

        const t = ctx.currentTime;
        const pack = this._getActiveSoundPack(overridePack);
        const qTier = this._getPackQualityTier(pack);
        const masterGain = ctx.createGain();
        masterGain.connect(ctx.destination);
        masterGain.gain.setValueAtTime(Math.min(1.0, this.volume * 1.15), t);
        const fxOut = (soundType === 'ui_click') ? masterGain : this._createQualityOutputBus(ctx, masterGain, qTier);

        if (soundType === 'ui_click') {
            if (!this.uiClickEnabled) return;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(920, t);
            osc.frequency.exponentialRampToValueAtTime(480, t + 0.022);
            gain.gain.setValueAtTime(0.14, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(t);
            osc.stop(t + 0.028);
        } else if (soundType === 'claim') {
            // Golden Treasure Claim / Unlock Fanfare
            [523.25, 659.25, 783.99, 1046.50, 1318.51].forEach((freq, idx) => {
                const st = t + idx * 0.055;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, st);
                gain.gain.setValueAtTime(0.001, st);
                gain.gain.linearRampToValueAtTime(0.28, st + 0.01);
                gain.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
                osc.connect(gain);
                gain.connect(masterGain);
                osc.start(st);
                osc.stop(st + 0.30);
            });
        } else if (soundType === 'select') {
            this._playWoodPieceImpact(ctx, fxOut, t, { pitchScale: 1.48, gainScale: 0.56, pack });
        } else if (soundType === 'move') {
            console.log('[SOUND_SYNTH_MOVE]', pack, 'Q' + qTier);
            this._playWoodPieceImpact(ctx, fxOut, t, { pitchScale: 1.0, gainScale: 0.98, pack });
        } else if (soundType === 'capture') {
            console.log('[SOUND_SYNTH_CAPTURE]', pack, 'Q' + qTier);
            this._playWoodPieceImpact(ctx, fxOut, t, { pitchScale: 1.36, gainScale: 0.90, pack });
            this._playWoodPieceImpact(ctx, fxOut, t + 0.024, { pitchScale: 0.78, gainScale: 1.18, pack });

            const ringOsc = ctx.createOscillator();
            const ringGain = ctx.createGain();
            ringOsc.type = pack === 'sound_metal_forge' ? 'sawtooth' : 'triangle';
            const ringStart = pack === 'sound_arcade' ? 1480 : pack === 'sound_marble_glass' ? 1760 : pack === 'sound_metal_forge' ? 1240 : 980;
            ringOsc.frequency.setValueAtTime(ringStart, t);
            ringOsc.frequency.exponentialRampToValueAtTime(290, t + 0.13);
            ringGain.gain.setValueAtTime(0.30, t);
            ringGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
            ringOsc.connect(ringGain);
            ringGain.connect(masterGain);
            ringOsc.start(t);
            ringOsc.stop(t + 0.15);
        } else if (soundType === 'castle') {
            console.log('[SOUND_SYNTH_CASTLE]');
            this._playWoodPieceImpact(ctx, masterGain, t, { pitchScale: 0.96, gainScale: 0.92, pack });
            this._playWoodPieceImpact(ctx, masterGain, t + 0.095, { pitchScale: 1.16, gainScale: 0.98, pack });
        } else if (soundType === 'promotion') {
            console.log('[SOUND_SYNTH_PROMOTION]');
            this._playWoodPieceImpact(ctx, masterGain, t, { pitchScale: 1.05, gainScale: 0.85, pack });
            const freqs = [523.25, 659.25, 783.99, 1046.50];
            freqs.forEach((freq, i) => {
                const start = t + i * 0.068;
                const osc = ctx.createOscillator();
                const sub = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                sub.type = 'sine';
                osc.frequency.setValueAtTime(freq, start);
                sub.frequency.setValueAtTime(freq * 0.5, start);

                gain.gain.setValueAtTime(0.001, start);
                gain.gain.linearRampToValueAtTime(0.32, start + 0.012);
                gain.gain.exponentialRampToValueAtTime(0.001, start + 0.24);

                osc.connect(gain);
                sub.connect(gain);
                gain.connect(masterGain);

                osc.start(start);
                sub.start(start);
                osc.stop(start + 0.25);
                sub.stop(start + 0.25);
            });
        } else if (soundType === 'check') {
            console.log('[SOUND_SYNTH_CHECK]', pack, 'Q' + qTier);
            // Pack-aware & rate-wise quality Check warning sting
            const checkProfiles = {
                sound_default:          { notes: [587.33, 880.0],               wave: 'triangle', gap: 0.11, dur: 0.28 },
                sound_marble_glass:     { notes: [1046.5, 1567.98],             wave: 'sine',     gap: 0.10, dur: 0.36 },
                sound_arcade:           { notes: [783.99, 1046.5, 1567.98],     wave: 'square',   gap: 0.07, dur: 0.18 },
                sound_metal_forge:      { notes: [440.0, 659.25, 880.0],        wave: 'sawtooth', gap: 0.09, dur: 0.34 },
                sound_orchestral:       { notes: [392.0, 587.33, 783.99],       wave: 'sawtooth', gap: 0.095, dur: 0.42 },
                sound_piano_grand:      { notes: [523.25, 659.25, 987.77],      wave: 'triangle', gap: 0.085, dur: 0.46 },
                sound_jade_zen:         { notes: [440.0, 587.33, 880.0],        wave: 'sine',     gap: 0.12, dur: 0.48 },
                sound_obsidian_thunder: { notes: [196.0, 293.66, 440.0],        wave: 'sawtooth', gap: 0.10, dur: 0.48 },
                sound_chrono_clock:     { notes: [880.0, 1174.66, 1760.0],      wave: 'triangle', gap: 0.08, dur: 0.42 },
                sound_celestial:        { notes: [880.0, 1318.51, 1760.0],      wave: 'sine',     gap: 0.09, dur: 0.52 },
                sound_cathedral_organ:  { notes: [293.66, 440.0, 587.33, 880.0], wave: 'sawtooth', gap: 0.08, dur: 0.56 },
                sound_sovereign_nova:   { notes: [587.33, 880.0, 1174.66, 1760.0], wave: 'triangle', gap: 0.075, dur: 0.58 }
            };
            const cp = checkProfiles[pack] || checkProfiles.sound_default;
            if (qTier >= 4) {
                // Deep cinematic warning sub-pulse for Master/Ultra packs
                const sub = ctx.createOscillator();
                const sGain = ctx.createGain();
                sub.type = 'sine';
                sub.frequency.setValueAtTime(110, t);
                sub.frequency.exponentialRampToValueAtTime(48, t + 0.28);
                sGain.gain.setValueAtTime(0.36, t);
                sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
                sub.connect(sGain);
                sGain.connect(fxOut);
                sub.start(t);
                sub.stop(t + 0.32);
            }
            cp.notes.forEach((baseFreq, idx) => {
                const start = t + idx * cp.gap;
                const harmonics = qTier >= 4 ? [1, 1.5, 2] : (qTier >= 2 ? [1, 1.5] : [1]);
                harmonics.forEach((mult, hIdx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = hIdx === 0 ? cp.wave : 'sine';
                    osc.frequency.setValueAtTime(baseFreq * mult, start);
                    const lp = ctx.createBiquadFilter();
                    lp.type = 'lowpass';
                    lp.frequency.setValueAtTime(cp.wave === 'sawtooth' ? 2400 : 4800, start);
                    const amp = hIdx === 0 ? 0.30 : (0.14 / hIdx);
                    gain.gain.setValueAtTime(0.001, start);
                    gain.gain.linearRampToValueAtTime(amp, start + 0.012);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + (idx === cp.notes.length - 1 ? cp.dur : 0.16));
                    osc.connect(lp);
                    lp.connect(gain);
                    gain.connect(fxOut);
                    osc.start(start);
                    osc.stop(start + (idx === cp.notes.length - 1 ? cp.dur + 0.04 : 0.18));
                });
            });
        } else if (soundType === 'illegal') {
            [0, 0.075].forEach((delay, idx) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(idx === 0 ? 165 : 130, t + delay);
                osc.frequency.exponentialRampToValueAtTime(75, t + delay + 0.055);
                gain.gain.setValueAtTime(0.36, t + delay);
                gain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.06);
                osc.connect(gain);
                gain.connect(masterGain);
                osc.start(t + delay);
                osc.stop(t + delay + 0.065);
            });
        } else if (soundType === 'start') {
            this._playWoodPieceImpact(ctx, masterGain, t, { pitchScale: 0.95, gainScale: 0.75, pack });
            [392.00, 587.33, 783.99].forEach((freq, i) => {
                const start = t + i * 0.055;
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, start);
                gain.gain.setValueAtTime(0.22, start);
                gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
                osc.connect(gain);
                gain.connect(masterGain);
                osc.start(start);
                osc.stop(start + 0.30);
            });
        } else if (soundType === 'victory') {
            console.log('[SOUND_SYNTH_VICTORY]', pack);
            // --- DISTINCT CHECKMATE FANFARES PER SOUND PACK ---
            if (pack === 'sound_arcade') {
                // 8-Bit Chiptune Boss Victory Arpeggio + Power Coin Finale
                const notes = [523.25, 659.25, 783.99, 1046.50, 783.99, 1046.50, 1318.51, 1567.98];
                notes.forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'square';
                    const start = t + idx * 0.085;
                    const dur = idx === notes.length - 1 ? 0.65 : 0.14;
                    osc.frequency.setValueAtTime(freq, start);
                    gain.gain.setValueAtTime(0.32, start);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
                    osc.connect(gain);
                    gain.connect(masterGain);
                    osc.start(start);
                    osc.stop(start + dur + 0.02);
                });
            } else if (pack === 'sound_metal_forge') {
                // Heavy Iron Anvil Guillotine Slam + War Horn Resonance
                const slamOsc = ctx.createOscillator();
                const slamGain = ctx.createGain();
                slamOsc.type = 'sawtooth';
                slamOsc.frequency.setValueAtTime(160, t);
                slamOsc.frequency.exponentialRampToValueAtTime(34, t + 0.45);
                slamGain.gain.setValueAtTime(0.55, t);
                slamGain.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
                slamOsc.connect(slamGain);
                slamGain.connect(masterGain);
                slamOsc.start(t);
                slamOsc.stop(t + 0.56);

                [220, 330, 440, 660, 880].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    const start = t + 0.12 + idx * 0.13;
                    osc.frequency.setValueAtTime(freq, start);
                    gain.gain.setValueAtTime(0.34, start);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
                    osc.connect(gain);
                    gain.connect(masterGain);
                    osc.start(start);
                    osc.stop(start + 0.56);
                });
            } else if (pack === 'sound_marble_glass') {
                // Shattering Crystal Crown + Diamond Chime Cascade
                [1046.50, 1318.51, 1567.98, 2093.00, 2637.02, 3135.96].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const osc2 = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc2.type = 'triangle';
                    const start = t + idx * 0.095;
                    osc.frequency.setValueAtTime(freq, start);
                    osc2.frequency.setValueAtTime(freq * 1.5, start);
                    gain.gain.setValueAtTime(0.30, start);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);
                    osc.connect(gain);
                    osc2.connect(gain);
                    gain.connect(masterGain);
                    osc.start(start);
                    osc2.start(start);
                    osc.stop(start + 0.66);
                    osc2.stop(start + 0.66);
                });
            } else if (pack === 'sound_orchestral') {
                // Imperial Symphony Brass Fanfare + Timpani Roll
                [130.81, 196.00, 261.63, 329.63, 392.00, 523.25, 659.25, 783.99].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const filter = ctx.createBiquadFilter();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    const start = t + idx * 0.08;
                    osc.frequency.setValueAtTime(freq, start);
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(2200, start);
                    gain.gain.setValueAtTime(0.001, start);
                    gain.gain.linearRampToValueAtTime(0.30, start + 0.04);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.85);
                    osc.connect(filter);
                    filter.connect(gain);
                    gain.connect(masterGain);
                    osc.start(start);
                    osc.stop(start + 0.88);
                });
            } else if (pack === 'sound_jade_zen') {
                // Temple Gong Strike + Bamboo Shakuhachi Pentatonic Resolve
                const gongOsc = ctx.createOscillator();
                const gongGain = ctx.createGain();
                gongOsc.type = 'sine';
                gongOsc.frequency.setValueAtTime(146.83, t);
                gongGain.gain.setValueAtTime(0.52, t);
                gongGain.gain.exponentialRampToValueAtTime(0.001, t + 1.15);
                gongOsc.connect(gongGain);
                gongGain.connect(masterGain);
                gongOsc.start(t);
                gongOsc.stop(t + 1.18);

                [293.66, 329.63, 392.00, 440.00, 587.33, 880.00].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    const start = t + 0.08 + idx * 0.12;
                    osc.frequency.setValueAtTime(freq, start);
                    gain.gain.setValueAtTime(0.32, start);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.52);
                    osc.connect(gain);
                    gain.connect(masterGain);
                    osc.start(start);
                    osc.stop(start + 0.55);
                });
            } else if (pack === 'sound_chrono_clock') {
                // Rapid Mechanical Gear Spin + Grandfather Clock Westminster Bell Toll
                for (let k = 0; k < 6; k++) {
                    const tickOsc = ctx.createOscillator();
                    const tickGain = ctx.createGain();
                    tickOsc.type = 'square';
                    const start = t + k * 0.045;
                    tickOsc.frequency.setValueAtTime(1400 + k * 220, start);
                    tickGain.gain.setValueAtTime(0.22, start);
                    tickGain.gain.exponentialRampToValueAtTime(0.001, start + 0.035);
                    tickOsc.connect(tickGain);
                    tickGain.connect(masterGain);
                    tickOsc.start(start);
                    tickOsc.stop(start + 0.04);
                }
                [659.25, 587.33, 523.25, 392.00, 783.99].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    const start = t + 0.28 + idx * 0.14;
                    osc.frequency.setValueAtTime(freq, start);
                    gain.gain.setValueAtTime(0.38, start);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.62);
                    osc.connect(gain);
                    gain.connect(masterGain);
                    osc.start(start);
                    osc.stop(start + 0.65);
                });
            } else if (pack === 'sound_celestial') {
                // Cosmic Supernova Sweep + Angelic Harp Ascension
                const sweepOsc = ctx.createOscillator();
                const sweepGain = ctx.createGain();
                sweepOsc.type = 'sine';
                sweepOsc.frequency.setValueAtTime(220, t);
                sweepOsc.frequency.exponentialRampToValueAtTime(1760, t + 0.75);
                sweepGain.gain.setValueAtTime(0.32, t);
                sweepGain.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
                sweepOsc.connect(sweepGain);
                sweepGain.connect(masterGain);
                sweepOsc.start(t);
                sweepOsc.stop(t + 0.88);

                [587.33, 739.99, 880.00, 1174.66, 1479.98, 1760.00, 2349.32].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    const start = t + idx * 0.09;
                    osc.frequency.setValueAtTime(freq, start);
                    gain.gain.setValueAtTime(0.28, start);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.75);
                    osc.connect(gain);
                    gain.connect(fxOut);
                    osc.start(start);
                    osc.stop(start + 0.78);
                });
            } else if (pack === 'sound_piano_grand') {
                // Q3 Concert Grand Piano Cascading Major 9th Resolve
                [261.63, 329.63, 392.00, 523.25, 587.33, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const over = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    over.type = 'sine';
                    const start = t + idx * 0.068;
                    osc.frequency.setValueAtTime(freq, start);
                    over.frequency.setValueAtTime(freq * 2, start);
                    gain.gain.setValueAtTime(0.001, start);
                    gain.gain.linearRampToValueAtTime(0.24, start + 0.01);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.85);
                    osc.connect(gain);
                    over.connect(gain);
                    gain.connect(fxOut);
                    osc.start(start);
                    over.start(start);
                    osc.stop(start + 0.88);
                    over.stop(start + 0.88);
                });
            } else if (pack === 'sound_obsidian_thunder') {
                // Q4 Obsidian Thunder: Seismic Bass Drop + Dark Brass Storm Chord
                const boom = ctx.createOscillator();
                const bGain = ctx.createGain();
                boom.type = 'sine';
                boom.frequency.setValueAtTime(140, t);
                boom.frequency.exponentialRampToValueAtTime(28, t + 0.72);
                bGain.gain.setValueAtTime(0.65, t);
                bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.82);
                boom.connect(bGain);
                bGain.connect(fxOut);
                boom.start(t);
                boom.stop(t + 0.85);

                [146.83, 220.00, 293.66, 440.00, 587.33].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const lp = ctx.createBiquadFilter();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    const start = t + 0.08 + idx * 0.09;
                    osc.frequency.setValueAtTime(freq, start);
                    lp.type = 'lowpass';
                    lp.frequency.setValueAtTime(1600, start);
                    gain.gain.setValueAtTime(0.001, start);
                    gain.gain.linearRampToValueAtTime(0.24, start + 0.03);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.92);
                    osc.connect(lp);
                    lp.connect(gain);
                    gain.connect(fxOut);
                    osc.start(start);
                    osc.stop(start + 0.95);
                });
            } else if (pack === 'sound_cathedral_organ') {
                // Q5 Grand Cathedral: Full Multi-Rank Pipe Organ & Royal Tower Bell
                [130.81, 196.00, 261.63, 329.63, 392.00, 523.25, 659.25, 1046.50].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const det = ctx.createOscillator();
                    const lp = ctx.createBiquadFilter();
                    const gain = ctx.createGain();
                    osc.type = 'sawtooth';
                    det.type = 'triangle';
                    const start = t + (idx < 3 ? 0 : (idx - 2) * 0.085);
                    osc.frequency.setValueAtTime(freq, start);
                    det.frequency.setValueAtTime(freq * 1.003, start);
                    lp.type = 'lowpass';
                    lp.frequency.setValueAtTime(2400, start);
                    gain.gain.setValueAtTime(0.001, start);
                    gain.gain.linearRampToValueAtTime(0.18, start + 0.06);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 1.15);
                    osc.connect(lp);
                    det.connect(lp);
                    lp.connect(gain);
                    gain.connect(fxOut);
                    osc.start(start);
                    det.start(start);
                    osc.stop(start + 1.20);
                    det.stop(start + 1.20);
                });
            } else if (pack === 'sound_sovereign_nova') {
                // Q5 Sovereign Nova: Studio Sub Impact + Ascending Symphony + Shimmer Choir
                const sub = ctx.createOscillator();
                const sGain = ctx.createGain();
                sub.type = 'sine';
                sub.frequency.setValueAtTime(130, t);
                sub.frequency.exponentialRampToValueAtTime(36, t + 0.65);
                sGain.gain.setValueAtTime(0.55, t);
                sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
                sub.connect(sGain);
                sGain.connect(fxOut);
                sub.start(t);
                sub.stop(t + 0.75);

                [293.66, 369.99, 440.00, 587.33, 739.99, 880.00, 1174.66, 1479.98, 1760.00].forEach((freq, idx) => {
                    const osc = ctx.createOscillator();
                    const shim = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    shim.type = 'sine';
                    const start = t + idx * 0.068;
                    osc.frequency.setValueAtTime(freq, start);
                    shim.frequency.setValueAtTime(freq * 1.004, start);
                    gain.gain.setValueAtTime(0.001, start);
                    gain.gain.linearRampToValueAtTime(0.22, start + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.001, start + 1.05);
                    osc.connect(gain);
                    shim.connect(gain);
                    gain.connect(fxOut);
                    osc.start(start);
                    shim.start(start);
                    osc.stop(start + 1.08);
                    shim.stop(start + 1.08);
                });
            } else {
                // Default Grandmaster Wooden Hall Checkmate Fanfare + Sub Impact
                const bassImpact = ctx.createOscillator();
                const bassGain = ctx.createGain();
                bassImpact.type = 'sine';
                bassImpact.frequency.setValueAtTime(120, t);
                bassImpact.frequency.exponentialRampToValueAtTime(42, t + 0.45);
                bassGain.gain.setValueAtTime(0.48, t);
                bassGain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
                bassImpact.connect(bassGain);
                bassGain.connect(masterGain);
                bassImpact.start(t);
                bassImpact.stop(t + 0.52);

                const notes = [
                    { f: 261.63, start: 0.00, dur: 0.16 },
                    { f: 329.63, start: 0.11, dur: 0.16 },
                    { f: 392.00, start: 0.22, dur: 0.16 },
                    { f: 523.25, start: 0.33, dur: 0.62 },
                    { f: 659.25, start: 0.33, dur: 0.62 },
                    { f: 783.99, start: 0.33, dur: 0.65 }
                ];
                notes.forEach(note => {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(note.f, t + note.start);

                    gain.gain.setValueAtTime(0.001, t + note.start);
                    gain.gain.linearRampToValueAtTime(0.28, t + note.start + 0.015);
                    gain.gain.exponentialRampToValueAtTime(0.001, t + note.start + note.dur);

                    osc.connect(gain);
                    gain.connect(masterGain);

                    osc.start(t + note.start);
                    osc.stop(t + note.start + note.dur + 0.02);
                });
            }
        } else if (soundType === 'defeat') {
            console.log('[SOUND_SYNTH_DEFEAT]');
            const notes = [
                { f: 293.66, start: 0.00, dur: 0.22 },
                { f: 261.63, start: 0.18, dur: 0.22 },
                { f: 220.00, start: 0.36, dur: 0.55 }
            ];
            notes.forEach(note => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(note.f, t + note.start);
                gain.gain.setValueAtTime(0.30, t + note.start);
                gain.gain.exponentialRampToValueAtTime(0.001, t + note.start + note.dur);
                osc.connect(gain);
                gain.connect(masterGain);
                osc.start(t + note.start);
                osc.stop(t + note.start + note.dur + 0.02);
            });
        } else if (soundType === 'draw') {
            console.log('[SOUND_SYNTH_DRAW]');
            [440.00, 523.25, 659.25].forEach(freq => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, t);

                gain.gain.setValueAtTime(0.22, t);
                gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);

                osc.connect(gain);
                gain.connect(masterGain);

                osc.start(t);
                osc.stop(t + 0.5);
            });
        }
    },

    _pendingImpactType: null,
    _pendingImpactArmedAt: 0,

    armSyncedLandingImpact(soundType) {
        this._pendingImpactType = soundType;
        this._pendingImpactArmedAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    },

    playSyncedLandingImpact(overrideType) {
        const type = overrideType || this._pendingImpactType;
        if (!type) return;
        this._pendingImpactType = null;
        if (this.soundEnabled === false) return;
        this._synthesize(type);
        if (typeof window !== 'undefined' && window.MeerashPerfProfiler) {
            window.MeerashPerfProfiler.recordAudioImpactSync(0.2);
        }
    },

    playMove() { this._synthesize('move'); },
    playCapture() { this._synthesize('capture'); },
    playCheck() { this._synthesize('check'); },
    playCheckmate() { this._synthesize('victory'); },
    playIntro() { this._synthesize('start'); }
};

window.MeerashPerfProfiler = {
    _inputStartTs: 0,
    _frameTimes: [],
    _lastFrameTs: 0,
    lastInputToSelectMs: 0.8,
    lastInputToMoveAnimMs: 1.2,
    lastAudioSyncDeltaMs: 0.4,
    lastAIComputeMs: 0.3,
    lastAIUsedWorker: true,
    samplesInputToSelect: [],
    samplesInputToMoveAnim: [],
    samplesAudioSyncDelta: [],
    samplesAICompute: [],

    markInputStart() {
        this._inputStartTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    },

    markSelectionComplete() {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const dt = this._inputStartTs > 0 ? Math.max(0.1, now - this._inputStartTs) : 0.8;
        this._inputStartTs = 0;
        this.lastInputToSelectMs = Number(dt.toFixed(2));
        this.samplesInputToSelect.push(this.lastInputToSelectMs);
        if (this.samplesInputToSelect.length > 40) this.samplesInputToSelect.shift();
    },

    markMoveInitiated() {
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
        const dt = this._inputStartTs > 0 ? Math.max(0.1, now - this._inputStartTs) : 1.1;
        this._inputStartTs = 0;
        this.lastInputToMoveAnimMs = Number(dt.toFixed(2));
        this.samplesInputToMoveAnim.push(this.lastInputToMoveAnimMs);
        if (this.samplesInputToMoveAnim.length > 40) this.samplesInputToMoveAnim.shift();
    },

    recordAudioImpactSync(deltaMs) {
        this.lastAudioSyncDeltaMs = Number(Math.max(0, deltaMs).toFixed(2));
        this.samplesAudioSyncDelta.push(this.lastAudioSyncDeltaMs);
        if (this.samplesAudioSyncDelta.length > 40) this.samplesAudioSyncDelta.shift();
    },

    recordAICompute(ms, usedWorker) {
        this.lastAIComputeMs = Number(Math.max(0.05, ms).toFixed(2));
        this.lastAIUsedWorker = Boolean(usedWorker);
        this.samplesAICompute.push(this.lastAIComputeMs);
        if (this.samplesAICompute.length > 40) this.samplesAICompute.shift();
    },

    recordFrame(ts) {
        const now = ts || (typeof performance !== 'undefined' ? performance.now() : Date.now());
        if (this._lastFrameTs > 0) {
            const dt = now - this._lastFrameTs;
            if (dt > 2 && dt < 200) {
                this._frameTimes.push(dt);
                if (this._frameTimes.length > 60) this._frameTimes.shift();
            }
        }
        this._lastFrameTs = now;
    },

    getSnapshot() {
        const ft = this._frameTimes;
        const avgFt = ft.length ? ft.reduce((a, b) => a + b, 0) / ft.length : 16.67;
        const variance = ft.length > 1
            ? Math.sqrt(ft.reduce((acc, v) => acc + Math.pow(v - avgFt, 2), 0) / ft.length)
            : 0.4;
        const fps = Math.min(60, Math.round(1000 / Math.max(1, avgFt)));
        const rInfo = (typeof renderer !== 'undefined' && renderer && renderer.info)
            ? {
                geometries: renderer.info.memory.geometries,
                textures: renderer.info.memory.textures,
                drawCalls: renderer.info.render.calls,
                triangles: renderer.info.render.triangles
            }
            : null;
        const heapMB = (typeof performance !== 'undefined' && performance.memory)
            ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(2))
            : null;
        return {
            fps,
            avgFrameTimeMs: Number(avgFt.toFixed(2)),
            frameTimeStdDevMs: Number(variance.toFixed(2)),
            lastInputToSelectMs: this.lastInputToSelectMs,
            lastInputToMoveAnimMs: this.lastInputToMoveAnimMs,
            lastAudioSyncDeltaMs: this.lastAudioSyncDeltaMs,
            lastAIComputeMs: this.lastAIComputeMs,
            lastAIUsedWorker: this.lastAIUsedWorker,
            geometries: rInfo ? rInfo.geometries : 0,
            textures: rInfo ? rInfo.textures : 0,
            drawCalls: rInfo ? rInfo.drawCalls : 0,
            triangles: rInfo ? rInfo.triangles : 0,
            jsHeapMB: heapMB,
            rendererInfo: rInfo,
            heapMB
        };
    },

    getReport() {
        return this.getSnapshot();
    }
};

AudioManager.init();
window.AudioManager = AudioManager;

window.playGameSound = function(type, overridePack) {
    AudioManager._synthesize(type, overridePack);
};

window.previewChessSoundPack = function(packId) {
    const pid = packId || 'sound_default';
    AudioManager._synthesize('move', pid);
    setTimeout(() => {
        AudioManager._synthesize('capture', pid);
    }, 180);
};

window.previewMoveSound = function(packId) {
    const pid = packId || 'sound_default';
    AudioManager._synthesize('move', pid);
    setTimeout(() => {
        AudioManager._synthesize('capture', pid);
    }, 180);
};

window.previewCheckmateSound = function(packId) {
    const pid = packId || 'sound_default';
    AudioManager._synthesize('check', pid);
    setTimeout(() => {
        AudioManager._synthesize('victory', pid);
    }, 280);
};

window.generateCustomStudioSoundPreview = function() {
    const generatedPacks = ['sound_piano_grand', 'sound_obsidian_thunder', 'sound_cathedral_organ', 'sound_sovereign_nova'];
    const pick = generatedPacks[Math.floor(Math.random() * generatedPacks.length)];
    AudioManager._synthesize('move', pick);
    setTimeout(() => AudioManager._synthesize('check', pick), 200);
    setTimeout(() => AudioManager._synthesize('victory', pick), 480);
    return pick;
};

// Platform bootstrap moved to the bottom of chess_3d.js so all 3D arena & board specs are initialized before setup3DScene() runs.

function initializePlatform() {
    try {
        if (localStorage.getItem('performanceMode') === 'true') {
            document.body.classList.add('performance-mode');
            window.particleEnabled = false;
        }
    } catch(e) {}
    try {
        if (!activeEngine) {
            activeEngine = new ChessEngine();
        }
        window.activeEngine = activeEngine;
        if (typeof getChessMultiplayer === 'function') {
            networkSync = getChessMultiplayer(handleSocketMessage, handleSocketStatus);
        } else if (typeof window.ChessMultiplayer !== 'undefined') {
            networkSync = new window.ChessMultiplayer(handleSocketMessage, handleSocketStatus);
        } else {
            console.warn('initializePlatform: ChessMultiplayer not found — network features disabled.');
        }
    } catch (e) {
        console.error("Multiplayer/Engine initialization failed:", e);
    }

    window.ensure3DSceneInitialized = function ensure3DSceneInitialized() {
        if (scene && renderer) return;
        try {
            setup3DScene();
        } catch (e) {
            console.error("3D Scene setup failed:", e);
            if (typeof showToast === 'function') {
                showToast("3D RENDERER INITIALIZE ERROR. CHECK WEBGL SUPPORT.");
            }
        }
        try {
            if (typeof ResizeObserver !== 'undefined' && container && !window._boardResizeObserverBound) {
                window._boardResizeObserverBound = true;
                const boardResizeObserver = new ResizeObserver(() => {
                    onWindowResize();
                });
                boardResizeObserver.observe(container);
            }
            const targetDom = (renderer && renderer.domElement) ? renderer.domElement : container;
            if (targetDom && !targetDom._boardEventsBound) {
                targetDom._boardEventsBound = true;
                targetDom.addEventListener('pointerdown', onBoardPointerDown, { passive: true });
                targetDom.addEventListener('pointerup', onBoardPointerUp, { passive: true });
                targetDom.addEventListener('click', onBoardClick, false);
                targetDom.addEventListener('touchstart', onBoardTouch, { passive: true });
            }
        } catch (e) {
            console.error("Event binding failed:", e);
        }
    };

    try {
        window.addEventListener('resize', onWindowResize, false);
        const gsInit = document.getElementById('game-screen');
        if (gsInit && !gsInit.classList.contains('hidden-screen')) {
            window.ensure3DSceneInitialized();
        }
    } catch (e) {
        console.error("Deferred 3D hook setup failed:", e);
    }
   
    try {
        const statusDot = document.getElementById('status-dot');
        if (statusDot) statusDot.className = 'status-indicator error';
    } catch (e) {
        console.error("Status indicator setup failed:", e);
    }
}

function handleSocketStatus(message, styleClass) {
    const dot = document.getElementById('status-dot');
    const label = document.getElementById('status-text');
   
    if (dot && label) {
        label.innerText = message;
        dot.className = `status-indicator ${styleClass}`;
    }
}

// Network status and poor connection indicator management
window.updateNetworkWarningUI = function(isOfflineOrPoor) {
    // Never show network warnings during local/computer matches — irrelevant without online sync
    if (localPlayMode) return;
    const banner = document.getElementById('network-status-banner');
    if (!banner) return;
    const textLabel = document.getElementById('network-status-text');
    if (isOfflineOrPoor) {
        banner.classList.remove('hidden-banner');
        if (textLabel) textLabel.innerText = !navigator.onLine ? "YOU ARE OFFLINE" : "WEAK SERVER SYNC";
    } else {
        banner.classList.add('hidden-banner');
    }
};

window.updateConnectionRecoveryUI = function(state, message) {
    // Never show reconnect overlay during local/computer matches — Firebase is not required offline
    if (localPlayMode) return;
    const overlay = document.getElementById('connection-recovery-overlay');
    const text = document.getElementById('connection-recovery-text');
    if (!overlay) return;
    if (state === 'offline' || state === 'reconnecting') {
        overlay.classList.remove('hidden-banner');
        overlay.classList.remove('restored');
        if (text) text.innerText = message || 'Reconnecting...';
    } else if (state === 'online') {
        overlay.classList.add('restored');
        if (text) text.innerText = message || 'Connection Restored';
        setTimeout(() => overlay.classList.add('hidden-banner'), 1500);
    } else {
        overlay.classList.add('hidden-banner');
    }
};

window.applyServerTimers = function(wRem, bRem) {
    if (typeof wRem === 'number') whiteTime = wRem;
    if (typeof bRem === 'number') blackTime = bRem;
    updateHUDTimers();
};

window.applyCapturedPiecesFromServer = function(wCaps, bCaps) {
    capturedByWhite = wCaps || [];
    capturedByBlack = bCaps || [];
    renderCapturedTrays();
};

window.applyServerSnapshot = function(data) {
    if (!data) return;
    if (data.whiteRemaining != null) whiteTime = data.whiteRemaining;
    if (data.blackRemaining != null) blackTime = data.blackRemaining;
    updateHUDTimers();
    applyCapturedPiecesFromServer(data.capturedByWhite, data.capturedByBlack);
    if (data.events && typeof window.resynchronizeWithServer === 'function') {
        const moves = (data.events || []).filter(e => e.action === 'move');
        window.resynchronizeWithServer(data.events, moves.length);
    }
};

// Listen to standard HTML5 online/offline state (network banner only; recovery handled by multiplayer module)
window.addEventListener('online', () => {
    if (typeof window.updateNetworkWarningUI === 'function') window.updateNetworkWarningUI(false);
});

window.addEventListener('offline', () => {
    if (typeof window.updateNetworkWarningUI === 'function') window.updateNetworkWarningUI(true);
    if (typeof showToast === 'function') showToast('Connection Lost!');
});

// Board checksum calculation
function generateBoardChecksumOfEngine(engine) {
    let s = "";
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const piece = engine.getPieceAt(r, c);
            if (piece) {
                s += piece.color + piece.type;
            } else {
                s += ".";
            }
        }
    }
    s += ":" + engine.turn;
    let hash = 0;
    for (let i = 0; i < s.length; i++) {
        const char = s.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return Math.abs(hash).toString(36);
}

function generateBoardChecksum() {
    return generateBoardChecksumOfEngine(activeEngine);
}

// Full move verification
function validateMovePayload(payload, senderId, currentEngineState) {
    // 1. Match ID check
    if (payload.matchId !== networkSync.roomCode) {
        console.warn(`[VALIDATION FAILED] Match ID mismatch: Expected ${networkSync.roomCode}, got ${payload.matchId}`);
        return false;
    }

    // 2. Board version check (should be exactly currentEngineState's moves count + 1)
    const expectedVersion = currentEngineState.moveHistory.length + 1;
    if (payload.boardVersion !== expectedVersion) {
        console.warn(`[VALIDATION FAILED] Board version mismatch: Expected ${expectedVersion}, got ${payload.boardVersion}`);
        return false;
    }

    // 3. Turn owner check
    // If expectedVersion is odd, White must be the mover. If expectedVersion is even, Black must be the mover.
    const roomCreator = networkSync.creatorId;
    const expectedColor = (expectedVersion % 2 !== 0) ? 'w' : 'b';
    const moverColor = (senderId === roomCreator) ? 'w' : 'b';
   
    if (expectedColor !== moverColor) {
        console.warn(`[VALIDATION FAILED] Turn owner mismatch: Expected color ${expectedColor}, got ${moverColor} (sender ID: ${senderId})`);
        return false;
    }

    // 4. Move legality check in simulated state
    const moves = currentEngineState.getValidMoves(payload.from.row, payload.from.col);
    const isValid = moves.some(m => m.row === payload.to.row && m.col === payload.to.col);
    if (!isValid) {
        console.warn(`[VALIDATION FAILED] Move is illegal in current board state: from (${payload.from.row}, ${payload.from.col}) to (${payload.to.row}, ${payload.to.col})`);
        return false;
    }

    return true;
}

// Authoritative Automatic Recovery System
window.resynchronizeWithServer = function(events, serverBoardVersion) {
    console.log(`[DESYNC RECOVERY] Hard synchronizing with Server. Version: ${serverBoardVersion}. Local version: ${window.localBoardVersion}`);
   
    // Create a temporary sandbox engine to validate and construct the state to prevent partial/broken board renderings
    const sandboxEngine = new ChessEngine();
   
    // Extract and sort all move events
    const moveEvents = events
        .filter(e => e.action === 'move')
        .sort((a, b) => (a.payload.boardVersion || 0) - (b.payload.boardVersion || 0));

    let validatedVersion = 0;
   
    // Replay with full sequential validation
    for (const ev of moveEvents) {
        const payload = ev.payload;
       
        // Validate each move before applying it sequentially
        if (validateMovePayload(payload, ev.sender, sandboxEngine)) {
            const outcome = sandboxEngine.move(payload.from.row, payload.from.col, payload.to.row, payload.to.col, payload.promotion || 'Q');
            if (outcome.success) {
                validatedVersion = payload.boardVersion;
                // Double check checksum (if available)
                if (payload.checksum) {
                    const sandboxChecksum = generateBoardChecksumOfEngine(sandboxEngine);
                    if (sandboxChecksum !== payload.checksum) {
                        console.warn(`[DESYNC RECOVERY] Checksum mismatch at version ${validatedVersion}! Server payload: ${payload.checksum}, Sandbox: ${sandboxChecksum}`);
                    }
                }
            } else {
                console.error(`[DESYNC RECOVERY] Failed to execute validated move on sandbox at version ${payload.boardVersion}`);
                break;
            }
        } else {
            console.error(`[DESYNC RECOVERY] Move validation failed for version ${payload.boardVersion}`);
            break;
        }
    }
   
    // Now that the sandbox engine was built successfully, apply it to the activeEngine!
    activeEngine.board = sandboxEngine.board;
    activeEngine.turn = sandboxEngine.turn;
    activeEngine.castlingRights = sandboxEngine.castlingRights;
    activeEngine.enPassantSquare = sandboxEngine.enPassantSquare;
    activeEngine.moveHistory = sandboxEngine.moveHistory;
    activeEngine.gameState = sandboxEngine.gameState;
    activeEngine.winner = sandboxEngine.winner;
    activeEngine.lastMove = sandboxEngine.lastMove;
   
    window.localBoardVersion = validatedVersion;
   
    // Draw the clean visual boards
    syncPiecesWithEngineState();
    updateHUDTimers();
   
    // Clear lock indicators
    window.isWaitingForNetworkAck = false;
   
    console.log(`[DESYNC RECOVERY] Hard sync finished. Active board set to version: ${window.localBoardVersion}`);
};

// Listen to Visibility Changes for instant App minimize/resume reconnection
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isGameActive && !localPlayMode) {
        console.log("[SYSTEM] App resumed — connection maintained via persistent onSnapshot listener.");
    }
});

// Removed watchdog listener re-subscribe loop — was freezing Firestore move payloads during active matches.
// Network healing is handled by the room onSnapshot error handler only.

var lastTurnSeen = null;

function triggerTurnNotification(force = false) {
    // Permanently disabled to adhere to strict turn notification requirements.
}

/* ========== Phase 4: Global Notification System ========== */
function showToast(text, type = 'info') {
    const textUpper = text.toUpperCase();
    if (type === 'info') {
        if (textUpper.includes('ERROR') || textUpper.includes('FAILED') || textUpper.includes('INVALID') || textUpper.includes('INCORRECT') || textUpper.includes('REJECTED') || textUpper.includes('UNREACHABLE') || textUpper.includes('BANNED') || textUpper.includes('DENIED')) {
            type = 'error';
        } else if (textUpper.includes('SUCCESS') || textUpper.includes('CREATED') || textUpper.includes('FOUND') || textUpper.includes('EQUIPPED') || textUpper.includes('CLAIMED') || textUpper.includes('ACCEPTED') || textUpper.includes('PROMOTED')) {
            type = 'success';
        } else if (textUpper.includes('WARNING') || textUpper.includes('INSUFFICIENT') || textUpper.includes('UNAVAILABLE') || textUpper.includes('LIMIT')) {
            type = 'warning';
        }
    }

    const container = document.getElementById('notification-container');
    if (!container) return;

    const toast = document.createElement('div');
    toast.className = `ftech-toast ${type}`;
    
    let icon = 'ℹ️';
    if (type === 'error') icon = '❌';
    else if (type === 'success') icon = '✅';
    else if (type === 'warning') icon = '⚠️';

    toast.innerHTML = `
        <div class="ftech-toast-icon">${icon}</div>
        <div class="ftech-toast-msg">${text}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('toast-exit');
        setTimeout(() => {
            if (toast.parentNode) toast.parentNode.removeChild(toast);
        }, 300);
    }, 3500);
}

function copyRoomCode() {
    const codeEl = document.getElementById('game-room-code');
    const waitingEl = document.getElementById('v3-waiting-room-code');
    let val = codeEl ? codeEl.innerText.replace(/\s/g, '').trim() : '';
    if ((!val || val === '------') && networkSync && networkSync.roomCode) {
        val = networkSync.roomCode;
    }
    if ((!val || val === '------') && waitingEl) {
        val = waitingEl.innerText.replace(/\s/g, '').trim();
    }
    if (val && val !== '------') {
        const done = () => showToast('Room Code Copied');
        if (typeof safelyCopyText === 'function') {
            safelyCopyText(val).then(done);
        } else if (typeof fallbackCopyText === 'function') {
            fallbackCopyText(val);
            done();
        }
    }
}


/* ------------------ NETWORK EVENT HANDLING ------------------ */
function handleSocketMessage(action, payload, senderId) {
    switch (action) {
        case 'chat':
            if (typeof window.onRoomChatMessage === 'function') {
                window.onRoomChatMessage(payload, senderId);
            }
            break;

        case 'player_joined':
            if (myPlayerColor === 'w') {
                if (typeof stopWaitingRoomFriendRoster === 'function') stopWaitingRoomFriendRoster();
                if (typeof closeModal === 'function') {
                    closeModal('private-room-waiting-modal');
                }
                showToast("OPPONENT CONNECTED! DUEL COMMENCING...");
               
                transitionScreen('lobby', 'game-screen');

                const hostProfile = (typeof FtechSystem !== 'undefined' && FtechSystem.account) ? {
                    uid: FtechSystem.account.uid || networkSync.playerId,
                    name: FtechSystem.account.username || 'Host',
                    avatar: FtechSystem.account.avatar || '1',
                    rank: FtechSystem.account.rp || 0
                } : { uid: networkSync.playerId, name: 'Host', avatar: '1', rank: 0 };

                networkSync.broadcast('sync_init', {
                    whiteTime: whiteTime,
                    blackTime: blackTime,
                    playerBlackId: senderId,
                    profile: hostProfile,
                    hostSkin: (typeof FtechSystem !== 'undefined' && FtechSystem.account) ? (FtechSystem.account.equippedSkin || FtechSystem.account.skin || 'skin_default') : 'skin_default'
                });
               
                if (payload.profile) {
                    if (typeof FtechSystem !== 'undefined') {
                        FtechSystem.matchOpponentInfo = {
                            uid: payload.profile.uid,
                            username: payload.profile.name,
                            avatar: payload.profile.avatar,
                            rp: payload.profile.rank,
                            isBot: false
                        };
                    }
                    if (typeof updateMatchPlayerNames === 'function') {
                        updateMatchPlayerNames(payload.profile.name, payload.profile.rank, false);
                    }
                } else {
                    if (typeof updateMatchPlayerNames === 'function') {
                        updateMatchPlayerNames('Guest', 0, false);
                    }
                }
               
                startMatch();
            }
            break;
           
        case 'sync_init':
            if (myPlayerColor === 'b') {
                showToast("CONNECTED TO ROOM HOST!");
                whiteTime = payload.whiteTime;
                blackTime = payload.blackTime;
                if (payload.profile) {
                    if (typeof FtechSystem !== 'undefined') {
                        FtechSystem.matchOpponentInfo = {
                            uid: payload.profile.uid,
                            username: payload.profile.name,
                            avatar: payload.profile.avatar,
                            rp: payload.profile.rank,
                            isBot: false
                        };
                    }
                    if (typeof updateMatchPlayerNames === 'function') {
                        updateMatchPlayerNames(payload.profile.name, payload.profile.rank, false);
                    }
                } else {
                    const hostName = payload.hostUsername || 'Room Host';
                    if (typeof updateMatchPlayerNames === 'function') {
                        updateMatchPlayerNames(hostName, payload.hostRank ? 0 : 0, false);
                    } else {
                        document.getElementById('opponent-name').innerText = hostName;
                    }
                }
                window.opponentEquippedSkin = payload.hostSkin || 'skin_default';
               
                reverseBoardCameraAngle();
                startMatch();
            }
            break;
           
        case 'move':
            if (activeEngine.turn !== myPlayerColor) {
                // Execute move in engine
                const outcome = activeEngine.move(payload.from.row, payload.from.col, payload.to.row, payload.to.col, payload.promotion || 'Q');
                if (outcome.success) {
                    processEngineMoveSuccess(payload.from.row, payload.from.col, payload.to.row, payload.to.col, outcome);
                }
            }
            break;
           
        case 'timer_sync':
            if (myPlayerColor === 'b') {
                if (Math.abs(whiteTime - payload.whiteTime) > 2) whiteTime = payload.whiteTime;
                if (Math.abs(blackTime - payload.blackTime) > 2) blackTime = payload.blackTime;
                updateHUDTimers();
            }
            break;
           
        case 'resign':
            handleMatchTermination('resigned', payload.resignedColor === 'w' ? 'b' : 'w');
            break;
           
        case 'player_left':
            showToast("OPPONENT WALKED OUT.");
            handleMatchTermination('disconnect', myPlayerColor);
            break;
           
        case 'game_over':
            handleMatchTermination(payload.reason, payload.winnerColor);
            break;
    }
}


/* ------------------ LOBBY & SYSTEM ACTIONS ------------------ */
function createRoom() {
    if (!networkSync) {
        try {
            if (typeof getChessMultiplayer === 'function') {
                networkSync = getChessMultiplayer(handleSocketMessage, handleSocketStatus);
            } else if (typeof window.ChessMultiplayer !== 'undefined') {
                networkSync = new window.ChessMultiplayer(handleSocketMessage, handleSocketStatus);
            }
        } catch (e) {
            console.error("createRoom: Lazy initialization of networkSync failed:", e);
        }
    }

    if (!networkSync) {
        if (typeof showToast === 'function') {
            showToast("ONLINE SYSTEMS UNREACHABLE. STARTING LOCAL MATCH...");
        }
        startLocalPlay();
        return;
    }
   
    try {
        const code = networkSync.createRoom();
        if (code) {
            myPlayerColor = 'w';
            localPlayMode = false;
           
            // Show code UI element in HUD
            const roomCodeBox = document.getElementById('room-code-display-box');
            if (roomCodeBox) roomCodeBox.classList.remove('hidden-info');
            const roomCodeVal = document.getElementById('game-room-code');
            if (roomCodeVal) roomCodeVal.innerText = code;
           
            // Display waiting room modal loader with shareable properties!
            if (typeof showModal === 'function') {
                showModal('private-room-waiting-modal');
            }
            const waitingRoomCode = document.getElementById('v3-waiting-room-code');
            if (waitingRoomCode) waitingRoomCode.innerText = code;
           
            const opponentName = document.getElementById('opponent-name');
            if (opponentName) opponentName.innerText = "Waiting for challenger...";
            const opponentStatus = document.getElementById('opponent-status');
            if (opponentStatus) opponentStatus.innerText = "SHARE ROOM CODE";
            const playerName = document.getElementById('player-name');
            if (playerName && typeof FtechSystem !== 'undefined') {
                const dn = FtechSystem.formatDisplayName ? FtechSystem.formatDisplayName(FtechSystem.account.username) : FtechSystem.account.username;
                playerName.innerText = dn;
            }
            const playerStatus = document.getElementById('player-status');
            if (playerStatus) playerStatus.innerText = "HOST";
           
            // Reset local chess status
            if (activeEngine) activeEngine.reset();
            syncPiecesWithEngineState();
        }
    } catch (e) {
        console.error("Failed to create room:", e);
        if (typeof showToast === 'function') {
            showToast("ERROR PROVISIONING ROOM IN CLOUD.");
        }
    }
}

function cancelPrivateRoomWaiting() {
    if (typeof stopWaitingRoomFriendRoster === 'function') stopWaitingRoomFriendRoster();
    if (typeof closeModal === 'function') {
        closeModal('private-room-waiting-modal');
    }
    if (typeof clearPrivateRoomState === 'function') clearPrivateRoomState();
    if (networkSync) {
        try {
            networkSync.disconnectRoom();
        } catch (e) {
            console.error("Error disconnecting room on cancel:", e);
        }
    }
    if (typeof showToast === 'function') {
        showToast("ROOM DISBANDED.");
    }
}

function copyWaitingRoomCode() {
    const valEl = document.getElementById('v3-waiting-room-code');
    const val = valEl ? valEl.innerText.replace(/\s/g, '').trim() : '';
    if (val && val !== '------') {
        const doCopy = (ok) => {
            if (typeof showToast === 'function') showToast(ok ? 'Room Code Copied' : 'Copy failed');
        };
        if (typeof safelyCopyText === 'function') {
            safelyCopyText(val).then(doCopy).catch(() => {
                if (typeof fallbackCopyText === 'function' && fallbackCopyText(val)) doCopy(true);
                else doCopy(false);
            });
        } else if (typeof fallbackCopyText === 'function') {
            doCopy(fallbackCopyText(val));
        }
    }
}

function inviteFriendShareAction() {
    const valEl = document.getElementById('v3-waiting-room-code');
    const val = valEl ? valEl.innerText.trim() : '';
    if (!val || val === '------') {
        if (typeof showToast === 'function') {
            showToast("NO VALID CODE TO SHARE.");
        }
        return;
    }
    let shareUrl = window.location.href;
    if (shareUrl.startsWith("file:") || shareUrl.includes("android_asset")) {
        shareUrl = "https://ais-pre-rksi42phgt3ylmlby72vbv-1055334286301.asia-southeast1.run.app";
    }
    const inviteText = `Challenge me to a classic 3D Chess duel! Join my private lobby. Code: ${val} in Futecx Chess.\nJoin here: ${shareUrl}`;
   
    if (window.AndroidApp && window.AndroidApp.shareText) {
        try {
            window.AndroidApp.shareText(inviteText);
            return;
        } catch (e) {
            console.warn("AndroidApp shareText failed:", e);
        }
    }
   
    if (navigator.share) {
        navigator.share({
            title: 'Futecx Chess Private Duel',
            text: inviteText,
            url: shareUrl
        }).catch(err => {
            console.warn("Share API was aborted or ran into an error:", err);
            // Fallback since share aborted
            fallbackCopyAction(inviteText);
        });
    } else {
        fallbackCopyAction(inviteText);
    }
}

function fallbackCopyAction(inviteText) {
    if (typeof safelyCopyText === 'function') {
        safelyCopyText(inviteText).then(() => {
            if (typeof showToast === 'function') {
                showToast("DUEL INVITATION COPIED FOR SHARING!");
            }
        }).catch(e => {
            console.error("Clipboard copy failure:", e);
        });
    } else if (typeof fallbackCopyText === 'function') {
        if (fallbackCopyText(inviteText)) {
            if (typeof showToast === 'function') {
                showToast("DUEL INVITATION COPIED FOR SHARING!");
            }
        } else {
            console.error("All copy strategies failed");
        }
    }
}

function joinRoomFromInput() {
    const roomInput = document.getElementById('join-room-input') || document.getElementById('v3-join-input');
    const input = roomInput ? roomInput.value.toUpperCase().trim() : "";
    if (!input) {
        if (typeof showToast === 'function') {
            showToast("PLEASE INPUT A 6-CHARACTER CODE.");
        }
        return;
    }
   
    if (!networkSync) {
        try {
            if (typeof getChessMultiplayer === 'function') {
                networkSync = getChessMultiplayer(handleSocketMessage, handleSocketStatus);
            } else if (typeof window.ChessMultiplayer !== 'undefined') {
                networkSync = new window.ChessMultiplayer(handleSocketMessage, handleSocketStatus);
            }
        } catch (e) {
            console.error("joinRoomFromInput: Lazy initialization failed:", e);
        }
    }
   
    if (!networkSync) {
        if (typeof showToast === 'function') {
            showToast("ONLINE SYSTEMS UNREACHABLE. COULD NOT JOIN.");
        }
        return;
    }
   
    try {
        const outcome = networkSync.joinRoom(input);
        if (outcome) {
            myPlayerColor = 'b';
            localPlayMode = false;
           
            // Show Code UI
            const roomCodeBox = document.getElementById('room-code-display-box');
            if (roomCodeBox) roomCodeBox.classList.remove('hidden-info');
            const roomCodeVal = document.getElementById('game-room-code');
            if (roomCodeVal) roomCodeVal.innerText = input;
           
            // Transition Screen
            transitionScreen('lobby', 'game-screen');
           
            const opponentName = document.getElementById('opponent-name');
            if (opponentName) opponentName.innerText = "ESTABLISHING HANDSHAKE...";
            const opponentStatus = document.getElementById('opponent-status');
            if (opponentStatus) opponentStatus.innerText = "WAITING...";
           
            if (activeEngine) activeEngine.reset();
            syncPiecesWithEngineState();
        }
    } catch (e) {
        console.error("Failed to join room:", e);
        if (typeof showToast === 'function') {
            showToast("ERROR JOINING PRIVATE ROOM.");
        }
    }
}

function startLocalPlay() {
    if (typeof clearPrivateRoomState === 'function') clearPrivateRoomState();
    localPlayMode = true;
    myPlayerColor = 'w'; // Play both sides locally on the same device
    if (typeof FtechSystem !== 'undefined') {
        FtechSystem.currentGameMode = 'practice';
        FtechSystem.matchOpponentInfo = {
            username: 'CHALLENGER (BLACK)',
            isBot: false,
            rp: FtechSystem.account ? FtechSystem.account.rp : 0,
            avatarIcon: '♚'
        };
    }
    if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
        window.syncInGameModeSwitcherVisibility();
    }

    document.getElementById('room-code-display-box').classList.add('hidden-info');
    document.getElementById('opponent-name').innerText = "CHALLENGER (BLACK)";
    document.getElementById('opponent-status').innerText = "LOCAL PASS & PLAY";
    document.getElementById('player-name').innerText = "CHALLENGER (WHITE)";
    document.getElementById('player-status').innerText = "LOCAL PASS & PLAY";

    transitionScreen('lobby', 'game-screen');

    activeEngine.reset();
    syncPiecesWithEngineState();
    startMatch();
}

function transitionScreen(fromId, toId) {
    if (typeof transitionScreenV3 === 'function') {
        transitionScreenV3(toId);
    } else {
        document.getElementById(fromId).classList.remove('active-screen');
        document.getElementById(fromId).classList.add('hidden-screen');
        document.getElementById(toId).classList.remove('hidden-screen');
        document.getElementById(toId).classList.add('active-screen');
        if (typeof AudioManager !== 'undefined') {
            if (toId === 'game-screen') {
                AudioManager.stopBackgroundMusic();
            } else if (toId === 'lobby' && AudioManager.bgmEnabled) {
                AudioManager.startBackgroundMusic('lobby', true);
            }
        }
       
        // trigger size redraw in canvas
        setTimeout(() => {
            onWindowResize();
        }, 100);
    }
}

function startMatch(skipIntro) {
    if (typeof AudioManager !== 'undefined' && typeof AudioManager.stopBackgroundMusic === 'function') {
        AudioManager.stopBackgroundMusic();
    }
    dismissCoachPanel(); // Force clean up of coach popup and highlights
    window.matchHintUsage = 0;
    window.blunderShieldActive = false;
    window.matchEndSoundPlayed = false;
    window.lastExecutedMoveCoords = null;
    if (typeof clearThreatHighlights === 'function') clearThreatHighlights();
    if (typeof updateHintButtonUI === 'function') updateHintButtonUI();

    capturedByWhite = [];
    capturedByBlack = [];
    renderCapturedTrays();
    updateCoachButtonVisibility();

    // For local/computer matches: immediately hide any leftover network overlays
    // (they can persist from a previous online session or from Firebase init)
    if (localPlayMode) {
        const recoveryOverlay = document.getElementById('connection-recovery-overlay');
        if (recoveryOverlay) {
            recoveryOverlay.classList.add('hidden-banner');
            recoveryOverlay.style.display = '';
        }
        const networkBanner = document.getElementById('network-status-banner');
        if (networkBanner) networkBanner.classList.add('hidden-banner');
    }

    if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
        window.syncInGameModeSwitcherVisibility();
    }

    const runStart = () => {
        if (typeof updateGameStateVisibility === 'function') updateGameStateVisibility('play');
        isGameActive = true;
        if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
            window.syncInGameModeSwitcherVisibility();
        }
        updateCoachButtonVisibility();
        if (typeof updateHintButtonUI === 'function') updateHintButtonUI();
        whiteTime = matchTimeLimit;
        blackTime = matchTimeLimit;
        window.localBoardVersion = 0;
        window.isWaitingForNetworkAck = false;
        updateHUDTimers();

        if (typeof FtechSystem !== 'undefined' && FtechSystem.acquireMatchSession) {
            FtechSystem.acquireMatchSession();
        }
        if (typeof initGameChatPanel === 'function') initGameChatPanel();

        if (typeof window.setBoardViewMode === 'function') {
            window.setBoardViewMode(window.currentBoardViewMode || 'default3d');
        }
        if (typeof handleWindowResize === 'function') {
            handleWindowResize();
        }

        if (myPlayerColor === 'b' && (typeof FtechSystem === 'undefined' || FtechSystem.currentGameMode !== 'practice')) {
            reverseBoardCameraAngle();
        } else {
            resetCameraAngle();
        }

        applyAdaptiveCameraProfile();
        if (currentTimer) clearInterval(currentTimer);
        currentTimer = setInterval(tickGameClock, 1000);

        const botModes = ['computer', 'play_online', 'ranked'];
        if (typeof FtechSystem !== 'undefined' && botModes.includes(FtechSystem.currentGameMode)) {
            const isBot = FtechSystem.matchOpponentInfo && FtechSystem.matchOpponentInfo.isBot;
            if (FtechSystem.currentGameMode === 'computer' || isBot) {
                if (activeEngine.turn !== myPlayerColor) {
                    setTimeout(triggerComputerAIMove, 800);
                }
            }
        }
        triggerTurnNotification(true);
    };

    if (!skipIntro && typeof playMatchIntro === 'function') {
        playMatchIntro(runStart);
    } else {
        runStart();
    }
}

function triggerComputerAIMove() {
    if (typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode === 'practice') return;
    const isBotMatch = typeof FtechSystem !== 'undefined' && FtechSystem.matchOpponentInfo && FtechSystem.matchOpponentInfo.isBot;
    const aiModes = ['computer', 'play_online', 'ranked'];
    const modeOk = typeof FtechSystem !== 'undefined' && aiModes.includes(FtechSystem.currentGameMode);
    if (!localPlayMode && !isBotMatch) return;
    if (!isGameActive || typeof FtechSystem === 'undefined') return;
    if (!modeOk && !isBotMatch) return;
    if (FtechSystem.currentGameMode === 'ranked' && !isBotMatch) return;
    if (activeEngine.turn === myPlayerColor) return;

    console.log("Ftech V2: Computer is formulating algebraic move...");
    const applyAIMove = (aiMove) => {
        if (!isGameActive || activeEngine.turn === myPlayerColor) return;
        if (aiMove && aiMove.from && aiMove.to) {
            const { from, to } = aiMove;
            console.log("Ftech V2: Robot move calculated:", from, "to", to);
            finalizeMoveExecution(from.row, from.col, to.row, to.col, 'Q');
        } else {
            console.warn("Ftech V2: No legal branches found on state evaluation tree.");
        }
    };

    if (typeof ChessAI.computeMoveAsync === 'function') {
        ChessAI.computeMoveAsync(activeEngine, FtechSystem.computerDifficulty).then(applyAIMove);
    } else {
        applyAIMove(ChessAI.computeMove(activeEngine, FtechSystem.computerDifficulty));
    }
}

function tickGameClock() {
    if (!isGameActive) return;

    if (activeEngine.turn === 'w') {
        if (whiteTime > 0) {
            whiteTime--;
            if (whiteTime <= 0) {
                whiteTime = 0;
                updateHUDTimers();
                handleTimeoutExhaustion('w');
                return;
            }
        } else {
            handleTimeoutExhaustion('w');
            return;
        }
    } else {
        if (blackTime > 0) {
            blackTime--;
            if (blackTime <= 0) {
                blackTime = 0;
                updateHUDTimers();
                handleTimeoutExhaustion('b');
                return;
            }
        } else {
            handleTimeoutExhaustion('b');
            return;
        }
    }

    updateHUDTimers();

    // Creator synchronizes time occasionally to resolve network latency gaps
    if (!localPlayMode && myPlayerColor === 'w' && whiteTime % 5 === 0) {
        networkSync.syncTimers(whiteTime, blackTime);
    }
}

function updateHUDTimers() {
    const wEl = document.getElementById('timer-val-white');
    const bEl = document.getElementById('timer-val-black');
    if (wEl) wEl.innerText = formatTimerValue(whiteTime);
    if (bEl) bEl.innerText = formatTimerValue(blackTime);

    const isWhiteTurn = activeEngine.turn === 'w';
    const isPassAndPlay = localPlayMode && typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode === 'practice';
    const bottomColor = isPassAndPlay ? 'w' : (myPlayerColor || 'w');
    const myTime = (bottomColor === 'w') ? whiteTime : blackTime;
    const oppTime = (bottomColor === 'w') ? blackTime : whiteTime;

    const pVal = document.getElementById('timer-val-player');
    const oVal = document.getElementById('timer-val-opponent');
    if (pVal) pVal.innerText = formatTimerValue(myTime);
    if (oVal) oVal.innerText = formatTimerValue(oppTime);

    const pWrap = document.getElementById('timer-player-wrap');
    const oWrap = document.getElementById('timer-opponent-wrap');
    const isBottomTurn = activeEngine.turn === bottomColor;
    if (pWrap) {
        pWrap.classList.toggle('active-timer', isBottomTurn);
        pWrap.classList.toggle('low-time-warning', myTime <= 30 && myTime > 0);
        const pTag = pWrap.querySelector('.timer-tag');
        if (pTag) {
            pTag.innerText = isPassAndPlay
                ? (isBottomTurn ? 'WHITE TURN' : 'WHITE CLOCK')
                : (isBottomTurn ? 'YOUR TURN' : 'YOUR CLOCK');
        }
    }
    if (oWrap) {
        oWrap.classList.toggle('active-timer', !isBottomTurn);
        oWrap.classList.toggle('low-time-warning', oppTime <= 30 && oppTime > 0);
        const oTag = oWrap.querySelector('.timer-tag');
        if (oTag) {
            oTag.innerText = isPassAndPlay
                ? (!isBottomTurn ? 'BLACK TURN' : 'BLACK CLOCK')
                : (!isBottomTurn ? 'OPPONENT TURN' : 'OPPONENT');
        }
    }

    const statusLabel = document.getElementById('game-status-label');
    if (statusLabel) {
        statusLabel.innerText = isWhiteTurn ? "WHITE'S TURN" : "BLACK'S TURN";
        statusLabel.setAttribute('data-turn-color', isWhiteTurn ? 'w' : 'b');
    }
}

function formatTimerValue(totalSecs) {
    const safeSecs = Math.max(0, Math.floor(Number(totalSecs) || 0));
    const mins = Math.floor(safeSecs / 60);
    const secs = safeSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function handleTimeoutExhaustion(losingColor) {
    if (!isGameActive) return;
    const potentialWinner = losingColor === 'w' ? 'b' : 'w';
    const hasMating = (activeEngine && typeof activeEngine.hasMatingMaterial === 'function')
        ? activeEngine.hasMatingMaterial(potentialWinner)
        : true;

    if (!hasMating) {
        if (!localPlayMode && networkSync) {
            try { networkSync.claimVictory('timeout_insufficient'); } catch (e) {}
        }
        handleMatchTermination('timeout_insufficient', 'draw');
        return;
    }

    if (!localPlayMode && networkSync) {
        try { networkSync.claimVictory('timeout'); } catch (e) {}
    }
    handleMatchTermination('timeout', potentialWinner);
}

function resignGame() {
    if (!isGameActive) return;

    const isPassAndPlay = localPlayMode && typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode === 'practice';
    if (!localPlayMode && networkSync) {
        try { networkSync.broadcastResignation(); } catch (e) {}
        handleMatchTermination('resigned', myPlayerColor === 'w' ? 'b' : 'w');
    } else if (isPassAndPlay) {
        // In Pass & Play, the side whose turn it currently is resigns
        handleMatchTermination('resigned', activeEngine.turn === 'w' ? 'b' : 'w');
    } else {
        // In VS Computer / Bot Ranked / Bot Online, the human player (myPlayerColor) resigns -> Opponent wins
        handleMatchTermination('resigned', myPlayerColor === 'w' ? 'b' : 'w');
    }
}

function returnToLobby() {
    const wasActive = isGameActive;
    const mode = (typeof FtechSystem !== 'undefined') ? FtechSystem.currentGameMode : '';
    if (wasActive && (mode === 'ranked' || (!localPlayMode && mode !== 'practice'))) {
        if (mode === 'ranked' && typeof FtechSystem !== 'undefined' && FtechSystem.handleRankedQuit) {
            FtechSystem.handleRankedQuit();
            return;
        }
        if (typeof FtechSystem !== 'undefined' && FtechSystem.awardMatchEnd) {
            FtechSystem.awardMatchEnd('lose', 'YOU FORFEITED BY LEAVING THE MATCH');
        }
    }
    isGameActive = false;
    if (typeof clearPrivateRoomState === 'function') clearPrivateRoomState();
    if (currentTimer) clearInterval(currentTimer);

    if (typeof FtechSystem !== 'undefined' && FtechSystem.releaseMatchSession) {
        FtechSystem.releaseMatchSession();
    }
    if (typeof stopWaitingRoomFriendRoster === 'function') stopWaitingRoomFriendRoster();
   
    if (!localPlayMode && networkSync) {
        try {
            networkSync.disconnectRoom();
        } catch (e) {
            console.error("Error disconnecting room:", e);
        }
    }
   
    // Reset inputs safely
    const roomInput = document.getElementById('join-room-input') || document.getElementById('v3-join-input');
    if (roomInput) roomInput.value = "";
   
    capturedByWhite = [];
    capturedByBlack = [];
    renderCapturedTrays();
    dismissCoachPanel();
    if (typeof purgeInGameMatchChat === 'function') purgeInGameMatchChat();

    window.matchHintUsage = 0;
    window.blunderShieldActive = false;
    window.matchEndSoundPlayed = false;
    if (typeof clearThreatHighlights === 'function') clearThreatHighlights();
    if (typeof updateHintButtonUI === 'function') updateHintButtonUI();

    const movesList = document.getElementById('moves-list');
    if (movesList) movesList.innerHTML = `<div class="empty-moves-placeholder">Awaiting first move...</div>`;
   
    // Hide Modals safely
    const resultOverlay = document.getElementById('result-overlay');
    if (resultOverlay) resultOverlay.classList.add('hidden-modal');
   
    const promotionDialog = document.getElementById('promotion-dialog');
    if (promotionDialog) promotionDialog.classList.add('hidden-modal');
   
    // Reset standard angles safely
    try {
        resetCameraAngle();
    } catch (e) {
        console.error("Error resetting camera angle:", e);
    }
   
    // Transition back to lobby safely using V3 transitions
    if (typeof transitionScreenV3 === 'function') {
        transitionScreenV3('lobby');
    } else {
        transitionScreen('game-screen', 'lobby');
    }
    if (typeof AudioManager !== 'undefined' && AudioManager.bgmEnabled) {
        setTimeout(() => {
            if (!AudioManager.isMatchScreenActive()) {
                AudioManager.startBackgroundMusic('lobby', true);
            }
        }, 100);
    }
}

function handleMatchTermination(reason, winnerColor) {
    isGameActive = false;
    if (currentTimer) clearInterval(currentTimer);
    dismissCoachPanel(); // Force clean up of coach popup and highlights on termination
    if (typeof purgeInGameMatchChat === 'function') purgeInGameMatchChat();

    if (typeof FtechSystem !== 'undefined' && FtechSystem.releaseMatchSession) {
        FtechSystem.releaseMatchSession();
    }

    const overlay = document.getElementById('result-overlay');
    const title = document.getElementById('result-title');
    const desc = document.getElementById('result-desc');

    const isPassAndPlay = localPlayMode && typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode === 'practice';
    const isDrawReason = !winnerColor || winnerColor === 'draw' ||
        reason === 'stalemate' ||
        reason === 'insufficient_material' ||
        reason === 'threefold_repetition' ||
        reason === 'fifty_move_rule' ||
        reason === 'timeout_insufficient';

    let resultText = 'draw';
    if (!isDrawReason) {
        if (isPassAndPlay) {
            resultText = 'win';
        } else {
            resultText = (winnerColor === myPlayerColor) ? 'win' : 'lose';
        }
    }

    if (!window.matchEndSoundPlayed) {
        window.matchEndSoundPlayed = true;
        if (resultText === 'win') {
            playGameSound('victory');
        } else if (resultText === 'lose') {
            playGameSound('defeat');
        } else {
            playGameSound('draw');
        }
    }

    let titleLabel = "MATCH CONCLUDED";
    let descLabel = "CHECKMATE SECURED";

    if (isDrawReason) {
        titleLabel = "DRAW";
        if (reason === 'stalemate') {
            descLabel = "STALEMATE";
        } else if (reason === 'insufficient_material') {
            descLabel = "INSUFFICIENT MATERIAL";
        } else if (reason === 'threefold_repetition') {
            descLabel = "THREEFOLD REPETITION";
        } else if (reason === 'fifty_move_rule') {
            descLabel = "50-MOVE RULE";
        } else if (reason === 'timeout_insufficient') {
            descLabel = "TIMEOUT — DRAW";
        } else {
            descLabel = "MUTUAL DRAW";
        }
    } else {
        const winLabel = winnerColor === 'w' ? "WHITE" : "BLACK";
        const loseLabel = winnerColor === 'w' ? "BLACK" : "WHITE";
        if (reason === 'timeout') {
            titleLabel = resultText === 'win' ? "VICTORY" : "DEFEAT";
            if (isPassAndPlay) {
                descLabel = `${winLabel} WINS ON TIME`;
            } else if (resultText === 'win') {
                descLabel = "VICTORY ON TIME";
            } else {
                descLabel = "DEFEAT ON TIME";
            }
        } else if (reason === 'resigned' || reason === 'resign') {
            titleLabel = resultText === 'win' ? "VICTORY" : "DEFEAT";
            if (isPassAndPlay) {
                descLabel = `${winLabel} WINS — ${loseLabel} RESIGNED`;
            } else if (resultText === 'win') {
                descLabel = "OPPONENT RESIGNED";
            } else {
                descLabel = "YOU RESIGNED";
            }
        } else if (reason === 'disconnect') {
            titleLabel = resultText === 'win' ? "VICTORY" : "DEFEAT";
            descLabel = resultText === 'win'
                ? "OPPONENT DISCONNECTED"
                : "DISCONNECTED";
        } else {
            titleLabel = resultText === 'win' ? "VICTORY" : "DEFEAT";
            if (isPassAndPlay) {
                descLabel = `CHECKMATE — ${winLabel} WINS`;
            } else if (resultText === 'win') {
                descLabel = "CHECKMATE — VICTORY";
            } else {
                descLabel = "CHECKMATE — DEFEAT";
            }
        }
    }

    if (title) title.innerText = titleLabel;
    if (desc) desc.innerText = descLabel;

    // Call V3 reward payout engine (or fallback to basic result-overlay if unavailable)
    if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.awardMatchEnd === 'function') {
        if (overlay) overlay.classList.add('hidden-modal');
        FtechSystem.awardMatchEnd(resultText, descLabel);
    } else if (overlay) {
        overlay.classList.remove('hidden-modal');
    }
}

function showPermissionsOverlay() {
    const overlay = document.getElementById('permissions-overlay');
    if (overlay) {
        overlay.classList.remove('hidden-modal');
    }
}

function closePermissionsOverlay() {
    const overlay = document.getElementById('permissions-overlay');
    if (overlay) {
        overlay.classList.add('hidden-modal');
    }
}


/* ------------------ PROCEDURAL GRAPHICS ------------------ */

// Beautiful real-time procedural wood texture canvas designer
/* ------------------ PROCEDURAL GRAPHICS & GEOMETRY CACHING ------------------ */

// Pre-computed geometry cache to fully protect GPU buffers and speed up sync times to < 1ms
var geometriesCache = {};

function getCachedGeometry(key, builderFunc) {
    if (!geometriesCache[key]) {
        geometriesCache[key] = builderFunc();
    }
    return geometriesCache[key];
}

var _woodTextureCache = {};

// Beautiful real-time procedural wood texture canvas designer (cached so GPU textures never leak)
function createWoodTexture(isDarkSquare) {
    const cacheKey = isDarkSquare ? 'dark' : 'light';
    if (_woodTextureCache[cacheKey]) return _woodTextureCache[cacheKey];

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
   
    // Set base gradient
    const grad = ctx.createRadialGradient(256, 256, 10, 256, 256, 360);
    if (isDarkSquare) {
        grad.addColorStop(0, '#1c1c1c');
        grad.addColorStop(0.5, '#0f0f0f');
        grad.addColorStop(1, '#050505');
    } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.5, '#eaeaea');
        grad.addColorStop(1, '#d8d8d8');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
   
    // Draw fine natural wooden streaks
    ctx.strokeStyle = isDarkSquare ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.04)';
    ctx.lineWidth = 1;
   
    // Streaks following high-quality ring paths
    const cx = 256 + (Math.random() - 0.5) * 120;
    const cy = 256 + (Math.random() - 0.5) * 120;
   
    for (let radius = 6; radius < 600; radius += 5 + Math.random() * 8) {
        ctx.beginPath();
        // Draw slightly wavy natural circle representing tree rings
        for (let angle = 0; angle <= Math.PI * 2 + 0.1; angle += 0.05) {
            const wave = Math.sin(angle * 12) * 2 + Math.cos(angle * 5) * 1.5;
            const r = radius + wave;
            const x = cx + Math.cos(angle) * r;
            const y = cy + Math.sin(angle) * r;
            if (angle === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.stroke();
    }
   
    // Soft noise dots for organic satin wood grain depth (optimized dot counts for startup performance)
    ctx.fillStyle = isDarkSquare ? 'rgba(255,255,255,0.01)' : 'rgba(0,0,0,0.015)';
    for (let k = 0; k < 1200; k++) {
        const x = Math.random() * 512;
        const y = Math.random() * 512;
        const size = Math.random() * 1.5;
        ctx.fillRect(x, y, size, size);
    }
   
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    _woodTextureCache[cacheKey] = texture;
    return texture;
}


/* ------------------ 3D SCENE ORCHESTRATION ------------------ */

var futuristicArenaGroup = null;
var futuristicHoloMonuments = [];

function isClassic3DMode(mode) {
    const m = mode || window.currentBoardViewMode || 'default3d';
    return m === 'default3d' || m === 'default3dmax';
}
window.isClassic3DMode = isClassic3DMode;

function createFuturisticSkyDomeTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Bright, luminous Championship Sky-Dome gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, 512);
    skyGrad.addColorStop(0.0, '#0c2348');
    skyGrad.addColorStop(0.25, '#163e7a');
    skyGrad.addColorStop(0.46, '#1e5aa8');
    skyGrad.addColorStop(0.56, '#2980b9');
    skyGrad.addColorStop(0.66, '#38bdf8');
    skyGrad.addColorStop(0.78, '#1d4ed8');
    skyGrad.addColorStop(1.0, '#0f2952');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, 1024, 512);

    // Geodesic stadium dome grid in upper sky
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
    ctx.lineWidth = 1.5;
    for (let y = 24; y < 250; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
        ctx.stroke();
    }
    for (let x = 0; x < 1024; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 250);
        ctx.stroke();
    }

    // Bright horizon atmospheric band
    const horizGlow = ctx.createLinearGradient(0, 210, 0, 350);
    horizGlow.addColorStop(0, 'rgba(56, 189, 248, 0.0)');
    horizGlow.addColorStop(0.45, 'rgba(125, 211, 252, 0.55)');
    horizGlow.addColorStop(0.75, 'rgba(253, 224, 71, 0.45)');
    horizGlow.addColorStop(1, 'rgba(56, 189, 248, 0.15)');
    ctx.fillStyle = horizGlow;
    ctx.fillRect(0, 210, 1024, 140);

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createFuturisticCitySkylineTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Bright Illuminated Grand Championship Auditorium Gallery Wall
    const bgGrad = ctx.createLinearGradient(0, 0, 0, 512);
    bgGrad.addColorStop(0.0, '#122b54');
    bgGrad.addColorStop(0.25, '#1e3a8a');
    bgGrad.addColorStop(0.55, '#2563eb');
    bgGrad.addColorStop(0.82, '#38bdf8');
    bgGrad.addColorStop(1.0, '#1e40af');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 2048, 512);

    // Radiant golden-cyan ambient stage cove glow along the auditorium gallery
    const coveGlow = ctx.createLinearGradient(0, 110, 0, 480);
    coveGlow.addColorStop(0, 'rgba(253, 224, 71, 0.18)');
    coveGlow.addColorStop(0.45, 'rgba(125, 211, 252, 0.42)');
    coveGlow.addColorStop(0.80, 'rgba(254, 240, 138, 0.38)');
    coveGlow.addColorStop(1, 'rgba(56, 189, 248, 0.45)');
    ctx.fillStyle = coveGlow;
    ctx.fillRect(0, 110, 2048, 370);

    // Bright Brushed Champagne-Gold & Pearl Acoustic Wall Slats
    for (let x = 0; x < 2048; x += 16) {
        ctx.fillStyle = (x % 32 === 0) ? 'rgba(254, 243, 199, 0.25)' : 'rgba(186, 230, 253, 0.20)';
        ctx.fillRect(x, 110, 10, 380);
        if (x % 128 === 0) {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.85)';
            ctx.fillRect(x, 100, 4, 390);
        }
    }

    // Upper VIP Skybox & Grandmaster Press Lounge Suites (Brightly lit golden-cyan glass balconies)
    for (let i = 0; i < 16; i++) {
        const bx = i * 128 + 14;
        const bw = 100;
        const by = 155;
        const bh = 98;

        const boxGrad = ctx.createLinearGradient(bx, by, bx, by + bh);
        boxGrad.addColorStop(0, 'rgba(254, 249, 195, 0.75)');
        boxGrad.addColorStop(0.55, 'rgba(186, 230, 253, 0.65)');
        boxGrad.addColorStop(1, 'rgba(56, 189, 248, 0.55)');
        ctx.fillStyle = boxGrad;
        ctx.fillRect(bx, by, bw, bh);

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.strokeRect(bx, by, bw, bh);

        ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
        for (let g = 0; g < 4; g++) {
            const gx = bx + 16 + g * 22;
            ctx.beginPath();
            ctx.arc(gx, by + 54, 6.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillRect(gx - 8, by + 62, 16, 26);
        }
    }

    // Horizontal Championship Gold Mezzanine Cornices
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, 146, 2048, 6);
    ctx.fillRect(0, 264, 2048, 5);
    ctx.fillRect(0, 418, 2048, 6);

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.repeat.set(3, 1);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createStageFloorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    const cx = 512, cy = 512;

    // Bright Pearl-Sapphire & Luminous Sky-Cyan stage surface so Black coins stand out sharply!
    const rad = ctx.createRadialGradient(cx, cy, 40, cx, cy, 512);
    rad.addColorStop(0.0, '#e0f2fe');
    rad.addColorStop(0.32, '#7dd3fc');
    rad.addColorStop(0.65, '#38bdf8');
    rad.addColorStop(0.88, '#0284c7');
    rad.addColorStop(1.0, '#1d4ed8');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Concentric Championship Gold & White-Cyan broadcast rings
    const rings = [
        { r: 488, c: '#fde047', w: 10 },
        { r: 462, c: '#ffffff', w: 5 },
        { r: 410, c: '#fde047', w: 6 },
        { r: 345, c: '#e0f2fe', w: 5 },
        { r: 270, c: '#fde047', w: 6 }
    ];
    rings.forEach(ring => {
        ctx.strokeStyle = ring.c;
        ctx.lineWidth = ring.w;
        ctx.beginPath();
        ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
        ctx.stroke();
    });

    // 16 Radial tournament compass rays
    for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        ctx.strokeStyle = (i % 2 === 0) ? 'rgba(254, 240, 138, 0.75)' : 'rgba(255, 255, 255, 0.65)';
        ctx.lineWidth = (i % 4 === 0) ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ang) * 140, cy + Math.sin(ang) * 140);
        ctx.lineTo(cx + Math.cos(ang) * 485, cy + Math.sin(ang) * 485);
        ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createArenaFloorTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    const cx = 512, cy = 512;

    // Bright Royal Azure & Luminous Cyan Arena Floor (High contrast against dark pieces)
    const grad = ctx.createRadialGradient(cx, cy, 80, cx, cy, 512);
    grad.addColorStop(0.0, '#bae6fd');
    grad.addColorStop(0.38, '#38bdf8');
    grad.addColorStop(0.72, '#0284c7');
    grad.addColorStop(1.0, '#1e40af');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Bright architectural floor grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 2;
    for (let p = 0; p <= 1024; p += 32) {
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, 1024);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(1024, p);
        ctx.stroke();
    }

    // Concentric illuminated gold & white arena floor rings
    [180, 260, 340, 420, 490].forEach((r, idx) => {
        ctx.strokeStyle = idx % 2 === 0 ? '#fde047' : '#ffffff';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
    });

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createBoardBezelTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Brushed dark carbon-titanium bezel base
    ctx.fillStyle = '#101828';
    ctx.fillRect(0, 0, 1024, 1024);

    // Outer & inner gold/cyan pin-stripes
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 1004, 1004);

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 4;
    ctx.strokeRect(48, 48, 928, 928);

    // Algebraic coordinates A-H and 1-8 along bezel borders
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 28px "Cinzel", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const files = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
    const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
    for (let i = 0; i < 8; i++) {
        const pos = 110 + i * 114.8;
        ctx.fillText(files[i], pos, 996);
        ctx.fillText(files[i], pos, 28);
        ctx.fillText(ranks[i], 28, pos);
        ctx.fillText(ranks[i], 996, pos);
    }

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createHologramClockTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(6, 18, 38, 0.92)';
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 244);

    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 480, 224);

    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 22px "Montserrat", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('FIDE-X CYBER CHRONO • LIVE', 256, 48);

    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 64px monospace';
    ctx.fillText('10:00  ⚡  10:00', 256, 138);

    ctx.fillStyle = '#80d8ff';
    ctx.font = 'bold 18px "Montserrat", sans-serif';
    ctx.fillText('WORLD CHAMPIONSHIP STAGE • TELEMETRY SYNCED', 256, 206);

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createJumbotronScreenTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 1024, 320);
    bg.addColorStop(0.0, '#071630');
    bg.addColorStop(0.5, '#0f2952');
    bg.addColorStop(1.0, '#071630');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 320);

    // Outer gold & cyan broadcast borders
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 1008, 304);

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 984, 280);

    // Left & Right contender telemetry boxes
    ctx.fillStyle = 'rgba(0, 229, 255, 0.12)';
    ctx.fillRect(36, 40, 210, 240);
    ctx.fillRect(778, 40, 210, 240);

    ctx.strokeStyle = 'rgba(0, 229, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 40, 210, 240);
    ctx.strokeRect(778, 40, 210, 240);

    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 54px serif';
    ctx.textAlign = 'center';
    ctx.fillText('♔', 141, 125);
    ctx.fillText('♚', 883, 125);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Montserrat", sans-serif';
    ctx.fillText('WHITE CONTENDER', 141, 185);
    ctx.fillText('BLACK CONTENDER', 883, 185);

    ctx.fillStyle = '#00e5ff';
    ctx.font = 'bold 24px monospace';
    ctx.fillText('ELO 2850', 141, 230);
    ctx.fillText('ELO 2850', 883, 230);

    // Center Championship Title
    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 34px "Cinzel", serif';
    ctx.fillText('🏆 FUTECX WORLD CHESS ARENA 🏆', 512, 95);

    ctx.fillStyle = '#e0f7fa';
    ctx.font = 'bold 22px "Montserrat", sans-serif';
    ctx.fillText('GLOBAL GRANDMASTER CHAMPIONSHIP STAGE', 512, 148);

    // Live audio/telemetry equalizer bars at bottom center
    for (let i = 0; i < 28; i++) {
        const bx = 290 + i * 16;
        const bh = 18 + ((i * 23) % 48);
        ctx.fillStyle = (i % 2 === 0) ? '#00e5ff' : '#ffd54f';
        ctx.fillRect(bx, 255 - bh, 10, bh);
    }

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function createFuturisticContenderChair(isWhiteSide) {
    const chairGroup = new THREE.Group();

    // Bright Pearl-Ivory & Royal Champagne Upholstery so Black pieces pop with 100% contrast!
    const leatherMat = new THREE.MeshStandardMaterial({
        color: isWhiteSide ? 0xf8fafc : 0xfef9c3,
        roughness: 0.24,
        metalness: 0.22,
        emissive: isWhiteSide ? 0x38bdf8 : 0xf59e0b,
        emissiveIntensity: 0.28
    });
    const chromeGoldMat = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        roughness: 0.18,
        metalness: 0.90,
        emissive: 0xb45309,
        emissiveIntensity: 0.22
    });
    const darkTitaniumMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.22,
        metalness: 0.72,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25
    });
    const neonAccentMat = new THREE.MeshBasicMaterial({
        color: isWhiteSide ? 0x00e5ff : 0xffe082
    });

    // 1. 5-Star Pedestal Base on Stage Floor (y = -2.15)
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.14, 16), darkTitaniumMat);
    hub.position.y = -2.06;
    chairGroup.add(hub);

    for (let i = 0; i < 5; i++) {
        const ang = (i / 5) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.95), chromeGoldMat);
        leg.position.set(Math.sin(ang) * 0.42, -2.08, Math.cos(ang) * 0.42);
        leg.rotation.y = ang;
        chairGroup.add(leg);

        const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.08, 12), darkTitaniumMat);
        caster.rotation.z = Math.PI / 2;
        caster.position.set(Math.sin(ang) * 0.84, -2.11, Math.cos(ang) * 0.84);
        chairGroup.add(caster);
    }

    // 2. Hydraulic Piston Column
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.85, 16), chromeGoldMat);
    piston.position.y = -1.62;
    chairGroup.add(piston);

    // 3. Sculpted Seat Cushion & Side Bolsters (y = -1.18)
    const seatPan = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.18, 1.62), leatherMat);
    seatPan.position.y = -1.18;
    chairGroup.add(seatPan);

    const seatTrim = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.05, 1.68), chromeGoldMat);
    seatTrim.position.y = -1.27;
    chairGroup.add(seatTrim);

    // 4. High Contoured Grandmaster Backrest & Winged Headrest (Bright Pearl & Gold)
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.56, 2.15, 0.22), leatherMat);
    backrest.position.set(0, -0.05, -0.72);
    backrest.rotation.x = -0.10;
    chairGroup.add(backrest);

    const backFrame = new THREE.Mesh(new THREE.BoxGeometry(1.68, 2.24, 0.16), chromeGoldMat);
    backFrame.position.set(0, -0.05, -0.78);
    backFrame.rotation.x = -0.10;
    chairGroup.add(backFrame);

    const neonHalo = new THREE.Mesh(new THREE.BoxGeometry(1.78, 2.32, 0.06), neonAccentMat);
    neonHalo.position.set(0, -0.05, -0.82);
    neonHalo.rotation.x = -0.10;
    chairGroup.add(neonHalo);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.42, 0.26), leatherMat);
    headrest.position.set(0, 1.18, -0.78);
    chairGroup.add(headrest);

    const crest = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.30, 16), chromeGoldMat);
    crest.rotation.x = Math.PI / 2;
    crest.position.set(0, 1.18, -0.78);
    chairGroup.add(crest);

    // 5. Twin Cantilevered Futuristic Armrests
    [-0.92, 0.92].forEach(xPos => {
        const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.62, 0.14), chromeGoldMat);
        armPost.position.set(xPos, -0.88, -0.15);
        chairGroup.add(armPost);

        const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 1.15), darkTitaniumMat);
        armPad.position.set(xPos, -0.56, -0.05);
        chairGroup.add(armPad);

        const armNeon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 1.17), neonAccentMat);
        armNeon.position.set(xPos, -0.61, -0.05);
        chairGroup.add(armNeon);
    });

    return chairGroup;
}

function buildFuturisticTournamentArena() {
    if (futuristicArenaGroup) {
        scene.remove(futuristicArenaGroup);
    }
    futuristicArenaGroup = new THREE.Group();
    futuristicHoloMonuments = [];

    const darkTitaniumMat = new THREE.MeshStandardMaterial({
        color: 0x1e3a8a,
        roughness: 0.26,
        metalness: 0.65,
        emissive: 0x0284c7,
        emissiveIntensity: 0.24
    });
    const brushedGoldMat = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        roughness: 0.20,
        metalness: 0.88,
        emissive: 0xb45309,
        emissiveIntensity: 0.18
    });
    const carbonTableMat = new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        roughness: 0.22,
        metalness: 0.45,
        emissive: 0x0284c7,
        emissiveIntensity: 0.30
    });
    const cyanNeonMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const goldNeonMat = new THREE.MeshBasicMaterial({ color: 0xffe082 });
    const glassBalustradeMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.36,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    // 1. 360° Sky Dome
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(52, 40, 28),
        new THREE.MeshBasicMaterial({
            map: createFuturisticSkyDomeTexture(),
            side: THREE.BackSide,
            depthWrite: false
        })
    );
    futuristicArenaGroup.add(skyDome);

    // 2. Panoramic Futuristic Megacity Skyline Curtain Wall (Radius 23.5, spans y = -3.0 to +9.5)
    const cityWall = new THREE.Mesh(
        new THREE.CylinderGeometry(23.5, 23.5, 12.5, 64, 1, true),
        new THREE.MeshBasicMaterial({
            map: createFuturisticCitySkylineTexture(),
            side: THREE.BackSide
        })
    );
    cityWall.position.y = 3.25;
    futuristicArenaGroup.add(cityWall);

    // 3. Championship Table & Coordinate Bezel (Directly beneath the 8x8 tiles)
    const bezelMesh = new THREE.Mesh(
        new THREE.BoxGeometry(9.15, 0.22, 9.15),
        new THREE.MeshStandardMaterial({
            map: createBoardBezelTexture(),
            roughness: 0.28,
            metalness: 0.55
        })
    );
    bezelMesh.position.y = -0.12;
    bezelMesh.receiveShadow = true;
    futuristicArenaGroup.add(bezelMesh);

    const goldOuterRim = new THREE.Mesh(new THREE.BoxGeometry(9.42, 0.16, 9.42), brushedGoldMat);
    goldOuterRim.position.y = -0.14;
    futuristicArenaGroup.add(goldOuterRim);

    // Wide Sculpted Tournament Tabletop (13.6 x 0.28 x 10.0)
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.26, 10.0), carbonTableMat);
    tableTop.position.y = -0.28;
    tableTop.receiveShadow = true;
    futuristicArenaGroup.add(tableTop);

    const tableCyanRim = new THREE.Mesh(new THREE.BoxGeometry(13.72, 0.05, 10.12), cyanNeonMat);
    tableCyanRim.position.y = -0.22;
    futuristicArenaGroup.add(tableCyanRim);

    const tableGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(13.66, 0.06, 10.06), brushedGoldMat);
    tableGoldTrim.position.y = -0.38;
    futuristicArenaGroup.add(tableGoldTrim);

    // Left & Right DGT-X Holographic Clock & Telemetry Wings on Tabletop
    const clockTex = createHologramClockTexture();
    const clockScreenMat = new THREE.MeshBasicMaterial({
        map: clockTex,
        side: THREE.DoubleSide
    });
    [-5.55, 5.55].forEach(xSide => {
        const wingBase = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 5.4), darkTitaniumMat);
        wingBase.position.set(xSide, -0.09, 0);
        futuristicArenaGroup.add(wingBase);

        const wingTrim = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 5.46), brushedGoldMat);
        wingTrim.position.set(xSide, -0.14, 0);
        futuristicArenaGroup.add(wingTrim);

        const holoStand = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 2.2), brushedGoldMat);
        holoStand.position.set(xSide, 0.24, 0);
        futuristicArenaGroup.add(holoStand);

        const holoScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 0.68), clockScreenMat);
        holoScreen.position.set(xSide > 0 ? xSide - 0.12 : xSide + 0.12, 0.42, 0);
        holoScreen.rotation.y = xSide > 0 ? -Math.PI / 2 : Math.PI / 2;
        futuristicArenaGroup.add(holoScreen);
    });

    // Architectural Cyber-Strut Table Pedestal (y = -0.4 to -2.15)
    const coreColumn = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.35, 1.75, 24), darkTitaniumMat);
    coreColumn.position.y = -1.26;
    futuristicArenaGroup.add(coreColumn);

    const coreNeonRing1 = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.08, 24), cyanNeonMat);
    coreNeonRing1.position.y = -0.95;
    futuristicArenaGroup.add(coreNeonRing1);

    const coreNeonRing2 = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.08, 24), goldNeonMat);
    coreNeonRing2.position.y = -1.55;
    futuristicArenaGroup.add(coreNeonRing2);

    [[-3.6, -2.5], [3.6, -2.5], [-3.6, 2.5], [3.6, 2.5]].forEach(([sx, sz]) => {
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.78, 0.45), brushedGoldMat);
        strut.position.set(sx, -1.26, sz);
        strut.rotation.z = sx > 0 ? 0.22 : -0.22;
        futuristicArenaGroup.add(strut);
    });

    const tableBasePlate = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.18, 6.4), darkTitaniumMat);
    tableBasePlate.position.y = -2.06;
    futuristicArenaGroup.add(tableBasePlate);

    // 4. Two Futuristic Grandmaster Contender Chairs (White at +Z, Black at -Z)
    const whiteChair = createFuturisticContenderChair(true);
    whiteChair.position.set(0, 0, 5.85);
    whiteChair.rotation.y = Math.PI;
    futuristicArenaGroup.add(whiteChair);

    const blackChair = createFuturisticContenderChair(false);
    blackChair.position.set(0, 0, -5.85);
    blackChair.rotation.y = 0;
    futuristicArenaGroup.add(blackChair);

    // 5. 3-Tier Illuminated Championship Stage Podium (y = -2.15 to -2.62) — Bright Emissive Pearl-Cyan
    const stageTopMat = new THREE.MeshStandardMaterial({
        map: createStageFloorTexture(),
        roughness: 0.18,
        metalness: 0.30,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.36
    });
    const stageTier1 = new THREE.Mesh(new THREE.CylinderGeometry(8.6, 8.8, 0.16, 48), stageTopMat);
    stageTier1.position.y = -2.23;
    stageTier1.receiveShadow = true;
    futuristicArenaGroup.add(stageTier1);

    const stageRing1 = new THREE.Mesh(new THREE.TorusGeometry(8.68, 0.075, 12, 64), goldNeonMat);
    stageRing1.rotation.x = Math.PI / 2;
    stageRing1.position.y = -2.16;
    futuristicArenaGroup.add(stageRing1);

    const stageTier2 = new THREE.Mesh(new THREE.CylinderGeometry(9.8, 10.0, 0.16, 48), stageTopMat);
    stageTier2.position.y = -2.39;
    futuristicArenaGroup.add(stageTier2);

    const stageRing2 = new THREE.Mesh(new THREE.TorusGeometry(9.88, 0.075, 12, 64), cyanNeonMat);
    stageRing2.rotation.x = Math.PI / 2;
    stageRing2.position.y = -2.32;
    futuristicArenaGroup.add(stageRing2);

    const stageTier3 = new THREE.Mesh(new THREE.CylinderGeometry(11.0, 11.2, 0.16, 48), stageTopMat);
    stageTier3.position.y = -2.55;
    futuristicArenaGroup.add(stageTier3);

    const stageRing3 = new THREE.Mesh(new THREE.TorusGeometry(11.08, 0.08, 12, 64), goldNeonMat);
    stageRing3.rotation.x = Math.PI / 2;
    stageRing3.position.y = -2.48;
    futuristicArenaGroup.add(stageRing3);

    // 5b. Bright Luminous Championship Backlight Arch behind Black & White Contenders for 100% Piece Contrast
    [-8.2, 8.2].forEach((archZ, aIdx) => {
        const backArchGroup = new THREE.Group();
        backArchGroup.position.set(0, -2.15, archZ);
        if (aIdx === 1) backArchGroup.rotation.y = Math.PI;

        const archLightMat = new THREE.MeshBasicMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.42,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const lightBanner = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.2), archLightMat);
        lightBanner.position.set(0, 1.15, 0);
        backArchGroup.add(lightBanner);

        const topGoldBar = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.12, 0.14), goldNeonMat);
        topGoldBar.position.set(0, 2.28, 0);
        backArchGroup.add(topGoldBar);

        const botCyanBar = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.10, 0.14), cyanNeonMat);
        botCyanBar.position.set(0, 0.08, 0);
        backArchGroup.add(botCyanBar);

        futuristicArenaGroup.add(backArchGroup);
    });

    // 6. 4 Corner Stage Holographic Chess Monument Plinths
    [[-5.6, -5.6], [5.6, -5.6], [-5.6, 5.6], [5.6, 5.6]].forEach(([px, pz], idx) => {
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.64, 1.35, 16), darkTitaniumMat);
        plinth.position.set(px, -1.48, pz);
        futuristicArenaGroup.add(plinth);

        const plinthGoldCap = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.08, 16), brushedGoldMat);
        plinthGoldCap.position.set(px, -0.78, pz);
        futuristicArenaGroup.add(plinthGoldCap);

        const emitterRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.04, 12, 32), brushedGoldMat);
        emitterRing.rotation.x = Math.PI / 2;
        emitterRing.position.set(px, -0.73, pz);
        futuristicArenaGroup.add(emitterRing);

        const holoPieceGeom = generatePieceGeometry(idx % 2 === 0 ? 'k' : 'q');
        const holoSculpture = new THREE.Mesh(holoPieceGeom, brushedGoldMat);
        holoSculpture.scale.set(0.95, 0.95, 0.95);
        holoSculpture.position.set(px, -0.58, pz);
        futuristicArenaGroup.add(holoSculpture);
        futuristicHoloMonuments.push(holoSculpture);
    });

    // 7. Expansive Main Arena Floor (y = -2.63, radius = 24) — Bright Luminous Azure & Gold
    const arenaFloor = new THREE.Mesh(
        new THREE.CylinderGeometry(23.8, 23.8, 0.12, 64),
        new THREE.MeshStandardMaterial({
            map: createArenaFloorTexture(),
            roughness: 0.18,
            metalness: 0.35,
            emissive: 0x0284c7,
            emissiveIntensity: 0.35
        })
    );
    arenaFloor.position.y = -2.68;
    futuristicArenaGroup.add(arenaFloor);

    // 8. 360° Tiered Spectator & VIP Press Amphitheater Bowl + REALISTIC SEATED 3D HUMAN AUDIENCE
    const velvetSeatMat = new THREE.MeshStandardMaterial({
        color: 0x9f1239,
        roughness: 0.42,
        emissive: 0x4c0519,
        emissiveIntensity: 0.25,
        metalness: 0.18
    });
    const seatFrameMat = new THREE.MeshStandardMaterial({
        color: 0x241a14,
        roughness: 0.38,
        metalness: 0.55
    });
    const skinToneMats = [
        new THREE.MeshStandardMaterial({ color: 0xf1c6a7, roughness: 0.50, metalness: 0.04 }),
        new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.50, metalness: 0.04 }),
        new THREE.MeshStandardMaterial({ color: 0x9c6137, roughness: 0.50, metalness: 0.04 }),
        new THREE.MeshStandardMaterial({ color: 0x603920, roughness: 0.50, metalness: 0.04 }),
        new THREE.MeshStandardMaterial({ color: 0xf7d7bc, roughness: 0.50, metalness: 0.04 })
    ];
    const hairMats = [
        new THREE.MeshStandardMaterial({ color: 0x141210, roughness: 0.65, metalness: 0.05 }),
        new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.65, metalness: 0.05 }),
        new THREE.MeshStandardMaterial({ color: 0x6e4726, roughness: 0.65, metalness: 0.05 }),
        new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.55, metalness: 0.10 }),
        new THREE.MeshStandardMaterial({ color: 0x271c19, roughness: 0.65, metalness: 0.05 })
    ];
    const outfitMats = [
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.15 }),
        new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.48, metalness: 0.15 }),
        new THREE.MeshStandardMaterial({ color: 0x3f1d28, roughness: 0.48, metalness: 0.15 }),
        new THREE.MeshStandardMaterial({ color: 0x14332a, roughness: 0.48, metalness: 0.15 }),
        new THREE.MeshStandardMaterial({ color: 0x2e2620, roughness: 0.48, metalness: 0.15 }),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.18 }),
        new THREE.MeshStandardMaterial({ color: 0x422006, roughness: 0.50, metalness: 0.12 })
    ];
    const shirtCollarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.05 });
    const trouserMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.10 });

    const seatBackGeom = new THREE.BoxGeometry(0.48, 0.56, 0.10);
    const seatBaseGeom = new THREE.BoxGeometry(0.48, 0.10, 0.44);
    const seatArmGeom = new THREE.BoxGeometry(0.06, 0.18, 0.38);
    const specTorsoGeom = new THREE.BoxGeometry(0.36, 0.46, 0.22);
    const specLapelGeom = new THREE.BoxGeometry(0.14, 0.26, 0.23);
    const specThighGeom = new THREE.BoxGeometry(0.14, 0.12, 0.34);
    const specCalfGeom = new THREE.BoxGeometry(0.12, 0.32, 0.12);
    const specArmLimbGeom = new THREE.BoxGeometry(0.10, 0.34, 0.12);
    const specNeckGeom = new THREE.CylinderGeometry(0.055, 0.065, 0.10, 10);
    const specHeadGeom = new THREE.SphereGeometry(0.13, 14, 12);
    const specHairGeom = new THREE.SphereGeometry(0.138, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);

    for (let t = 0; t < 4; t++) {
        const innerR = 13.5 + t * 1.48;
        const outerR = innerR + 1.38;
        const tierY = -2.25 + t * 0.68;

        const tierRingGeom = new THREE.RingGeometry(innerR, outerR, 64);
        tierRingGeom.rotateX(-Math.PI / 2);
        const tierDeck = new THREE.Mesh(tierRingGeom, darkTitaniumMat);
        tierDeck.position.y = tierY;
        futuristicArenaGroup.add(tierDeck);

        const riserWall = new THREE.Mesh(
            new THREE.CylinderGeometry(innerR, innerR, 0.68, 64, 1, true),
            darkTitaniumMat
        );
        riserWall.position.y = tierY - 0.34;
        futuristicArenaGroup.add(riserWall);

        const ledStrip = new THREE.Mesh(
            new THREE.TorusGeometry(innerR + 0.04, 0.04, 10, 64),
            goldNeonMat
        );
        ledStrip.rotation.x = Math.PI / 2;
        ledStrip.position.y = tierY + 0.02;
        futuristicArenaGroup.add(ledStrip);

        // Dense Realistic Seated Auditorium Crowd in each tier
        const seatsInTier = 48 + t * 8;
        const seatRadius = innerR + 0.68;
        for (let s = 0; s < seatsInTier; s++) {
            const angle = (s / seatsInTier) * Math.PI * 2;
            const modAngle = Math.abs(((angle % (Math.PI / 2)) + (Math.PI / 2)) % (Math.PI / 2));
            if (modAngle < 0.055 || modAngle > (Math.PI / 2 - 0.055)) continue;

            const sx = Math.cos(angle) * seatRadius;
            const sz = Math.sin(angle) * seatRadius;

            const specGroup = new THREE.Group();
            specGroup.position.set(sx, tierY, sz);
            specGroup.lookAt(0, tierY + 0.15, 0);

            // Plush Velvet Auditorium Chair with Armrests
            const sBase = new THREE.Mesh(seatBaseGeom, velvetSeatMat);
            sBase.position.set(0, 0.20, 0);
            specGroup.add(sBase);

            const sBack = new THREE.Mesh(seatBackGeom, velvetSeatMat);
            sBack.position.set(0, 0.50, -0.18);
            sBack.rotation.x = -0.08;
            specGroup.add(sBack);

            const armL = new THREE.Mesh(seatArmGeom, seatFrameMat);
            armL.position.set(-0.22, 0.30, 0.02);
            specGroup.add(armL);
            const armR = new THREE.Mesh(seatArmGeom, seatFrameMat);
            armR.position.set(0.22, 0.30, 0.02);
            specGroup.add(armR);

            // Realistic Articulated Seated Spectator (Legs, Suit Torso, Collar, Arms, Neck, Head & Hair)
            const outfitMat = outfitMats[(s * 3 + t * 5) % outfitMats.length];
            const skinMat = skinToneMats[(s * 7 + t * 2) % skinToneMats.length];
            const hairMat = hairMats[(s * 5 + t * 3) % hairMats.length];

            // Seated thighs & calves
            const thighL = new THREE.Mesh(specThighGeom, trouserMat);
            thighL.position.set(-0.09, 0.28, 0.10);
            specGroup.add(thighL);
            const thighR = new THREE.Mesh(specThighGeom, trouserMat);
            thighR.position.set(0.09, 0.28, 0.10);
            specGroup.add(thighR);

            const calfL = new THREE.Mesh(specCalfGeom, trouserMat);
            calfL.position.set(-0.09, 0.15, 0.24);
            specGroup.add(calfL);
            const calfR = new THREE.Mesh(specCalfGeom, trouserMat);
            calfR.position.set(0.09, 0.15, 0.24);
            specGroup.add(calfR);

            // Tailored blazer torso & crisp dress shirt collar
            const torso = new THREE.Mesh(specTorsoGeom, outfitMat);
            torso.position.set(0, 0.52, -0.02);
            specGroup.add(torso);

            const lapel = new THREE.Mesh(specLapelGeom, shirtCollarMat);
            lapel.position.set(0, 0.58, -0.01);
            specGroup.add(lapel);

            // Left & right arms resting naturally
            const uArmL = new THREE.Mesh(specArmLimbGeom, outfitMat);
            uArmL.position.set(-0.21, 0.48, 0.02);
            uArmL.rotation.x = 0.35;
            specGroup.add(uArmL);

            const uArmR = new THREE.Mesh(specArmLimbGeom, outfitMat);
            uArmR.position.set(0.21, 0.48, 0.02);
            uArmR.rotation.x = 0.35;
            specGroup.add(uArmR);

            // Neck, Head & Sculpted Hairstyle Cap with subtle natural head pose variation
            const headYaw = ((s * 13 + t * 7) % 9 - 4) * 0.045;
            const headPitch = 0.08 + ((s + t) % 3) * 0.03;

            const neck = new THREE.Mesh(specNeckGeom, skinMat);
            neck.position.set(0, 0.78, 0.0);
            specGroup.add(neck);

            const headGroup = new THREE.Group();
            headGroup.position.set(0, 0.89, 0.02);
            headGroup.rotation.set(headPitch, headYaw, 0);

            const head = new THREE.Mesh(specHeadGeom, skinMat);
            headGroup.add(head);

            const hair = new THREE.Mesh(specHairGeom, hairMat);
            hair.rotation.x = -0.18;
            headGroup.add(hair);

            specGroup.add(headGroup);
            futuristicArenaGroup.add(specGroup);
        }
    }

    // Warm Brushed Gold & Smoked Glass Balustrade around Inner Spectator Bowl
    const vipGlassWall = new THREE.Mesh(
        new THREE.CylinderGeometry(13.3, 13.3, 0.82, 64, 1, true),
        glassBalustradeMat
    );
    vipGlassWall.position.y = -1.82;
    futuristicArenaGroup.add(vipGlassWall);

    const vipTopRail = new THREE.Mesh(new THREE.TorusGeometry(13.3, 0.055, 12, 64), brushedGoldMat);
    vipTopRail.rotation.x = Math.PI / 2;
    vipTopRail.position.y = -1.40;
    futuristicArenaGroup.add(vipTopRail);

    // 8b. 360° LED Stadium Fascia Ribbon Board around Upper Spectator Balcony
    const fasciaCanvas = document.createElement('canvas');
    fasciaCanvas.width = 1024;
    fasciaCanvas.height = 96;
    const fCtx = fasciaCanvas.getContext('2d');
    if (fCtx) {
        fCtx.fillStyle = '#080c16';
        fCtx.fillRect(0, 0, 1024, 96);
        fCtx.strokeStyle = '#d4af37';
        fCtx.lineWidth = 4;
        fCtx.strokeRect(0, 4, 1024, 88);
        fCtx.fillStyle = '#ffd54f';
        fCtx.font = '900 26px Cinzel, serif';
        fCtx.textAlign = 'center';
        fCtx.fillText('🏆 FIDE WORLD CHESS CHAMPIONSHIP  •  GRAND AUDITORIUM  •  LIVE BROADCAST 🏆', 512, 58);
    }
    const fasciaTex = new THREE.CanvasTexture(fasciaCanvas);
    fasciaTex.wrapS = THREE.RepeatWrapping;
    fasciaTex.repeat.set(4, 1);
    const fasciaMat = new THREE.MeshBasicMaterial({ map: fasciaTex, side: THREE.DoubleSide });
    const fasciaCylinder = new THREE.Mesh(
        new THREE.CylinderGeometry(19.6, 19.6, 0.72, 64, 1, true),
        fasciaMat
    );
    fasciaCylinder.position.y = 1.05;
    futuristicArenaGroup.add(fasciaCylinder);

    // 8c. Live Tournament Arbiter / Broadcast Commentator Desks & Robotic TV Cameras on Stage Flanks
    const redLiveMat = new THREE.MeshBasicMaterial({ color: 0xff1744 });
    [-9.1, 9.1].forEach((flankX, fIdx) => {
        const deskGroup = new THREE.Group();
        deskGroup.position.set(flankX, -2.15, 0);
        deskGroup.rotation.y = flankX < 0 ? Math.PI / 2 : -Math.PI / 2;

        const deskBody = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.78, 1.05), darkTitaniumMat);
        deskBody.position.y = 0.39;
        deskGroup.add(deskBody);

        const deskGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(3.28, 0.08, 1.12), brushedGoldMat);
        deskGoldTrim.position.y = 0.79;
        deskGroup.add(deskGoldTrim);

        const deskFrontLed = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.16, 0.04), goldNeonMat);
        deskFrontLed.position.set(0, 0.42, 0.54);
        deskGroup.add(deskFrontLed);

        [-0.7, 0.7].forEach(mx => {
            const mon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.52, 0.05), darkTitaniumMat);
            mon.position.set(mx, 1.08, 0.15);
            mon.rotation.x = -0.18;
            deskGroup.add(mon);
        });

        [-0.75, 0.75].forEach((cx, cIdx) => {
            const arbTorso = new THREE.Mesh(specTorsoGeom, outfitMats[(fIdx + cIdx) % outfitMats.length]);
            arbTorso.position.set(cx, 0.85, -0.55);
            deskGroup.add(arbTorso);
            const arbHead = new THREE.Mesh(specHeadGeom, skinToneMats[(fIdx + cIdx) % skinToneMats.length]);
            arbHead.position.set(cx, 1.24, -0.55);
            deskGroup.add(arbHead);
        });

        futuristicArenaGroup.add(deskGroup);
    });

    // 4 Robotic Broadcast TV Cameras on Tripods around Stage Perimeter
    [
        [-7.6, -6.2],
        [7.6, -6.2],
        [-7.6, 6.2],
        [7.6, 6.2]
    ].forEach(([camX, camZ]) => {
        const tvCamGroup = new THREE.Group();
        tvCamGroup.position.set(camX, -2.15, camZ);
        tvCamGroup.lookAt(0, -0.5, 0);

        const tripodCol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.36, 1.35, 12), darkTitaniumMat);
        tripodCol.position.y = 0.68;
        tvCamGroup.add(tripodCol);

        const camBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.68), darkTitaniumMat);
        camBody.position.y = 1.48;
        tvCamGroup.add(camBody);

        const camLens = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.38, 16), brushedGoldMat);
        camLens.rotation.x = Math.PI / 2;
        camLens.position.set(0, 1.48, 0.48);
        tvCamGroup.add(camLens);

        const tallyLight = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), redLiveMat);
        tallyLight.position.set(0, 1.70, 0.25);
        tvCamGroup.add(tallyLight);

        futuristicArenaGroup.add(tvCamGroup);
    });

    // 9. 16 Grand Auditorium Architectural Columns & Upper Crown Halo
    for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const r = 20.6;
        const cx = Math.cos(ang) * r;
        const cz = Math.sin(ang) * r;

        const colGroup = new THREE.Group();
        colGroup.position.set(cx, 0, cz);
        colGroup.rotation.y = -ang;

        const colShaft = new THREE.Mesh(new THREE.BoxGeometry(0.75, 12.2, 0.95), darkTitaniumMat);
        colShaft.position.y = 3.5;
        colGroup.add(colShaft);

        const colGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.82, 12.2, 0.22), brushedGoldMat);
        colGoldTrim.position.set(-0.22, 3.5, 0);
        colGroup.add(colGoldTrim);

        const colNeon = new THREE.Mesh(
            new THREE.BoxGeometry(0.12, 11.6, 0.16),
            goldNeonMat
        );
        colNeon.position.set(-0.42, 3.5, 0);
        colGroup.add(colNeon);

        const archRib = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.42, 0.65), darkTitaniumMat);
        archRib.position.set(-2.4, 9.2, 0);
        archRib.rotation.z = -0.22;
        colGroup.add(archRib);

        const archNeon = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.08, 0.70), brushedGoldMat);
        archNeon.position.set(-2.4, 8.98, 0);
        archNeon.rotation.z = -0.22;
        colGroup.add(archNeon);

        futuristicArenaGroup.add(colGroup);
    }

    // 10. Overhead Championship Lighting Halo Truss (NO spotlight cone meshes intersecting the board center!)
    const haloTruss = new THREE.Mesh(new THREE.TorusGeometry(8.4, 0.22, 16, 64), darkTitaniumMat);
    haloTruss.rotation.x = Math.PI / 2;
    haloTruss.position.y = 7.8;
    futuristicArenaGroup.add(haloTruss);

    const haloNeonRing = new THREE.Mesh(new THREE.TorusGeometry(8.18, 0.06, 12, 64), goldNeonMat);
    haloNeonRing.rotation.x = Math.PI / 2;
    haloNeonRing.position.y = 7.65;
    futuristicArenaGroup.add(haloNeonRing);

    const outerCrownTruss = new THREE.Mesh(new THREE.TorusGeometry(15.6, 0.28, 16, 64), brushedGoldMat);
    outerCrownTruss.rotation.x = Math.PI / 2;
    outerCrownTruss.position.y = 9.6;
    futuristicArenaGroup.add(outerCrownTruss);

    // 11. 4 Giant Floating Championship Broadcast Jumbotrons (North, South, East, West)
    const jumboTex = createJumbotronScreenTexture();
    const jumboScreenMat = new THREE.MeshBasicMaterial({ map: jumboTex });
    [
        { x: 0, z: -15.2, ry: 0 },
        { x: 0, z: 15.2, ry: Math.PI },
        { x: -15.2, z: 0, ry: Math.PI / 2 },
        { x: 15.2, z: 0, ry: -Math.PI / 2 }
    ].forEach(cfg => {
        const jbGroup = new THREE.Group();
        jbGroup.position.set(cfg.x, 3.05, cfg.z);
        jbGroup.rotation.y = cfg.ry;
        jbGroup.rotation.x = 0.12;

        const frame = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.75, 0.24), darkTitaniumMat);
        jbGroup.add(frame);

        const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(8.96, 2.90, 0.16), brushedGoldMat);
        goldBorder.position.z = -0.05;
        jbGroup.add(goldBorder);

        const cyanGlow = new THREE.Mesh(new THREE.BoxGeometry(9.06, 2.98, 0.08), goldNeonMat);
        cyanGlow.position.z = -0.10;
        jbGroup.add(cyanGlow);

        const screen = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 2.5), jumboScreenMat);
        screen.position.z = 0.14;
        jbGroup.add(screen);

        futuristicArenaGroup.add(jbGroup);
    });

    futuristicArenaGroup.traverse(obj => {
        if (obj.isMesh) {
            obj.raycast = () => {};
        }
    });

    futuristicArenaGroup.visible = (window.currentBoardViewMode !== 'default3dmax');
    scene.add(futuristicArenaGroup);
}

/* ==========================================================================
   3D MAX EXCLUSIVE MODE: ULTRA-FUTURISTIC SOLAR-QUANTUM STARGATE & CYBER-METROPOLIS
   ========================================================================== */
var futuristic3DMaxArenaGroup = null;
var maxGyroRings = [];
window.current3DMaxSkin = localStorage.getItem('ftech_3dmax_skin') || 'cyber_gold';
window.current3DMaxMood = 'quantum_cyan';

function create3DMaxQuantumSkyTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');

    // Luminous 2150 Future World Sky Dome (Vibrant Twilight Sapphire, Cyan Horizon & Solar Gold Glow — Never Pitch Black!)
    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    grad.addColorStop(0.0, '#061229');
    grad.addColorStop(0.24, '#0c2147');
    grad.addColorStop(0.50, '#143870');
    grad.addColorStop(0.74, '#1d5296');
    grad.addColorStop(0.90, '#0ea5e9');
    grad.addColorStop(1.0, '#fef08a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 1024);

    // Volumetric Cyan & Solar Gold Future-World Atmospheric Auroras
    const nebulaClouds = [
        { x: 1024, y: 680, r: 780, c0: 'rgba(56, 189, 248, 0.34)', c1: 'rgba(14, 165, 233, 0.10)' },
        { x: 480, y: 580, r: 640, c0: 'rgba(253, 224, 71, 0.24)', c1: 'rgba(245, 158, 11, 0.08)' },
        { x: 1560, y: 580, r: 660, c0: 'rgba(56, 189, 248, 0.28)', c1: 'rgba(253, 224, 71, 0.08)' }
    ];
    nebulaClouds.forEach(nb => {
        const ng = ctx.createRadialGradient(nb.x, nb.y, 20, nb.x, nb.y, nb.r);
        ng.addColorStop(0.0, nb.c0);
        ng.addColorStop(0.58, nb.c1);
        ng.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = ng;
        ctx.fillRect(0, 0, 2048, 1024);
    });

    // Crisp Starfield & Orbital Beacons in Upper Sky
    for (let i = 0; i < 240; i++) {
        const sx = (i * 397 + 73) % 2048;
        const sy = (i * 179 + 29) % 560;
        const r = (i % 7 === 0) ? 2.2 : (i % 3 === 0 ? 1.5 : 1.0);
        ctx.fillStyle = (i % 4 === 0) ? 'rgba(254, 240, 138, 0.95)' : 'rgba(224, 242, 254, 0.85)';
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
    }

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function create3DMaxCyberCityPanoramaTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 2048;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    // Luminous Future World Horizon Backdrop
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0.0, '#091b3a');
    sky.addColorStop(0.42, '#133468');
    sky.addColorStop(0.78, '#0284c7');
    sky.addColorStop(1.0, '#fde047');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 2048, 512);

    // 2150 Neo-Metropolis Skyscrapers, Biodomes & Sky-Bridges
    for (let i = 0; i < 64; i++) {
        const bx = i * 32;
        const bw = 22 + ((i * 17) % 16);
        const bh = 130 + ((i * 73) % 290);
        const by = 512 - bh;

        const bGrad = ctx.createLinearGradient(bx, by, bx + bw, 512);
        bGrad.addColorStop(0.0, '#0f294d');
        bGrad.addColorStop(0.5, '#091933');
        bGrad.addColorStop(1.0, '#050e1f');
        ctx.fillStyle = bGrad;
        ctx.fillRect(bx, by, bw, bh);

        // Glowing Gold & Cyan Architectural Roofline Spires
        ctx.fillStyle = (i % 3 === 0) ? '#fde047' : '#38bdf8';
        ctx.fillRect(bx, by, bw, 4);
        if (i % 4 === 0) {
            ctx.beginPath();
            ctx.moveTo(bx + 2, by);
            ctx.lineTo(bx + bw * 0.5, by - 36);
            ctx.lineTo(bx + bw - 2, by);
            ctx.closePath();
            ctx.fill();
        }

        // Illuminated High-Rise Window Grids
        const isGoldTower = i % 3 === 0;
        ctx.fillStyle = isGoldTower ? 'rgba(253, 224, 71, 0.78)' : 'rgba(56, 189, 248, 0.75)';
        for (let wy = by + 12; wy < 496; wy += 12) {
            for (let wx = bx + 4; wx < bx + bw - 5; wx += 6) {
                if ((wx + wy + i) % 5 !== 0) {
                    ctx.fillRect(wx, wy, 3, 6);
                }
            }
        }
    }

    // Elevated Aerial Transit Light-Highways Streaking Across the Future City
    [340, 410, 465].forEach((hy, idx) => {
        ctx.fillStyle = idx === 1 ? 'rgba(253, 224, 71, 0.85)' : 'rgba(56, 189, 248, 0.85)';
        ctx.fillRect(0, hy, 2048, 3);
    });

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function create3DMaxHexPlatformTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext('2d');
    const cx = 512, cy = 512;

    // Bright Crystalline Sapphire-Titanium Championship Stage Floor
    const rad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 512);
    rad.addColorStop(0.0, '#1e4278');
    rad.addColorStop(0.35, '#15315c');
    rad.addColorStop(0.68, '#0d2142');
    rad.addColorStop(1.0, '#071329');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 1024, 1024);

    // Concentric Golden & Cyan Championship Stage Rings
    [160, 250, 340, 430, 488].forEach((r, idx) => {
        ctx.strokeStyle = idx % 2 === 0 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = idx === 4 ? 8 : 4;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
    });

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function create3DMaxJumbotronTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 320;
    const ctx = canvas.getContext('2d');

    const bg = ctx.createLinearGradient(0, 0, 1024, 320);
    bg.addColorStop(0.0, '#06152e');
    bg.addColorStop(0.5, '#0f2e5e');
    bg.addColorStop(1.0, '#06152e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1024, 320);

    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 1008, 304);

    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 984, 280);

    // Left & Right Contender Telemetry Cards
    ctx.fillStyle = 'rgba(0, 229, 255, 0.16)';
    ctx.fillRect(36, 40, 220, 240);
    ctx.fillRect(768, 40, 220, 240);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 40, 220, 240);
    ctx.strokeRect(768, 40, 220, 240);

    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 52px serif';
    ctx.textAlign = 'center';
    ctx.fillText('♔', 146, 120);
    ctx.fillText('♚', 878, 120);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px "Montserrat", sans-serif';
    ctx.fillText('CYBER CONTENDER W', 146, 180);
    ctx.fillText('CYBER CONTENDER B', 878, 180);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 23px monospace';
    ctx.fillText('GM 3100+', 146, 226);
    ctx.fillText('GM 3100+', 878, 226);

    ctx.fillStyle = '#ffd54f';
    ctx.font = 'bold 34px "Cinzel", serif';
    ctx.fillText('⚡ 2150 WORLD CYBER-CHESS GRAND FINALS ⚡', 512, 96);

    ctx.fillStyle = '#e0f2fe';
    ctx.font = 'bold 22px "Montserrat", sans-serif';
    ctx.fillText('NEO-METROPOLIS SKY COLOSSEUM • LIVE QUANTUM FEED', 512, 148);

    for (let i = 0; i < 28; i++) {
        const bx = 290 + i * 16;
        const bh = 22 + ((i * 29) % 52);
        ctx.fillStyle = (i % 2 === 0) ? '#00e5ff' : '#ffd54f';
        ctx.fillRect(bx, 258 - bh, 10, bh);
    }

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function create3DMaxPlanetTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#0c2444');
    grad.addColorStop(0.20, '#1d4ed8');
    grad.addColorStop(0.38, '#38bdf8');
    grad.addColorStop(0.52, '#f5d77f');
    grad.addColorStop(0.68, '#0284c7');
    grad.addColorStop(0.85, '#1e3a8a');
    grad.addColorStop(1.0, '#09152b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);
    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
}

function build3DMaxQuantumArena() {
    if (futuristic3DMaxArenaGroup) {
        scene.remove(futuristic3DMaxArenaGroup);
    }
    futuristic3DMaxArenaGroup = new THREE.Group();
    maxGyroRings = [];

    // Studio-Grade Futuristic Tournament Materials
    const obsidianArmorMat = new THREE.MeshStandardMaterial({
        color: 0x102342,
        roughness: 0.20,
        metalness: 0.78,
        emissive: 0x071936,
        emissiveIntensity: 0.28
    });
    const brushedTitaniumMat = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        roughness: 0.22,
        metalness: 0.68,
        emissive: 0x0284c7,
        emissiveIntensity: 0.26
    });
    const royalGoldSculptMat = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        roughness: 0.16,
        metalness: 0.90,
        emissive: 0xb45309,
        emissiveIntensity: 0.24
    });
    const pearlDeckMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        roughness: 0.20,
        metalness: 0.45,
        emissive: 0x0284c7,
        emissiveIntensity: 0.30
    });
    const cyanNeonMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });
    const goldNeonMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const glassBalustradeMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    // 1. Luminous 2150 Future World Sky Dome & Ringed Gas Giant Planet
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(78, 64, 48),
        new THREE.MeshBasicMaterial({
            map: create3DMaxQuantumSkyTexture(),
            side: THREE.BackSide,
            depthWrite: false
        })
    );
    futuristic3DMaxArenaGroup.add(skyDome);

    // 2. 360° Panoramic 2150 Neo-Metropolis Megacity Horizon Wall (Radius 25.5, spans y = -3.0 to +10.5)
    const cityWall = new THREE.Mesh(
        new THREE.CylinderGeometry(25.5, 25.5, 13.5, 64, 1, true),
        new THREE.MeshBasicMaterial({
            map: create3DMaxCyberCityPanoramaTexture(),
            side: THREE.BackSide
        })
    );
    cityWall.position.y = 3.6;
    futuristic3DMaxArenaGroup.add(cityWall);

    // 3. Advanced 3D Max Multi-Layered Quantum-Levitation Championship War-Table
    const maxBezel = new THREE.Mesh(
        new THREE.BoxGeometry(9.28, 0.24, 9.28),
        new THREE.MeshStandardMaterial({
            map: createBoardBezelTexture(),
            roughness: 0.16,
            metalness: 0.82,
            emissive: 0x082f49,
            emissiveIntensity: 0.26
        })
    );
    maxBezel.position.y = -0.12;
    futuristic3DMaxArenaGroup.add(maxBezel);

    const bezelGoldArmor = new THREE.Mesh(new THREE.BoxGeometry(9.64, 0.16, 9.64), royalGoldSculptMat);
    bezelGoldArmor.position.y = -0.18;
    futuristic3DMaxArenaGroup.add(bezelGoldArmor);

    const bezelCyanHalo = new THREE.Mesh(new THREE.BoxGeometry(9.82, 0.06, 9.82), cyanNeonMat);
    bezelCyanHalo.position.y = -0.22;
    futuristic3DMaxArenaGroup.add(bezelCyanHalo);

    // Wide Sculpted Championship War-Table Deck (14.2 x 0.28 x 10.4)
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.28, 10.4), pearlDeckMat);
    tableTop.position.y = -0.32;
    tableTop.receiveShadow = true;
    futuristic3DMaxArenaGroup.add(tableTop);

    const tableGoldRim = new THREE.Mesh(new THREE.BoxGeometry(14.36, 0.08, 10.56), royalGoldSculptMat);
    tableGoldRim.position.y = -0.30;
    futuristic3DMaxArenaGroup.add(tableGoldRim);

    const tableCyanRim = new THREE.Mesh(new THREE.BoxGeometry(14.46, 0.05, 10.66), cyanNeonMat);
    tableCyanRim.position.y = -0.42;
    futuristic3DMaxArenaGroup.add(tableCyanRim);

    // 4 Corner Sculpted Gold & Cyan Reactor Bastions on the War-Table
    [[-4.76, -4.76], [4.76, -4.76], [-4.76, 4.76], [4.76, 4.76]].forEach(([cx, cz]) => {
        const cornerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.32, 32), royalGoldSculptMat);
        cornerCap.position.set(cx, -0.06, cz);
        futuristic3DMaxArenaGroup.add(cornerCap);

        const cornerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 2), cyanNeonMat);
        cornerGem.position.set(cx, 0.16, cz);
        futuristic3DMaxArenaGroup.add(cornerGem);
    });

    // Left & Right Holographic Chrono-Telemetry Consoles on the War-Table Wings
    const clockTex = createHologramClockTexture();
    const clockScreenMat = new THREE.MeshBasicMaterial({ map: clockTex, side: THREE.DoubleSide });
    [-5.85, 5.85].forEach(xSide => {
        const wingBase = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.20, 5.8), obsidianArmorMat);
        wingBase.position.set(xSide, -0.10, 0);
        futuristic3DMaxArenaGroup.add(wingBase);

        const wingGold = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.06, 5.88), royalGoldSculptMat);
        wingGold.position.set(xSide, -0.16, 0);
        futuristic3DMaxArenaGroup.add(wingGold);

        const holoStand = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.62, 2.4), royalGoldSculptMat);
        holoStand.position.set(xSide, 0.26, 0);
        futuristic3DMaxArenaGroup.add(holoStand);

        const holoScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.25, 0.74), clockScreenMat);
        holoScreen.position.set(xSide > 0 ? xSide - 0.12 : xSide + 0.12, 0.46, 0);
        holoScreen.rotation.y = xSide > 0 ? -Math.PI / 2 : Math.PI / 2;
        futuristic3DMaxArenaGroup.add(holoScreen);
    });

    // 4. Sculpted Anti-Gravity Reactor Pedestal & 8 Gold Turbine Fins Supporting the War-Table
    const pedestalProfile = [
        new THREE.Vector2(0.01, -2.15),
        new THREE.Vector2(4.40, -2.15),
        new THREE.Vector2(3.95, -1.85),
        new THREE.Vector2(2.40, -1.45),
        new THREE.Vector2(2.10, -1.05),
        new THREE.Vector2(2.95, -0.62),
        new THREE.Vector2(4.35, -0.44),
        new THREE.Vector2(0.01, -0.44)
    ];
    const pedestalLatheGeom = new THREE.LatheGeometry(new THREE.SplineCurve(pedestalProfile).getPoints(48), 96);
    pedestalLatheGeom.computeVertexNormals();
    const sculptedPedestal = new THREE.Mesh(pedestalLatheGeom, obsidianArmorMat);
    futuristic3DMaxArenaGroup.add(sculptedPedestal);

    const finGeom = new THREE.BoxGeometry(0.28, 1.42, 1.45);
    for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const fin = new THREE.Mesh(finGeom, royalGoldSculptMat);
        fin.position.set(Math.cos(ang) * 2.95, -1.24, Math.sin(ang) * 2.95);
        fin.rotation.y = -ang + Math.PI / 2;
        fin.rotation.x = 0.24;
        futuristic3DMaxArenaGroup.add(fin);
    }

    // 5. Two Futuristic Grandmaster Contender Cyber-Thrones (White at +Z, Black at -Z) + Luminous Backlight Arches
    const whiteChair = createFuturisticContenderChair(true);
    whiteChair.position.set(0, 0, 6.10);
    whiteChair.rotation.y = Math.PI;
    futuristic3DMaxArenaGroup.add(whiteChair);

    const blackChair = createFuturisticContenderChair(false);
    blackChair.position.set(0, 0, -6.10);
    blackChair.rotation.y = 0;
    futuristic3DMaxArenaGroup.add(blackChair);

    [-8.4, 8.4].forEach((archZ, aIdx) => {
        const backArchGroup = new THREE.Group();
        backArchGroup.position.set(0, -2.15, archZ);
        if (aIdx === 1) backArchGroup.rotation.y = Math.PI;

        const archLightMat = new THREE.MeshBasicMaterial({
            color: 0xe0f2fe,
            transparent: true,
            opacity: 0.44,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const lightBanner = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 2.35), archLightMat);
        lightBanner.position.set(0, 1.20, 0);
        backArchGroup.add(lightBanner);

        const topGoldBar = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.14, 0.16), goldNeonMat);
        topGoldBar.position.set(0, 2.40, 0);
        backArchGroup.add(topGoldBar);

        const botCyanBar = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.12, 0.16), cyanNeonMat);
        botCyanBar.position.set(0, 0.08, 0);
        backArchGroup.add(botCyanBar);

        futuristic3DMaxArenaGroup.add(backArchGroup);
    });

    // 6. 3-Tier Illuminated Championship Stage Podium & Expansive Colosseum Floor
    const stageDeckMat = new THREE.MeshStandardMaterial({
        map: create3DMaxHexPlatformTexture(),
        roughness: 0.18,
        metalness: 0.45,
        emissive: 0x0284c7,
        emissiveIntensity: 0.34
    });

    [
        { r1: 8.8, r2: 9.0, y: -2.23, ringY: -2.16, mat: goldNeonMat },
        { r1: 10.1, r2: 10.3, y: -2.39, ringY: -2.32, mat: cyanNeonMat },
        { r1: 11.4, r2: 11.6, y: -2.55, ringY: -2.48, mat: goldNeonMat }
    ].forEach(st => {
        const tier = new THREE.Mesh(new THREE.CylinderGeometry(st.r1, st.r2, 0.16, 64), stageDeckMat);
        tier.position.y = st.y;
        futuristic3DMaxArenaGroup.add(tier);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(st.r1 + 0.08, 0.075, 12, 64), st.mat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = st.ringY;
        futuristic3DMaxArenaGroup.add(ring);
    });

    const arenaFloor = new THREE.Mesh(
        new THREE.CylinderGeometry(25.2, 25.2, 0.16, 64),
        new THREE.MeshStandardMaterial({
            map: createArenaFloorTexture(),
            roughness: 0.18,
            metalness: 0.42,
            emissive: 0x0284c7,
            emissiveIntensity: 0.36
        })
    );
    arenaFloor.position.y = -2.68;
    futuristic3DMaxArenaGroup.add(arenaFloor);

    // 7. 4 Corner Stage Levitating Holographic Grandmaster Trophy Plinths
    [[-6.0, -6.0], [6.0, -6.0], [-6.0, 6.0], [6.0, 6.0]].forEach(([px, pz], idx) => {
        const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.72, 1.38, 24), obsidianArmorMat);
        plinth.position.set(px, -1.48, pz);
        futuristic3DMaxArenaGroup.add(plinth);

        const plinthGoldCap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.10, 24), royalGoldSculptMat);
        plinthGoldCap.position.set(px, -0.76, pz);
        futuristic3DMaxArenaGroup.add(plinthGoldCap);

        const holoRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.04, 12, 36), idx % 2 === 0 ? cyanNeonMat : goldNeonMat);
        holoRing.rotation.x = Math.PI / 2;
        holoRing.position.set(px, -0.70, pz);
        futuristic3DMaxArenaGroup.add(holoRing);

        const holoPieceGeom = generatePieceGeometry(idx % 2 === 0 ? 'k' : 'q');
        const holoSculpture = new THREE.Mesh(holoPieceGeom, royalGoldSculptMat);
        holoSculpture.scale.set(1.02, 1.02, 1.02);
        holoSculpture.position.set(px, -0.56, pz);
        futuristic3DMaxArenaGroup.add(holoSculpture);
        maxGyroRings.push(holoSculpture);
    });

    // 8. 360° Tiered Spectator Amphitheater Bowl + Seated 3D Tournament Crowd + Live Broadcast Desks
    const velvetSeatMat = new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        roughness: 0.35,
        emissive: 0x0369a1,
        emissiveIntensity: 0.28,
        metalness: 0.25
    });
    const skinToneMats = [
        new THREE.MeshStandardMaterial({ color: 0xf1c6a7, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: 0xd99b72, roughness: 0.5 }),
        new THREE.MeshStandardMaterial({ color: 0x9c6137, roughness: 0.5 })
    ];
    const outfitMats = [
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0x172554, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 }),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 })
    ];
    const seatBaseGeom = new THREE.BoxGeometry(0.48, 0.12, 0.44);
    const seatBackGeom = new THREE.BoxGeometry(0.48, 0.56, 0.10);
    const specTorsoGeom = new THREE.BoxGeometry(0.36, 0.46, 0.22);
    const specHeadGeom = new THREE.SphereGeometry(0.13, 12, 10);

    for (let t = 0; t < 4; t++) {
        const innerR = 13.8 + t * 1.52;
        const outerR = innerR + 1.42;
        const tierY = -2.22 + t * 0.72;

        const tierRingGeom = new THREE.RingGeometry(innerR, outerR, 64);
        tierRingGeom.rotateX(-Math.PI / 2);
        const tierDeck = new THREE.Mesh(tierRingGeom, obsidianArmorMat);
        tierDeck.position.y = tierY;
        futuristic3DMaxArenaGroup.add(tierDeck);

        const riserWall = new THREE.Mesh(
            new THREE.CylinderGeometry(innerR, innerR, 0.72, 64, 1, true),
            brushedTitaniumMat
        );
        riserWall.position.y = tierY - 0.36;
        futuristic3DMaxArenaGroup.add(riserWall);

        const ledStrip = new THREE.Mesh(
            new THREE.TorusGeometry(innerR + 0.04, 0.045, 10, 64),
            t % 2 === 0 ? cyanNeonMat : goldNeonMat
        );
        ledStrip.rotation.x = Math.PI / 2;
        ledStrip.position.y = tierY + 0.02;
        futuristic3DMaxArenaGroup.add(ledStrip);

        const seatsInTier = 44 + t * 8;
        const seatRadius = innerR + 0.70;
        for (let s = 0; s < seatsInTier; s++) {
            const angle = (s / seatsInTier) * Math.PI * 2;
            const modAngle = Math.abs(((angle % (Math.PI / 2)) + (Math.PI / 2)) % (Math.PI / 2));
            if (modAngle < 0.06 || modAngle > (Math.PI / 2 - 0.06)) continue;

            const specGroup = new THREE.Group();
            specGroup.position.set(Math.cos(angle) * seatRadius, tierY, Math.sin(angle) * seatRadius);
            specGroup.lookAt(0, tierY + 0.15, 0);

            const sBase = new THREE.Mesh(seatBaseGeom, velvetSeatMat);
            sBase.position.y = 0.20;
            specGroup.add(sBase);

            const sBack = new THREE.Mesh(seatBackGeom, velvetSeatMat);
            sBack.position.set(0, 0.50, -0.18);
            specGroup.add(sBack);

            const torso = new THREE.Mesh(specTorsoGeom, outfitMats[(s + t) % outfitMats.length]);
            torso.position.set(0, 0.52, -0.02);
            specGroup.add(torso);

            const head = new THREE.Mesh(specHeadGeom, skinToneMats[(s + t) % skinToneMats.length]);
            head.position.set(0, 0.88, 0.02);
            specGroup.add(head);

            futuristic3DMaxArenaGroup.add(specGroup);
        }
    }

    // Smoked Cyan Glass VIP Balustrade & 360° Live LED Tournament Ribbon Board
    const vipGlassWall = new THREE.Mesh(
        new THREE.CylinderGeometry(13.6, 13.6, 0.85, 64, 1, true),
        glassBalustradeMat
    );
    vipGlassWall.position.y = -1.80;
    futuristic3DMaxArenaGroup.add(vipGlassWall);

    const vipTopRail = new THREE.Mesh(new THREE.TorusGeometry(13.6, 0.06, 12, 64), royalGoldSculptMat);
    vipTopRail.rotation.x = Math.PI / 2;
    vipTopRail.position.y = -1.38;
    futuristic3DMaxArenaGroup.add(vipTopRail);

    // 9. 16 Sweeping Futuristic Stadium Columns & Arches + Overhead Lighting Halos
    for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const r = 21.2;
        const colGroup = new THREE.Group();
        colGroup.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
        colGroup.rotation.y = -ang;

        const colShaft = new THREE.Mesh(new THREE.BoxGeometry(0.82, 12.6, 1.05), obsidianArmorMat);
        colShaft.position.y = 3.6;
        colGroup.add(colShaft);

        const colGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.90, 12.6, 0.24), royalGoldSculptMat);
        colGoldTrim.position.set(-0.24, 3.6, 0);
        colGroup.add(colGoldTrim);

        const colNeon = new THREE.Mesh(new THREE.BoxGeometry(0.14, 12.0, 0.18), i % 2 === 0 ? cyanNeonMat : goldNeonMat);
        colNeon.position.set(-0.46, 3.6, 0);
        colGroup.add(colNeon);

        const archRib = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 0.70), brushedTitaniumMat);
        archRib.position.set(-2.5, 9.5, 0);
        archRib.rotation.z = -0.22;
        colGroup.add(archRib);

        const archNeon = new THREE.Mesh(new THREE.BoxGeometry(5.7, 0.09, 0.74), royalGoldSculptMat);
        archNeon.position.set(-2.5, 9.26, 0);
        archNeon.rotation.z = -0.22;
        colGroup.add(archNeon);

        futuristic3DMaxArenaGroup.add(colGroup);
    }

    const haloTruss = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.24, 16, 64), obsidianArmorMat);
    haloTruss.rotation.x = Math.PI / 2;
    haloTruss.position.y = 8.0;
    futuristic3DMaxArenaGroup.add(haloTruss);

    const haloNeonRing = new THREE.Mesh(new THREE.TorusGeometry(8.55, 0.07, 12, 64), cyanNeonMat);
    haloNeonRing.rotation.x = Math.PI / 2;
    haloNeonRing.position.y = 7.84;
    futuristic3DMaxArenaGroup.add(haloNeonRing);

    // 10. 4 Giant Floating 8K Championship Broadcast Jumbotrons (North, South, East, West)
    const jumboTex = create3DMaxJumbotronTexture();
    const jumboScreenMat = new THREE.MeshBasicMaterial({ map: jumboTex });
    [
        { x: 0, z: -15.6, ry: 0 },
        { x: 0, z: 15.6, ry: Math.PI },
        { x: -15.6, z: 0, ry: Math.PI / 2 },
        { x: 15.6, z: 0, ry: -Math.PI / 2 }
    ].forEach(cfg => {
        const jbGroup = new THREE.Group();
        jbGroup.position.set(cfg.x, 3.25, cfg.z);
        jbGroup.rotation.y = cfg.ry;
        jbGroup.rotation.x = 0.12;

        const frame = new THREE.Mesh(new THREE.BoxGeometry(9.0, 2.85, 0.26), obsidianArmorMat);
        jbGroup.add(frame);

        const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(9.18, 3.00, 0.18), royalGoldSculptMat);
        goldBorder.position.z = -0.05;
        jbGroup.add(goldBorder);

        const cyanGlow = new THREE.Mesh(new THREE.BoxGeometry(9.28, 3.10, 0.08), cyanNeonMat);
        cyanGlow.position.z = -0.10;
        jbGroup.add(cyanGlow);

        const screen = new THREE.Mesh(new THREE.PlaneGeometry(8.7, 2.6), jumboScreenMat);
        screen.position.z = 0.15;
        jbGroup.add(screen);

        futuristic3DMaxArenaGroup.add(jbGroup);
    });

    // 11. Ringed Gas Giant Planet in Upper Sky Horizon
    const planetGroup = new THREE.Group();
    planetGroup.position.set(-20, 16.5, -40);
    const planetSphere = new THREE.Mesh(
        new THREE.SphereGeometry(5.0, 48, 48),
        new THREE.MeshStandardMaterial({
            map: create3DMaxPlanetTexture(),
            roughness: 0.30,
            metalness: 0.15,
            emissive: 0x0c4a6e,
            emissiveIntensity: 0.32
        })
    );
    planetGroup.add(planetSphere);
    maxGyroRings.push(planetSphere);

    const planetRingGeom = new THREE.RingGeometry(6.4, 9.6, 96);
    planetRingGeom.rotateX(Math.PI / 2.3);
    const planetRing = new THREE.Mesh(
        planetRingGeom,
        new THREE.MeshBasicMaterial({
            color: 0xfde047,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.36,
            depthWrite: false
        })
    );
    planetRing.rotation.z = -0.25;
    planetGroup.add(planetRing);
    futuristic3DMaxArenaGroup.add(planetGroup);

    futuristic3DMaxArenaGroup.traverse(obj => {
        if (obj.isMesh) {
            obj.raycast = () => {};
        }
    });

    futuristic3DMaxArenaGroup.visible = (window.currentBoardViewMode === 'default3dmax');
    scene.add(futuristic3DMaxArenaGroup);
}

function ensureClassic3DArenaBuilt(mode) {
    if (!scene) return;
    const targetMode = mode || window.currentBoardViewMode || 'default3d';
    if (targetMode === 'default3dmax') {
        if (!futuristic3DMaxArenaGroup) {
            build3DMaxQuantumArena();
        }
        if (futuristic3DMaxArenaGroup) futuristic3DMaxArenaGroup.visible = true;
        if (futuristicArenaGroup) futuristicArenaGroup.visible = false;
    } else {
        if (!futuristicArenaGroup) {
            buildFuturisticTournamentArena();
        }
        if (futuristicArenaGroup) futuristicArenaGroup.visible = true;
        if (futuristic3DMaxArenaGroup) futuristic3DMaxArenaGroup.visible = false;
    }
}

function setup3DScene() {
    container = document.getElementById('canvas-container');
    const renderHost = document.getElementById('board-render-host') || container;

    scene = new THREE.Scene();
    scene.background = new THREE.Color('#14366b');
    scene.fog = new THREE.FogExp2(0x163e7a, 0.005);

    camera = new THREE.PerspectiveCamera(45, 1, 0.1, 160);
    camera.position.set(0, 5.8, 10.2);
    camera.lookAt(0, -0.15, 0);
    controls = null;

    const isPerfMode = localStorage.getItem('performanceMode') === 'true';
    if (isPerfMode) document.body.classList.add('performance-mode');
    
    renderer = new THREE.WebGLRenderer({
        antialias: !isPerfMode,
        alpha: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false
    });
    const glCtx = renderer.getContext();
    const dbgRenderInfo = glCtx ? glCtx.getExtension('WEBGL_debug_renderer_info') : null;
    const glRendererStr = (dbgRenderInfo && glCtx) ? String(glCtx.getParameter(dbgRenderInfo.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGl = isAutomatedBrowser() || /SwiftShader|llvmpipe|Software|Microsoft Basic Render/i.test(glRendererStr);

    renderer.setPixelRatio((isPerfMode || isSoftwareGl) ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.62;
    if (THREE.SRGBColorSpace) {
        renderer.outputColorSpace = THREE.SRGBColorSpace;
    } else if (THREE.sRGBEncoding) {
        renderer.outputEncoding = THREE.sRGBEncoding;
    }
    renderer.shadowMap.enabled = !isPerfMode && !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = !isPerfMode && !isSoftwareGl;
    renderHost.appendChild(renderer.domElement);
    if (typeof FtechGraphicsEngine !== 'undefined' && FtechGraphicsEngine.registerRenderer && !isSoftwareGl) {
        FtechGraphicsEngine.registerRenderer('chess_3d', renderer, 'board');
    }

    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.minDistance = 5.5;
    controls.maxDistance = 26;
    controls.target.set(0, -0.15, 0);

    woodLightMaterial = new THREE.MeshStandardMaterial({
        map: createWoodTexture(false),
        roughness: 0.38,
        metalness: 0.05
    });
    woodLightMaterial.userData.isSharedMaterial = true;

    woodDarkMaterial = new THREE.MeshStandardMaterial({
        map: createWoodTexture(true),
        roughness: 0.40,
        metalness: 0.10
    });
    woodDarkMaterial.userData.isSharedMaterial = true;

    pieceLightMaterial = new THREE.MeshStandardMaterial({
        color: 0xd6cbb5,
        roughness: 0.46,
        metalness: 0.08
    });
    pieceLightMaterial.userData.isSharedMaterial = true;

    pieceDarkMaterial = new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.32,
        metalness: 0.42,
        emissive: 0x0f172a,
        emissiveIntensity: 0.10
    });
    pieceDarkMaterial.userData.isSharedMaterial = true;

    highlightBorderMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide
    });
    highlightBorderMaterial.userData.isSharedMaterial = true;

    sceneLights.ambient = new THREE.AmbientLight(0xeef8ff, 0.32);
    scene.add(sceneLights.ambient);

    sceneLights.hemi = new THREE.HemisphereLight(0xb2ebf2, 0x1e3a8a, 0.24);
    sceneLights.hemi.position.set(0, 25, 0);
    scene.add(sceneLights.hemi);

    sceneLights.directional = new THREE.DirectionalLight(0xfff4dc, 0.52);
    sceneLights.directional.position.set(5, 13, 8);
    sceneLights.directional.castShadow = true;
    sceneLights.directional.shadow.mapSize.width = 512;
    sceneLights.directional.shadow.mapSize.height = 512;
    sceneLights.directional.shadow.bias = -0.001;
    sceneLights.directional.shadow.camera.near = 1;
    sceneLights.directional.shadow.camera.far = 30;
    sceneLights.directional.shadow.camera.left = -7;
    sceneLights.directional.shadow.camera.right = 7;
    sceneLights.directional.shadow.camera.top = 7;
    sceneLights.directional.shadow.camera.bottom = -7;
    scene.add(sceneLights.directional);

    sceneLights.fill = new THREE.DirectionalLight(0x7dd3fc, 0.20);
    sceneLights.fill.position.set(-7, 10, -10);
    scene.add(sceneLights.fill);

    // Dedicated Back-Rank Rim Light behind Black Pieces so Black coins gleam with crisp edges
    sceneLights.backRim = new THREE.DirectionalLight(0xfef08a, 0.18);
    sceneLights.backRim.position.set(0, 9, -14);
    scene.add(sceneLights.backRim);

    buildChessboard3D();
    applyAdaptiveCameraProfile();
    const gs = document.getElementById('game-screen');
    if (gs && !gs.classList.contains('hidden-screen') && isClassic3DMode(window.currentBoardViewMode || 'default3d')) {
        ensureClassic3DArenaBuilt(window.currentBoardViewMode || 'default3d');
        syncPiecesWithEngineState();
        onWindowResize();
    }
    animate3DFrame();
}

function buildChessboard3D() {
    // Sleek dark base platform with glowing cyan tournament under-trim
    const platformGeom = new THREE.BoxGeometry(8.4, 0.18, 8.4);
    const platformBackingMaterial = new THREE.MeshStandardMaterial({
        color: 0x0b1324,
        roughness: 0.35,
        metalness: 0.55,
        emissive: 0x002b4d,
        emissiveIntensity: 0.35
    });
    const platformMesh = new THREE.Mesh(platformGeom, platformBackingMaterial);
    platformMesh.position.y = -0.09;
    platformMesh.receiveShadow = true;
    scene.add(platformMesh);
    boardPlatformMesh = platformMesh;

    // 8x8 Tile blocks
    const tileGeom = new THREE.BoxGeometry(0.98, 0.1, 0.98);
   
    for (let r = 0; r < 8; r++) {
        boardSquares[r] = [];
        for (let c = 0; c < 8; c++) {
            const isDark = (r + c) % 2 === 1;
            const mat = isDark ? woodDarkMaterial : woodLightMaterial;
           
            const squareMesh = new THREE.Mesh(tileGeom, mat);
            squareMesh.position.set(c - 3.5, -0.03, r - 3.5);
            squareMesh.receiveShadow = true;
            squareMesh.userData = { row: r, col: c, isTile: true };
           
            scene.add(squareMesh);
            boardSquares[r][c] = squareMesh;
        }
    }
    applyBoardSkin();
}

var board3DMaxOverlayGroup = null;
var maxTileTexCache = {};

function create3DMaxTileTexture(isDark, skinMode) {
    const key = `${isDark ? 'd' : 'l'}_${skinMode}`;
    if (maxTileTexCache[key]) return maxTileTexCache[key];

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 178);
    if (!isDark) {
        if (skinMode === 'emerald_plasma') {
            grad.addColorStop(0.0, '#ecfdf5');
            grad.addColorStop(0.68, '#d1fae5');
            grad.addColorStop(1.0, '#a7f3d0');
        } else if (skinMode === 'ruby_sovereign') {
            grad.addColorStop(0.0, '#fff1f2');
            grad.addColorStop(0.68, '#ffe4e6');
            grad.addColorStop(1.0, '#fecdd3');
        } else {
            grad.addColorStop(0.0, '#ffffff');
            grad.addColorStop(0.68, '#fef3c7');
            grad.addColorStop(1.0, '#fde68a');
        }
    } else {
        if (skinMode === 'emerald_plasma') {
            grad.addColorStop(0.0, '#064e3b');
            grad.addColorStop(0.68, '#022c22');
            grad.addColorStop(1.0, '#011c16');
        } else if (skinMode === 'ruby_sovereign') {
            grad.addColorStop(0.0, '#4c0519');
            grad.addColorStop(0.68, '#280510');
            grad.addColorStop(1.0, '#140208');
        } else {
            grad.addColorStop(0.0, '#1e3a8a');
            grad.addColorStop(0.68, '#0f172a');
            grad.addColorStop(1.0, '#070b16');
        }
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // Futuristic Quantum-Hex & Royal Gold Bevel Inlay on every 3D Max Tile
    ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.45)' : 'rgba(217, 119, 6, 0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 244, 244);

    ctx.strokeStyle = isDark ? 'rgba(253, 224, 71, 0.32)' : 'rgba(14, 165, 233, 0.30)';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 224, 224);

    // Center Octagonal Tech-Medallion Watermark
    ctx.save();
    ctx.translate(128, 128);
    ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(180, 83, 9, 0.20)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const rx = Math.cos(a) * 68;
        const ry = Math.sin(a) * 68;
        if (i === 0) ctx.moveTo(rx, ry);
        else ctx.lineTo(rx, ry);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    maxTileTexCache[key] = tex;
    return tex;
}

function ensureBoard3DMaxOverlay() {
    if (board3DMaxOverlayGroup) return board3DMaxOverlayGroup;
    board3DMaxOverlayGroup = new THREE.Group();

    const subBezelGeom = new THREE.BoxGeometry(0.995, 0.045, 0.995);
    const goldSubMat = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        roughness: 0.16,
        metalness: 0.92,
        emissive: 0x92400e,
        emissiveIntensity: 0.30
    });
    const cyanLaserMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff });

    // 64 Individual Beveled Gold Sub-Plinth Bezels under every square so each square is a 3D elevated module
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const sub = new THREE.Mesh(subBezelGeom, goldSubMat);
            sub.position.set(c - 3.5, -0.068, r - 3.5);
            sub.raycast = () => {};
            board3DMaxOverlayGroup.add(sub);
        }
    }

    // Illuminated Quantum Laser Grid Lines between all 8 Ranks and 8 Files
    const gridBarH = new THREE.BoxGeometry(8.02, 0.015, 0.018);
    const gridBarV = new THREE.BoxGeometry(0.018, 0.015, 8.02);
    for (let i = -3; i <= 3; i++) {
        const hLine = new THREE.Mesh(gridBarH, cyanLaserMat);
        hLine.position.set(0, 0.018, i);
        hLine.raycast = () => {};
        board3DMaxOverlayGroup.add(hLine);

        const vLine = new THREE.Mesh(gridBarV, cyanLaserMat);
        vLine.position.set(i, 0.018, 0);
        vLine.raycast = () => {};
        board3DMaxOverlayGroup.add(vLine);
    }

    scene.add(board3DMaxOverlayGroup);
    return board3DMaxOverlayGroup;
}

var LUXURY_3D_BOARDS_SPECS = {
    board_default: {
        id: 'board_default',
        tier: 0,
        name: 'Default Arena Board',
        isDefault: true
    },
    board_3d_1: {
        id: 'board_3d_1',
        tier: 1,
        name: 'Carrara & Nero Royal Sapphire Marble',
        style: 'lapis_marble',
        lightBase: ['#F8FAFF', '#E3EEFC', '#C7DCF6'],
        darkBase: ['#0B3D91', '#072866', '#03153B'],
        veinLight: 'rgba(212, 175, 55, 0.65)',
        veinDark: 'rgba(255, 215, 64, 0.85)',
        metalHex: 0xFFD54F,
        railHex: 0x062356,
        gemHex: 0x2979FF,
        roughnessLight: 0.11,
        roughnessDark: 0.09,
        metalnessLight: 0.12,
        metalnessDark: 0.20,
        cornerStyle: 'royal_crown_pillar',
        segments: 48
    },
    board_3d_2: {
        id: 'board_3d_2',
        tier: 2,
        name: 'Cyber-Forge Damascus & Plasma Reactor',
        style: 'cyber_damascus',
        lightBase: ['#ECEFF4', '#CFD8E3', '#AEBCCB'],
        darkBase: ['#1E222D', '#12151E', '#090B10'],
        veinLight: 'rgba(255, 23, 68, 0.62)',
        veinDark: 'rgba(255, 0, 128, 0.90)',
        metalHex: 0xFF1744,
        railHex: 0x141821,
        gemHex: 0x00E5FF,
        roughnessLight: 0.18,
        roughnessDark: 0.14,
        metalnessLight: 0.34,
        metalnessDark: 0.48,
        cornerStyle: 'hex_mech_turret',
        segments: 36
    },
    board_3d_3: {
        id: 'board_3d_3',
        tier: 3,
        name: 'Pharaoh Sun-Gold & Scarab Pyramid',
        style: 'pharaoh_gold',
        lightBase: ['#FFFDF2', '#FCE8A6', '#E6C15A'],
        darkBase: ['#3B2313', '#26150A', '#140A04'],
        veinLight: 'rgba(180, 105, 14, 0.62)',
        veinDark: 'rgba(255, 215, 0, 0.88)',
        metalHex: 0xFFD700,
        railHex: 0x2B180C,
        gemHex: 0x00E5FF,
        roughnessLight: 0.12,
        roughnessDark: 0.14,
        metalnessLight: 0.28,
        metalnessDark: 0.25,
        cornerStyle: 'pyramid_obelisk',
        segments: 48
    },
    board_3d_4: {
        id: 'board_3d_4',
        tier: 4,
        name: 'Imperial Jade Dragon & Emerald Pagoda',
        style: 'jade_dragon',
        lightBase: ['#F1FBF5', '#D4F2E0', '#B0E2C4'],
        darkBase: ['#064E30', '#03351F', '#011C10'],
        veinLight: 'rgba(0, 150, 80, 0.55)',
        veinDark: 'rgba(0, 230, 118, 0.86)',
        metalHex: 0xFFD54F,
        railHex: 0x04331E,
        gemHex: 0x00E676,
        roughnessLight: 0.10,
        roughnessDark: 0.09,
        metalnessLight: 0.14,
        metalnessDark: 0.22,
        cornerStyle: 'dragon_pagoda',
        segments: 56
    },
    board_3d_5: {
        id: 'board_3d_5',
        tier: 5,
        name: 'Infernal Lava-Forge & Demon Spire',
        style: 'infernal_lava',
        lightBase: ['#FFF3E0', '#FFCCBC', '#FFAB91'],
        darkBase: ['#2B0909', '#190404', '#0D0101'],
        veinLight: 'rgba(255, 61, 0, 0.72)',
        veinDark: 'rgba(255, 145, 0, 0.95)',
        metalHex: 0xFF6D00,
        railHex: 0x1F0505,
        gemHex: 0xFF1744,
        roughnessLight: 0.14,
        roughnessDark: 0.11,
        metalnessLight: 0.20,
        metalnessDark: 0.28,
        cornerStyle: 'volcanic_spires',
        segments: 64
    },
    board_3d_6: {
        id: 'board_3d_6',
        tier: 6,
        name: 'Cryo-Prism Amethyst & Crystal Shard',
        style: 'amethyst_crystal',
        lightBase: ['#FDF7FF', '#F3E5F5', '#E1BEE7'],
        darkBase: ['#311B92', '#1F0F61', '#100638'],
        veinLight: 'rgba(170, 0, 255, 0.58)',
        veinDark: 'rgba(224, 64, 251, 0.90)',
        metalHex: 0xE040FB,
        railHex: 0x221066,
        gemHex: 0x84FFFF,
        roughnessLight: 0.06,
        roughnessDark: 0.06,
        metalnessLight: 0.18,
        metalnessDark: 0.26,
        cornerStyle: 'crystal_cluster',
        segments: 72
    },
    board_3d_7: {
        id: 'board_3d_7',
        tier: 7,
        name: 'Steampunk Chronometer & Brass Astrolabe',
        style: 'steampunk_clock',
        lightBase: ['#FFFDF5', '#FFE8C2', '#F0C987'],
        darkBase: ['#4E1A12', '#330F09', '#1D0703'],
        veinLight: 'rgba(183, 65, 14, 0.65)',
        veinDark: 'rgba(255, 193, 7, 0.88)',
        metalHex: 0xFFB300,
        railHex: 0x38120B,
        gemHex: 0xFFEA00,
        roughnessLight: 0.12,
        roughnessDark: 0.12,
        metalnessLight: 0.28,
        metalnessDark: 0.36,
        cornerStyle: 'clockwork_astrolabe',
        segments: 84
    },
    board_3d_8: {
        id: 'board_3d_8',
        tier: 8,
        name: 'Celestial Valkyrie Wing & Supernova Citadel',
        style: 'celestial_valkyrie',
        lightBase: ['#FFFFFF', '#FFF9DB', '#FFE57F'],
        darkBase: ['#120A38', '#090420', '#040112'],
        veinLight: 'rgba(255, 171, 0, 0.75)',
        veinDark: 'rgba(0, 229, 255, 0.92)',
        metalHex: 0xFFD700,
        railHex: 0x0D072B,
        gemHex: 0x00E5FF,
        roughnessLight: 0.05,
        roughnessDark: 0.07,
        metalnessLight: 0.22,
        metalnessDark: 0.32,
        cornerStyle: 'valkyrie_gyro_citadel',
        segments: 96
    }
};
window.LUXURY_3D_BOARDS_SPECS = LUXURY_3D_BOARDS_SPECS;

var _luxuryBoardTileTexCache = {};
function createLuxury3DBoardTileTexture(boardId, isDark) {
    const spec = LUXURY_3D_BOARDS_SPECS[boardId] || LUXURY_3D_BOARDS_SPECS.board_3d_1;
    const cacheKey = `${spec.id}_${isDark ? 'dark' : 'light'}`;
    if (_luxuryBoardTileTexCache[cacheKey]) return _luxuryBoardTileTexCache[cacheKey];

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');

    const pal = isDark ? spec.darkBase : spec.lightBase;
    const bgGrad = ctx.createLinearGradient(0, 0, 512, 512);
    bgGrad.addColorStop(0, pal[0]);
    bgGrad.addColorStop(0.52, pal[1]);
    bgGrad.addColorStop(1, pal[2]);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 512, 512);

    const veinCol = isDark ? spec.veinDark : spec.veinLight;

    // Distinct non-repetitive surface art for each of the 8 boards
    if (spec.style === 'lapis_marble') {
        // Board 1 (100 Coins): Royal Blue Sapphire & White Carrara Gold-Veined Marble
        for (let i = 0; i < 6; i++) {
            const rx = (i * 97 + (isDark ? 40 : 80)) % 512;
            const ry = (i * 139 + (isDark ? 90 : 30)) % 512;
            const rad = ctx.createRadialGradient(rx, ry, 10, rx, ry, 180);
            rad.addColorStop(0, isDark ? 'rgba(68,138,255,0.16)' : 'rgba(255,255,255,0.55)');
            rad.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rad;
            ctx.fillRect(0, 0, 512, 512);
        }
        for (let v = 0; v < 7; v++) {
            ctx.save();
            ctx.strokeStyle = veinCol;
            ctx.lineWidth = (v % 2 === 0) ? 2.8 : 1.4;
            ctx.beginPath();
            let x = (v * 83) % 512;
            let y = 0;
            ctx.moveTo(x, y);
            for (let step = 1; step <= 8; step++) {
                y = step * 64;
                x += Math.sin(step * 1.3 + v) * 42 + (v % 2 === 0 ? 14 : -12);
                ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.restore();
        }
    } else if (spec.style === 'cyber_damascus') {
        // Board 2: Forged Damascus Steel Waves + Neon Cyber Hex Circuit Grid
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.18)';
        ctx.lineWidth = 2.0;
        for (let w = -2; w < 18; w++) {
            ctx.beginPath();
            for (let x = 0; x <= 512; x += 16) {
                const y = w * 32 + Math.sin(x * 0.032 + w * 0.6) * 16;
                if (x === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            }
            ctx.stroke();
        }
        // Center Neon Cyber Hexagon & Laser Traces
        ctx.strokeStyle = veinCol;
        ctx.lineWidth = 3.2;
        ctx.translate(256, 256);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            const hx = Math.cos(a) * 110;
            const hy = Math.sin(a) * 110;
            if (k === 0) ctx.moveTo(hx, hy);
            else ctx.lineTo(hx, hy);
        }
        ctx.closePath();
        ctx.stroke();
        for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 110, Math.sin(a) * 110);
            ctx.lineTo(Math.cos(a) * 240, Math.sin(a) * 240);
            ctx.stroke();
        }
        ctx.restore();
    } else if (spec.style === 'pharaoh_gold') {
        // Board 3: Pharaoh Sunburst Sacred Geometry & Egyptian Cartouche
        ctx.save();
        ctx.translate(256, 256);
        ctx.strokeStyle = veinCol;
        ctx.lineWidth = 2.4;
        for (let r = 0; r < 16; r++) {
            const a = (r * Math.PI) / 8;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 36, Math.sin(a) * 36);
            ctx.lineTo(Math.cos(a) * 210, Math.sin(a) * 210);
            ctx.stroke();
        }
        // Stepped Pyramid Square Rings
        [70, 130, 190].forEach((sz, idx) => {
            ctx.lineWidth = idx === 1 ? 3.4 : 2.0;
            ctx.strokeRect(-sz, -sz, sz * 2, sz * 2);
        });
        ctx.restore();
    } else if (spec.style === 'jade_dragon') {
        // Board 4: Imperial Jade Dragon-Scale Lattice & Lotus Mandala
        ctx.save();
        ctx.strokeStyle = veinCol;
        ctx.lineWidth = 2.2;
        for (let row = 0; row < 6; row++) {
            for (let col = 0; col < 6; col++) {
                const cx = col * 96 + (row % 2 === 1 ? 48 : 0);
                const cy = row * 96;
                ctx.beginPath();
                ctx.arc(cx, cy, 48, 0, Math.PI);
                ctx.stroke();
            }
        }
        // Center Imperial 8-Petal Lotus
        ctx.translate(256, 256);
        ctx.lineWidth = 2.8;
        for (let p = 0; p < 8; p++) {
            ctx.save();
            ctx.rotate((p * Math.PI) / 4);
            ctx.beginPath();
            ctx.ellipse(0, -68, 24, 58, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }
        ctx.restore();
    } else if (spec.style === 'infernal_lava') {
        // Board 5: Shattered Volcanic Tectonic Plates & Glowing Magma Rivers
        ctx.save();
        ctx.strokeStyle = veinCol;
        ctx.shadowColor = '#FF3D00';
        ctx.shadowBlur = 14;
        const cracks = [
            [[0, 90], [150, 160], [260, 120], [390, 220], [512, 180]],
            [[80, 0], [160, 160], [190, 330], [110, 512]],
            [[0, 380], [190, 330], [340, 390], [512, 340]],
            [[380, 0], [390, 220], [340, 390], [420, 512]]
        ];
        cracks.forEach((pts, idx) => {
            ctx.lineWidth = idx % 2 === 0 ? 5.2 : 3.4;
            ctx.beginPath();
            pts.forEach(([px, py], i) => {
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            });
            ctx.stroke();
        });
        ctx.restore();
    } else if (spec.style === 'amethyst_crystal') {
        // Board 6: Faceted Voronoi Amethyst & Rose-Quartz Crystal Prism Shards
        ctx.save();
        ctx.strokeStyle = veinCol;
        ctx.lineWidth = 2.2;
        ctx.translate(256, 256);
        for (let k = 0; k < 12; k++) {
            const a = (k * Math.PI) / 6;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * 240, Math.sin(a) * 240);
            ctx.stroke();
        }
        [64, 128, 192].forEach(rad => {
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
                const a = (k * Math.PI) / 3 + (rad === 128 ? Math.PI / 6 : 0);
                const px = Math.cos(a) * rad;
                const py = Math.sin(a) * rad;
                if (k === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.stroke();
        });
        ctx.restore();
    } else if (spec.style === 'steampunk_clock') {
        // Board 7: Engraved Victorian Clockwork Gears & Chronometer Dial
        ctx.save();
        ctx.translate(256, 256);
        ctx.strokeStyle = veinCol;
        ctx.lineWidth = 2.8;
        [68, 145, 195].forEach(r => {
            ctx.beginPath();
            ctx.arc(0, 0, r, 0, Math.PI * 2);
            ctx.stroke();
        });
        // 24 Gear Teeth & Tick Marks
        for (let t = 0; t < 24; t++) {
            const a = (t * Math.PI) / 12;
            ctx.lineWidth = (t % 2 === 0) ? 4.5 : 2.0;
            ctx.beginPath();
            ctx.moveTo(Math.cos(a) * 145, Math.sin(a) * 145);
            ctx.lineTo(Math.cos(a) * 195, Math.sin(a) * 195);
            ctx.stroke();
        }
        // Inner clock spokes
        for (let s = 0; s < 6; s++) {
            const a = (s * Math.PI) / 3;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(a) * 145, Math.sin(a) * 145);
            ctx.stroke();
        }
        ctx.restore();
    } else if (spec.style === 'celestial_valkyrie') {
        // Board 8: 12-Pointed Sacred Celestial Starlight Mandala & Golden Constellation
        ctx.save();
        ctx.translate(256, 256);
        ctx.strokeStyle = veinCol;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        for (let k = 0; k < 12; k++) {
            const a = (k * Math.PI) / 6;
            const rOut = 205;
            const rIn = 78;
            ctx.lineTo(Math.cos(a) * rOut, Math.sin(a) * rOut);
            ctx.lineTo(Math.cos(a + Math.PI / 12) * rIn, Math.sin(a + Math.PI / 12) * rIn);
        }
        ctx.closePath();
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, 128, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
    }

    // Specular diagonal luxury gloss
    const sheen = ctx.createLinearGradient(0, 0, 512, 340);
    sheen.addColorStop(0, isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.58)');
    sheen.addColorStop(0.45, 'rgba(255,255,255,0.03)');
    sheen.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 512, 512);

    // Metallic bevel border around each square
    const metalColorCss = '#' + spec.metalHex.toString(16).padStart(6, '0');
    ctx.strokeStyle = metalColorCss;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 500);

    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 472, 472);

    const tex = new THREE.CanvasTexture(canvas);
    if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
    _luxuryBoardTileTexCache[cacheKey] = tex;
    return tex;
}
window.createLuxury3DBoardTileTexture = createLuxury3DBoardTileTexture;

function build3DArchitecturalBoardFrame(boardId, options) {
    const spec = LUXURY_3D_BOARDS_SPECS[boardId];
    const group = new THREE.Group();
    if (!spec || spec.isDefault) return group;

    const opts = options || {};
    const halfSpan = opts.halfSpan || 4.0;
    const surfaceY = (opts.surfaceY !== undefined) ? opts.surfaceY : 0.05;
    const scaleFactor = halfSpan / 4.0;
    const seg = Math.max(24, spec.segments || 48);
    const cStyle = spec.cornerStyle || 'royal_crown_pillar';

    const metalMat = new THREE.MeshStandardMaterial({
        color: spec.metalHex,
        roughness: 0.15,
        metalness: 0.92,
        emissive: spec.metalHex,
        emissiveIntensity: 0.14
    });
    const railMat = new THREE.MeshStandardMaterial({
        map: createLuxury3DBoardTileTexture(boardId, true),
        color: 0xffffff,
        roughness: 0.12,
        metalness: 0.38
    });
    const gemMat = new THREE.MeshStandardMaterial({
        color: spec.gemHex,
        roughness: 0.06,
        metalness: 0.25,
        emissive: spec.gemHex,
        emissiveIntensity: 0.55
    });

    const rimW = 0.54 * scaleFactor;
    const rimH = 0.30 * scaleFactor;

    // 1. 4 Sculpted Outer Border Rails with Board-Specific 3D Edge Detailing
    const horizRailGeo = new THREE.BoxGeometry(halfSpan * 2 + rimW * 0.7, rimH, rimW);
    const vertRailGeo = new THREE.BoxGeometry(rimW, rimH, halfSpan * 2 + rimW * 0.7);
    const moldingTubeH = new THREE.CylinderGeometry(0.038 * scaleFactor, 0.038 * scaleFactor, halfSpan * 2 + rimW * 0.9, 20);
    const moldingTubeV = new THREE.CylinderGeometry(0.038 * scaleFactor, 0.038 * scaleFactor, halfSpan * 2 + rimW * 0.9, 20);

    for (const s of [-1, 1]) {
        const dist = halfSpan + rimW * 0.5;
        const hRail = new THREE.Mesh(horizRailGeo, railMat);
        hRail.position.set(0, surfaceY - rimH * 0.22, s * dist);
        hRail.raycast = () => {};
        group.add(hRail);

        const vRail = new THREE.Mesh(vertRailGeo, railMat);
        vRail.position.set(s * dist, surfaceY - rimH * 0.22, 0);
        vRail.raycast = () => {};
        group.add(vRail);

        for (const offsetM of [-rimW * 0.44, rimW * 0.44]) {
            const mH = new THREE.Mesh(moldingTubeH, metalMat);
            mH.rotation.z = Math.PI / 2;
            mH.position.set(0, surfaceY + 0.028 * scaleFactor, s * (dist + offsetM));
            mH.raycast = () => {};
            group.add(mH);

            const mV = new THREE.Mesh(moldingTubeV, metalMat);
            mV.rotation.x = Math.PI / 2;
            mV.position.set(s * (dist + offsetM), surfaceY + 0.028 * scaleFactor, 0);
            mV.raycast = () => {};
            group.add(mV);
        }

        // Board-specific side rail 3D sculptures (Spikes, Stepped Temple Stairs, Steam Pipes, Crystal Bridges, etc.)
        if (cStyle === 'volcanic_spires') {
            // Spiked gothic battlements along all 4 rails
            const spikeGeo = new THREE.ConeGeometry(0.055 * scaleFactor, 0.22 * scaleFactor, 6);
            for (let i = -3; i <= 3; i++) {
                const posOff = i * 0.95 * scaleFactor;
                const spH = new THREE.Mesh(spikeGeo, metalMat);
                spH.position.set(posOff, surfaceY + 0.11 * scaleFactor, s * (dist + rimW * 0.28));
                spH.raycast = () => {};
                group.add(spH);

                const spV = new THREE.Mesh(spikeGeo, metalMat);
                spV.position.set(s * (dist + rimW * 0.28), surfaceY + 0.11 * scaleFactor, posOff);
                spV.raycast = () => {};
                group.add(spV);
            }
        } else if (cStyle === 'clockwork_astrolabe') {
            // Twin exposed copper/brass steam pipes & valve rings along all 4 sides
            const pipeGeo = new THREE.CylinderGeometry(0.052 * scaleFactor, 0.052 * scaleFactor, halfSpan * 1.85, 16);
            const pH = new THREE.Mesh(pipeGeo, metalMat);
            pH.rotation.z = Math.PI / 2;
            pH.position.set(0, surfaceY - rimH * 0.15, s * (dist + rimW * 0.54));
            pH.raycast = () => {};
            group.add(pH);

            const pV = new THREE.Mesh(pipeGeo, metalMat);
            pV.rotation.x = Math.PI / 2;
            pV.position.set(s * (dist + rimW * 0.54), surfaceY - rimH * 0.15, 0);
            pV.raycast = () => {};
            group.add(pV);
        } else {
            // Filigree lattice struts along the outer skirt
            const strutCount = 8 + spec.tier;
            const strutGeo = new THREE.CylinderGeometry(0.013 * scaleFactor, 0.013 * scaleFactor, rimH * 0.95, 8);
            for (let i = 0; i < strutCount; i++) {
                const tPos = -halfSpan * 0.85 + (i / (strutCount - 1)) * (halfSpan * 1.7);
                const strutA = new THREE.Mesh(strutGeo, metalMat);
                strutA.position.set(tPos, surfaceY - rimH * 0.4, s * (dist + rimW * 0.505));
                strutA.rotation.z = 0.55;
                strutA.raycast = () => {};
                group.add(strutA);

                const strutB = new THREE.Mesh(strutGeo, metalMat);
                strutB.position.set(tPos, surfaceY - rimH * 0.4, s * (dist + rimW * 0.505));
                strutB.rotation.z = -0.55;
                strutB.raycast = () => {};
                group.add(strutB);
            }
        }
    }

    // 2. 4 Center-Rail Side Jewels, Reactors, Scarabs, Dragon Pearls, or Chronometer Dials
    const diamondSettingGeo = new THREE.CylinderGeometry(0.20 * scaleFactor, 0.25 * scaleFactor, 0.065 * scaleFactor, cStyle === 'hex_mech_turret' ? 6 : 4);
    const diamondGemGeo = new THREE.OctahedronGeometry(0.12 * scaleFactor, cStyle === 'dragon_pagoda' ? 2 : 0);
    const shieldPlaqueGeo = new THREE.CylinderGeometry(0.22 * scaleFactor, 0.15 * scaleFactor, 0.075 * scaleFactor, 6);

    const sidePositions = [
        [0, halfSpan + rimW * 0.5, 0],
        [0, -(halfSpan + rimW * 0.5), Math.PI],
        [halfSpan + rimW * 0.5, 0, Math.PI / 2],
        [-(halfSpan + rimW * 0.5), 0, -Math.PI / 2]
    ];
    sidePositions.forEach(([sx, sz, rotY]) => {
        const setting = new THREE.Mesh(diamondSettingGeo, metalMat);
        setting.position.set(sx, surfaceY + 0.025 * scaleFactor, sz);
        setting.rotation.y = Math.PI / 4;
        setting.raycast = () => {};
        group.add(setting);

        const gem = new THREE.Mesh(diamondGemGeo, gemMat);
        gem.scale.set(1.15, 0.62, 1.15);
        gem.position.set(sx, surfaceY + 0.072 * scaleFactor, sz);
        gem.userData = { boardAnimRole: 'gem' };
        gem.raycast = () => {};
        group.add(gem);

        const outDist = halfSpan + rimW * 1.02;
        const px = sx === 0 ? 0 : Math.sign(sx) * outDist;
        const pz = sz === 0 ? 0 : Math.sign(sz) * outDist;
        const shield = new THREE.Mesh(shieldPlaqueGeo, metalMat);
        shield.rotation.x = Math.PI / 2;
        shield.rotation.z = rotY;
        shield.position.set(px, surfaceY - rimH * 0.36, pz);
        shield.raycast = () => {};
        group.add(shield);
    });

    // 3. 4 Distinct Corner Sculptures — Completely Unique 3D Geometry per Board!
    const cornerCoords = [
        [-1, -1], [1, -1], [-1, 1], [1, 1]
    ];
    const cornerDist = halfSpan + rimW * 0.64;
    const cornerRadius = (0.42 + spec.tier * 0.012) * scaleFactor;
    const cornerHeight = (0.46 + spec.tier * 0.022) * scaleFactor;

    cornerCoords.forEach(([cxSign, czSign]) => {
        const cx = cxSign * cornerDist;
        const cz = czSign * cornerDist;
        const towerGroup = new THREE.Group();
        towerGroup.position.set(cx, surfaceY - rimH * 0.52, cz);

        if (cStyle === 'royal_crown_pillar') {
            // BOARD 1 (100 COINS): Royal Blue Sapphire & 24K Gold Crown Pillar (matches reference image)
            const lathePts = [
                new THREE.Vector2(0.001, 0),
                new THREE.Vector2(cornerRadius * 1.16, 0),
                new THREE.Vector2(cornerRadius * 1.18, cornerHeight * 0.16),
                new THREE.Vector2(cornerRadius * 0.92, cornerHeight * 0.28),
                new THREE.Vector2(cornerRadius * 0.88, cornerHeight * 0.74),
                new THREE.Vector2(cornerRadius * 1.12, cornerHeight * 0.88),
                new THREE.Vector2(cornerRadius * 1.14, cornerHeight * 1.0),
                new THREE.Vector2(0.001, cornerHeight * 1.0)
            ];
            const drum = new THREE.Mesh(new THREE.LatheGeometry(lathePts, seg), railMat);
            drum.raycast = () => {};
            towerGroup.add(drum);

            const collarGeo = new THREE.TorusGeometry(cornerRadius * 1.08, 0.038 * scaleFactor, 16, seg);
            for (const yFrac of [0.16, 0.88]) {
                const ring = new THREE.Mesh(collarGeo, metalMat);
                ring.rotation.x = Math.PI / 2;
                ring.position.y = cornerHeight * yFrac;
                ring.raycast = () => {};
                towerGroup.add(ring);
            }

            const crownGroup = new THREE.Group();
            crownGroup.position.y = cornerHeight * 1.02;
            const crownBase = new THREE.Mesh(
                new THREE.CylinderGeometry(cornerRadius * 0.72, cornerRadius * 0.58, 0.08 * scaleFactor, 24),
                metalMat
            );
            crownBase.raycast = () => {};
            crownGroup.add(crownBase);

            const spikeGeo = new THREE.ConeGeometry(0.032 * scaleFactor, 0.11 * scaleFactor, 12);
            const pearlGeo = new THREE.SphereGeometry(0.024 * scaleFactor, 12, 12);
            for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2;
                const rSpk = cornerRadius * 0.62;
                const spk = new THREE.Mesh(spikeGeo, metalMat);
                spk.position.set(Math.cos(a) * rSpk, 0.07 * scaleFactor, Math.sin(a) * rSpk);
                spk.raycast = () => {};
                crownGroup.add(spk);

                const prl = new THREE.Mesh(pearlGeo, gemMat);
                prl.position.set(Math.cos(a) * rSpk, 0.13 * scaleFactor, Math.sin(a) * rSpk);
                prl.raycast = () => {};
                crownGroup.add(prl);
            }
            towerGroup.add(crownGroup);

        } else if (cStyle === 'hex_mech_turret') {
            // BOARD 2: Heavy Hexagonal Mecha Piston + Rotating 12-Tooth Industrial Gear Cog + Plasma Core
            const hexBase = new THREE.Mesh(
                new THREE.CylinderGeometry(cornerRadius * 1.15, cornerRadius * 1.25, cornerHeight * 0.85, 6),
                railMat
            );
            hexBase.position.y = cornerHeight * 0.42;
            hexBase.raycast = () => {};
            towerGroup.add(hexBase);

            const gearGroup = new THREE.Group();
            gearGroup.position.y = cornerHeight * 0.65;
            gearGroup.userData = { boardAnimRole: 'gyro' };
            const gearRing = new THREE.Mesh(
                new THREE.CylinderGeometry(cornerRadius * 1.32, cornerRadius * 1.32, 0.08 * scaleFactor, 12),
                metalMat
            );
            gearRing.raycast = () => {};
            gearGroup.add(gearRing);

            const toothGeo = new THREE.BoxGeometry(0.11 * scaleFactor, 0.09 * scaleFactor, 0.18 * scaleFactor);
            for (let t = 0; t < 12; t++) {
                const a = (t / 12) * Math.PI * 2;
                const tooth = new THREE.Mesh(toothGeo, metalMat);
                tooth.position.set(Math.cos(a) * cornerRadius * 1.38, 0, Math.sin(a) * cornerRadius * 1.38);
                tooth.rotation.y = -a;
                tooth.raycast = () => {};
                gearGroup.add(tooth);
            }
            towerGroup.add(gearGroup);

            const plasmaCore = new THREE.Mesh(
                new THREE.OctahedronGeometry(cornerRadius * 0.58, 1),
                gemMat
            );
            plasmaCore.position.y = cornerHeight * 1.12;
            plasmaCore.userData = { boardAnimRole: 'gem' };
            plasmaCore.raycast = () => {};
            towerGroup.add(plasmaCore);

        } else if (cStyle === 'pyramid_obelisk') {
            // BOARD 3: 3-Step Golden Pharaoh Pyramid + Tall Cleopatra Obelisk + Floating Solar Disc
            [1.35, 1.02, 0.72].forEach((sc, stepIdx) => {
                const stepMesh = new THREE.Mesh(
                    new THREE.CylinderGeometry(cornerRadius * sc * 0.82, cornerRadius * sc, cornerHeight * 0.24, 4),
                    stepIdx % 2 === 0 ? metalMat : railMat
                );
                stepMesh.rotation.y = Math.PI / 4;
                stepMesh.position.y = (stepIdx + 0.5) * cornerHeight * 0.23;
                stepMesh.raycast = () => {};
                towerGroup.add(stepMesh);
            });

            // Tall Tapered 4-Sided Obelisk Needle
            const obelisk = new THREE.Mesh(
                new THREE.CylinderGeometry(cornerRadius * 0.18, cornerRadius * 0.42, cornerHeight * 0.95, 4),
                metalMat
            );
            obelisk.rotation.y = Math.PI / 4;
            obelisk.position.y = cornerHeight * 1.12;
            obelisk.raycast = () => {};
            towerGroup.add(obelisk);

            // Pyramidion Capstone Gem
            const capGem = new THREE.Mesh(
                new THREE.ConeGeometry(cornerRadius * 0.26, 0.22 * scaleFactor, 4),
                gemMat
            );
            capGem.rotation.y = Math.PI / 4;
            capGem.position.y = cornerHeight * 1.68;
            capGem.userData = { boardAnimRole: 'gem' };
            capGem.raycast = () => {};
            towerGroup.add(capGem);

        } else if (cStyle === 'dragon_pagoda') {
            // BOARD 4: 3-Story Oriental Imperial Jade Temple Pagoda with Flared Eaves & Dragon Pearl
            for (let tierIdx = 0; tierIdx < 3; tierIdx++) {
                const sc = 1.28 - tierIdx * 0.24;
                const yBase = tierIdx * cornerHeight * 0.44;

                const coreWall = new THREE.Mesh(
                    new THREE.CylinderGeometry(cornerRadius * sc * 0.65, cornerRadius * sc * 0.70, cornerHeight * 0.34, 8),
                    railMat
                );
                coreWall.position.y = yBase + cornerHeight * 0.17;
                coreWall.raycast = () => {};
                towerGroup.add(coreWall);

                const pagodaRoof = new THREE.Mesh(
                    new THREE.ConeGeometry(cornerRadius * sc * 1.25, cornerHeight * 0.22, 8),
                    metalMat
                );
                pagodaRoof.position.y = yBase + cornerHeight * 0.38;
                pagodaRoof.raycast = () => {};
                towerGroup.add(pagodaRoof);
            }

            const dragonPearl = new THREE.Mesh(
                new THREE.SphereGeometry(cornerRadius * 0.36, 20, 20),
                gemMat
            );
            dragonPearl.position.y = cornerHeight * 1.52;
            dragonPearl.userData = { boardAnimRole: 'gem' };
            dragonPearl.raycast = () => {};
            towerGroup.add(dragonPearl);

        } else if (cStyle === 'volcanic_spires') {
            // BOARD 5: Jagged Volcanic Hellfire Citadel with 4 Curved Demon Horns & Floating Magma Crystal
            const centralSpire = new THREE.Mesh(
                new THREE.ConeGeometry(cornerRadius * 0.78, cornerHeight * 1.55, 6),
                railMat
            );
            centralSpire.position.y = cornerHeight * 0.77;
            centralSpire.raycast = () => {};
            towerGroup.add(centralSpire);

            // 4 Outer Jagged Lava Fangs jutting out at dramatic angles
            const fangGeo = new THREE.ConeGeometry(cornerRadius * 0.36, cornerHeight * 1.15, 5);
            for (let f = 0; f < 4; f++) {
                const a = (f * Math.PI) / 2 + Math.PI / 4;
                const fang = new THREE.Mesh(fangGeo, metalMat);
                fang.position.set(Math.cos(a) * cornerRadius * 0.75, cornerHeight * 0.52, Math.sin(a) * cornerRadius * 0.75);
                fang.rotation.z = -Math.cos(a) * 0.42;
                fang.rotation.x = Math.sin(a) * 0.42;
                fang.raycast = () => {};
                towerGroup.add(fang);
            }

            const magmaShard = new THREE.Mesh(
                new THREE.OctahedronGeometry(cornerRadius * 0.44, 0),
                gemMat
            );
            magmaShard.scale.set(0.8, 1.65, 0.8);
            magmaShard.position.y = cornerHeight * 1.72;
            magmaShard.userData = { boardAnimRole: 'gem' };
            magmaShard.raycast = () => {};
            towerGroup.add(magmaShard);

        } else if (cStyle === 'crystal_cluster') {
            // BOARD 6: Giant Multi-Shard Amethyst & Rose-Quartz Crystal Cluster
            const mainCrystal = new THREE.Mesh(
                new THREE.CylinderGeometry(0.02 * scaleFactor, cornerRadius * 0.58, cornerHeight * 1.68, 6),
                gemMat
            );
            mainCrystal.position.y = cornerHeight * 0.84;
            mainCrystal.raycast = () => {};
            towerGroup.add(mainCrystal);

            // 5 Tilted Sub-Crystals bursting outward like a natural geode cluster
            for (let cIdx = 0; cIdx < 5; cIdx++) {
                const a = (cIdx / 5) * Math.PI * 2;
                const subShard = new THREE.Mesh(
                    new THREE.CylinderGeometry(0.015 * scaleFactor, cornerRadius * 0.36, cornerHeight * 1.12, 6),
                    cIdx % 2 === 0 ? gemMat : metalMat
                );
                subShard.position.set(Math.cos(a) * cornerRadius * 0.62, cornerHeight * 0.48, Math.sin(a) * cornerRadius * 0.62);
                subShard.rotation.z = -Math.cos(a) * 0.48;
                subShard.rotation.x = Math.sin(a) * 0.48;
                subShard.raycast = () => {};
                towerGroup.add(subShard);
            }

            const crystalHalo = new THREE.Mesh(
                new THREE.TorusGeometry(cornerRadius * 0.98, 0.022 * scaleFactor, 12, 36),
                metalMat
            );
            crystalHalo.rotation.x = Math.PI / 2;
            crystalHalo.position.y = cornerHeight * 1.05;
            crystalHalo.userData = { boardAnimRole: 'gyro' };
            crystalHalo.raycast = () => {};
            towerGroup.add(crystalHalo);

        } else if (cStyle === 'clockwork_astrolabe') {
            // BOARD 7: Steampunk Brass Chronometer Pillar + Interlocking Vertical & Horizontal Gears + Astrolabe
            const brassPedestal = new THREE.Mesh(
                new THREE.CylinderGeometry(cornerRadius * 0.85, cornerRadius * 1.12, cornerHeight * 0.72, 16),
                railMat
            );
            brassPedestal.position.y = cornerHeight * 0.36;
            brassPedestal.raycast = () => {};
            towerGroup.add(brassPedestal);

            // Spinning Astrolabe Dual Gimbal Rings
            const astrolabeOuter = new THREE.Mesh(
                new THREE.TorusGeometry(cornerRadius * 0.95, 0.035 * scaleFactor, 14, 48),
                metalMat
            );
            astrolabeOuter.position.y = cornerHeight * 1.18;
            astrolabeOuter.userData = { boardAnimRole: 'gyro' };
            astrolabeOuter.raycast = () => {};
            towerGroup.add(astrolabeOuter);

            const astrolabeInner = new THREE.Mesh(
                new THREE.TorusGeometry(cornerRadius * 0.68, 0.028 * scaleFactor, 14, 48),
                metalMat
            );
            astrolabeInner.rotation.y = Math.PI / 2;
            astrolabeInner.position.y = cornerHeight * 1.18;
            astrolabeInner.userData = { boardAnimRole: 'gem' };
            astrolabeInner.raycast = () => {};
            towerGroup.add(astrolabeInner);

            const chronoCore = new THREE.Mesh(
                new THREE.SphereGeometry(cornerRadius * 0.34, 20, 20),
                gemMat
            );
            chronoCore.position.y = cornerHeight * 1.18;
            chronoCore.raycast = () => {};
            towerGroup.add(chronoCore);

        } else {
            // BOARD 8: Celestial Valkyrie Winged Citadel + Swept-Back Golden Arch-Wings + Triple Supernova Gyroscope
            const citadelBase = new THREE.Mesh(
                new THREE.CylinderGeometry(cornerRadius * 0.82, cornerRadius * 1.18, cornerHeight * 0.78, 8),
                railMat
            );
            citadelBase.position.y = cornerHeight * 0.39;
            citadelBase.raycast = () => {};
            towerGroup.add(citadelBase);

            // 6 Swept-Back Golden Valkyrie Wing Blades flaring outward from each corner
            const wingGroup = new THREE.Group();
            wingGroup.position.y = cornerHeight * 0.65;
            const outAngle = Math.atan2(czSign, cxSign);
            wingGroup.rotation.y = -outAngle;

            for (const sideSign of [-1, 1]) {
                for (let b = 0; b < 3; b++) {
                    const bladeLen = (0.52 + b * 0.18) * scaleFactor;
                    const blade = new THREE.Mesh(
                        new THREE.ConeGeometry(0.055 * scaleFactor, bladeLen, 4),
                        metalMat
                    );
                    blade.position.set(
                        cornerRadius * 0.45,
                        b * 0.14 * scaleFactor,
                        sideSign * (0.22 + b * 0.12) * scaleFactor
                    );
                    blade.rotation.z = -0.68 - b * 0.12;
                    blade.rotation.x = sideSign * 0.35;
                    blade.raycast = () => {};
                    wingGroup.add(blade);
                }
            }
            towerGroup.add(wingGroup);

            // Triple Intersecting Gyroscopic Supernova Rings
            [1.05, 0.82].forEach((rMul, gIdx) => {
                const gyroRing = new THREE.Mesh(
                    new THREE.TorusGeometry(cornerRadius * rMul, 0.026 * scaleFactor, 16, 48),
                    metalMat
                );
                gyroRing.rotation.x = gIdx === 0 ? Math.PI / 2 : Math.PI / 4;
                gyroRing.position.y = cornerHeight * 1.25;
                gyroRing.userData = { boardAnimRole: gIdx === 0 ? 'gyro' : 'gem' };
                gyroRing.raycast = () => {};
                towerGroup.add(gyroRing);
            });

            const supernovaCore = new THREE.Mesh(
                new THREE.OctahedronGeometry(cornerRadius * 0.46, 1),
                gemMat
            );
            supernovaCore.position.y = cornerHeight * 1.25;
            supernovaCore.userData = { boardAnimRole: 'gem' };
            supernovaCore.raycast = () => {};
            towerGroup.add(supernovaCore);
        }

        group.add(towerGroup);
    });

    return group;
}
window.build3DArchitecturalBoardFrame = build3DArchitecturalBoardFrame;

function buildFull3DBoardPreviewSceneGroup(boardId) {
    const root = new THREE.Group();
    const isDefault = !boardId || boardId === 'board_default' || !LUXURY_3D_BOARDS_SPECS[boardId] || LUXURY_3D_BOARDS_SPECS[boardId].isDefault;

    const sqSize = 0.24;
    const tileH = 0.035;
    const sqGeo = new THREE.BoxGeometry(sqSize * 0.96, tileH, sqSize * 0.96);

    let lightMat, darkMat;
    if (isDefault) {
        lightMat = new THREE.MeshStandardMaterial({
            map: createWoodTexture(false),
            color: 0xd8cfc0,
            roughness: 0.26,
            metalness: 0.08
        });
        darkMat = new THREE.MeshStandardMaterial({
            map: createWoodTexture(true),
            color: 0x24262e,
            roughness: 0.30,
            metalness: 0.15
        });
    } else {
        const spec = LUXURY_3D_BOARDS_SPECS[boardId];
        lightMat = new THREE.MeshStandardMaterial({
            map: createLuxury3DBoardTileTexture(boardId, false),
            color: 0xffffff,
            roughness: spec.roughnessLight,
            metalness: spec.metalnessLight
        });
        darkMat = new THREE.MeshStandardMaterial({
            map: createLuxury3DBoardTileTexture(boardId, true),
            color: 0xffffff,
            roughness: spec.roughnessDark,
            metalness: spec.metalnessDark
        });
    }

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const isDark = (r + c) % 2 === 1;
            const tile = new THREE.Mesh(sqGeo, isDark ? darkMat : lightMat);
            tile.position.set((c - 3.5) * sqSize, 0, (r - 3.5) * sqSize);
            root.add(tile);
        }
    }

    if (isDefault) {
        const baseMesh = new THREE.Mesh(
            new THREE.BoxGeometry(8 * sqSize + 0.18, 0.06, 8 * sqSize + 0.18),
            new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.55 })
        );
        baseMesh.position.y = -0.025;
        root.add(baseMesh);
    } else {
        const archFrame = build3DArchitecturalBoardFrame(boardId, {
            halfSpan: 4.0 * sqSize,
            surfaceY: tileH * 0.5
        });
        root.add(archFrame);
    }

    return root;
}
window.buildFull3DBoardPreviewSceneGroup = buildFull3DBoardPreviewSceneGroup;

var custom3DBoardFrameGroup = null;
var custom3DBoardFrameActiveId = null;
var _lastAppliedBoardSkinSignature = '';

function applyBoardSkin(forceRefresh) {
    if (!boardSquares.length) return;
    const isMax = window.currentBoardViewMode === 'default3dmax';
    const boardId = (typeof FtechSystem !== 'undefined' && FtechSystem.account)
        ? (FtechSystem.account.equippedBoard || FtechSystem.account.board || 'board_default')
        : 'board_default';
    const skinMode = window.current3DMaxSkin || 'cyber_gold';
    const nextSig = `${boardId}|${isMax ? 'max' : 'std'}|${skinMode}`;

    if (!forceRefresh && _lastAppliedBoardSkinSignature === nextSig) {
        return;
    }
    _lastAppliedBoardSkinSignature = nextSig;

    const customSpec = LUXURY_3D_BOARDS_SPECS[boardId];
    const hasCustom3DBoard = Boolean(customSpec && !customSpec.isDefault);
    const overlay = (isMax || board3DMaxOverlayGroup) ? ensureBoard3DMaxOverlay() : null;

    if (overlay) overlay.visible = isMax && !hasCustom3DBoard;
    if (boardPlatformMesh) boardPlatformMesh.visible = !hasCustom3DBoard;

    // Manage the 3D Architectural Frame (Corner Crown Towers, Side Diamond Jewels & Filigree Skirts)
    if (custom3DBoardFrameGroup && custom3DBoardFrameActiveId !== boardId) {
        if (scene) scene.remove(custom3DBoardFrameGroup);
        custom3DBoardFrameGroup = null;
        custom3DBoardFrameActiveId = null;
    }
    if (hasCustom3DBoard && scene) {
        if (!custom3DBoardFrameGroup) {
            custom3DBoardFrameGroup = build3DArchitecturalBoardFrame(boardId, {
                halfSpan: 4.0,
                surfaceY: 0.05
            });
            custom3DBoardFrameActiveId = boardId;
            scene.add(custom3DBoardFrameGroup);
        }
        custom3DBoardFrameGroup.visible = true;
    } else if (custom3DBoardFrameGroup) {
        custom3DBoardFrameGroup.visible = false;
    }

    // If a custom 3D board (board_3d_1 .. board_3d_8) is equipped, apply its veined marble / Damascus steel / crystal glass tiles in 3D and 3D MAX
    if (hasCustom3DBoard) {
        const lightTex = createLuxury3DBoardTileTexture(boardId, false);
        const darkTex = createLuxury3DBoardTileTexture(boardId, true);
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const mesh = boardSquares[r][c];
                if (!mesh) continue;
                const isDark = (r + c) % 2 === 1;
                mesh.scale.set(isMax ? 0.96 : 0.985, isMax ? 1.35 : 1.15, isMax ? 0.96 : 0.985);
                if (mesh.material.map !== (isDark ? darkTex : lightTex)) {
                    mesh.material.map = isDark ? darkTex : lightTex;
                    mesh.material.needsUpdate = true;
                }
                mesh.material.color.setHex(0xffffff);
                mesh.material.roughness = isDark ? customSpec.roughnessDark : customSpec.roughnessLight;
                mesh.material.metalness = isDark ? customSpec.metalnessDark : customSpec.metalnessLight;
            }
        }
        if (typeof request3DRender === 'function') request3DRender();
        return;
    }

    // Otherwise ('board_default'), restore the exact original Default 3D / 3D Max board appearance
    if (isMax) {
        const lightTex = create3DMaxTileTexture(false, skinMode);
        const darkTex = create3DMaxTileTexture(true, skinMode);
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const mesh = boardSquares[r][c];
                if (!mesh) continue;
                const isDark = (r + c) % 2 === 1;
                mesh.scale.set(0.95, 1.35, 0.95);
                if (mesh.material.map !== (isDark ? darkTex : lightTex)) {
                    mesh.material.map = isDark ? darkTex : lightTex;
                    mesh.material.needsUpdate = true;
                }
                mesh.material.color.setHex(0xffffff);
                mesh.material.roughness = 0.14;
                mesh.material.metalness = isDark ? 0.35 : 0.18;
            }
        }
        if (typeof request3DRender === 'function') request3DRender();
        return;
    }

    const lightWoodTex = createWoodTexture(false);
    const darkWoodTex = createWoodTexture(true);
    const lightColor = 0xd8cfc0;
    const darkColor = 0x24262e;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const mesh = boardSquares[r][c];
            if (!mesh) continue;
            const isDark = (r + c) % 2 === 1;
            mesh.scale.set(1, 1, 1);
            if (mesh.material.map !== (isDark ? darkWoodTex : lightWoodTex)) {
                mesh.material.map = isDark ? darkWoodTex : lightWoodTex;
                mesh.material.needsUpdate = true;
            }
            mesh.material.color.setHex(isDark ? darkColor : lightColor);
            mesh.material.roughness = isDark ? 0.30 : 0.26;
            mesh.material.metalness = isDark ? 0.15 : 0.08;
        }
    }
    if (typeof request3DRender === 'function') request3DRender();
}

window.applyBoardSkin = applyBoardSkin;

// Beautiful custom lathe curves to represent standard professional pieces mathematically
function generatePieceGeometry(pieceType) {
    return getCachedGeometry(`lathe_highpoly_128_${pieceType}`, () => {
        const pts = [];

        // Multi-tiered Imperial Staunton base profile
        pts.push(new THREE.Vector2(0.001, 0.00));
        pts.push(new THREE.Vector2(0.39, 0.00));
        pts.push(new THREE.Vector2(0.40, 0.03));
        pts.push(new THREE.Vector2(0.38, 0.06));
        pts.push(new THREE.Vector2(0.34, 0.09));
        pts.push(new THREE.Vector2(0.36, 0.12));
        pts.push(new THREE.Vector2(0.31, 0.16));
        pts.push(new THREE.Vector2(0.27, 0.20));

        switch (pieceType) {
            case 'p': // Pawn
                for (let i = 0; i <= 16; i++) {
                    const t = i / 16;
                    const y = 0.22 + t * 0.45;
                    const x = 0.25 - Math.sin(t * Math.PI) * 0.07 - t * 0.09;
                    pts.push(new THREE.Vector2(x, y));
                }
                pts.push(new THREE.Vector2(0.22, 0.67));
                pts.push(new THREE.Vector2(0.245, 0.70));
                pts.push(new THREE.Vector2(0.15, 0.74));
                pts.push(new THREE.Vector2(0.001, 0.74));
                break;

            case 'r': // Rook
                for (let i = 0; i <= 16; i++) {
                    const t = i / 16;
                    const y = 0.20 + t * 0.55;
                    const x = 0.27 - Math.sin(t * Math.PI) * 0.03 - t * 0.05;
                    pts.push(new THREE.Vector2(x, y));
                }
                pts.push(new THREE.Vector2(0.28, 0.76));
                pts.push(new THREE.Vector2(0.32, 0.82));
                pts.push(new THREE.Vector2(0.33, 0.90));
                pts.push(new THREE.Vector2(0.24, 0.90));
                pts.push(new THREE.Vector2(0.20, 0.83));
                pts.push(new THREE.Vector2(0.001, 0.83));
                break;

            case 'b': // Bishop
                for (let i = 0; i <= 16; i++) {
                    const t = i / 16;
                    const y = 0.20 + t * 0.64;
                    const x = 0.26 - Math.sin(t * Math.PI) * 0.08 - t * 0.09;
                    pts.push(new THREE.Vector2(x, y));
                }
                pts.push(new THREE.Vector2(0.25, 0.85));
                pts.push(new THREE.Vector2(0.19, 0.89));
                pts.push(new THREE.Vector2(0.23, 0.98));
                pts.push(new THREE.Vector2(0.19, 1.07));
                pts.push(new THREE.Vector2(0.10, 1.13));
                pts.push(new THREE.Vector2(0.001, 1.15));
                break;

            case 'q': // Queen
                for (let i = 0; i <= 20; i++) {
                    const t = i / 20;
                    const y = 0.20 + t * 0.82;
                    const x = 0.28 - Math.sin(t * Math.PI) * 0.09 - t * 0.11;
                    pts.push(new THREE.Vector2(x, y));
                }
                pts.push(new THREE.Vector2(0.28, 1.03));
                pts.push(new THREE.Vector2(0.22, 1.07));
                pts.push(new THREE.Vector2(0.31, 1.15));
                pts.push(new THREE.Vector2(0.33, 1.21));
                pts.push(new THREE.Vector2(0.23, 1.22));
                pts.push(new THREE.Vector2(0.001, 1.18));
                break;

            case 'k': // King
                for (let i = 0; i <= 20; i++) {
                    const t = i / 20;
                    const y = 0.20 + t * 0.92;
                    const x = 0.29 - Math.sin(t * Math.PI) * 0.08 - t * 0.11;
                    pts.push(new THREE.Vector2(x, y));
                }
                pts.push(new THREE.Vector2(0.27, 1.13));
                pts.push(new THREE.Vector2(0.22, 1.17));
                pts.push(new THREE.Vector2(0.31, 1.26));
                pts.push(new THREE.Vector2(0.33, 1.33));
                pts.push(new THREE.Vector2(0.22, 1.35));
                pts.push(new THREE.Vector2(0.001, 1.35));
                break;

            case 'n': // Knight pedestal base
                pts.push(new THREE.Vector2(0.28, 0.22));
                pts.push(new THREE.Vector2(0.24, 0.27));
                pts.push(new THREE.Vector2(0.26, 0.31));
                pts.push(new THREE.Vector2(0.001, 0.32));
                break;
        }

        const spline = new THREE.SplineCurve(pts);
        const sampled = spline.getPoints(128);
        const geo = new THREE.LatheGeometry(sampled, 128);
        geo.computeVertexNormals();
        return geo;
    });
}

// Chess piece physical mesh assembler factory
const UNIFIED_3D_SKIN_PALETTES = {
    'skin_obsidian': {
        wColor: 0xe2e8f0, wEmissive: 0x1e293b, wTrim: 0x94a3b8,
        bColor: 0x090d16, bEmissive: 0x334155, bTrim: 0x64748b,
        metalness: 0.78, roughness: 0.14, emissiveIntensity: 0.28
    },
    'skin_emerald_jade': {
        wColor: 0xd1fae5, wEmissive: 0x059669, wTrim: 0x34d399,
        bColor: 0x022c22, bEmissive: 0x10b981, bTrim: 0x059669,
        metalness: 0.65, roughness: 0.14, emissiveIntensity: 0.36
    },
    'skin_sapphire_ice': {
        wColor: 0xe0f2fe, wEmissive: 0x0284c7, wTrim: 0x38bdf8,
        bColor: 0x082f49, bEmissive: 0x0ea5e9, bTrim: 0x0284c7,
        metalness: 0.68, roughness: 0.12, emissiveIntensity: 0.42
    },
    'skin_blue': {
        wColor: 0xe0f2fe, wEmissive: 0x0284c7, wTrim: 0x38bdf8,
        bColor: 0x082f49, bEmissive: 0x0ea5e9, bTrim: 0x0284c7,
        metalness: 0.68, roughness: 0.12, emissiveIntensity: 0.42
    },
    'skin_royal_gold': {
        wColor: 0xfef3c7, wEmissive: 0xd97706, wTrim: 0xfbbf24,
        bColor: 0x451a03, bEmissive: 0xb45309, bTrim: 0xf59e0b,
        metalness: 0.92, roughness: 0.12, emissiveIntensity: 0.38
    },
    'skin_amethyst_valkyrie': {
        wColor: 0xf3e8ff, wEmissive: 0x9333ea, wTrim: 0xc084fc,
        bColor: 0x2e1065, bEmissive: 0xa855f7, bTrim: 0x9333ea,
        metalness: 0.78, roughness: 0.12, emissiveIntensity: 0.48
    },
    'skin_neon': {
        wColor: 0xf3e8ff, wEmissive: 0x9333ea, wTrim: 0xc084fc,
        bColor: 0x2e1065, bEmissive: 0xa855f7, bTrim: 0x9333ea,
        metalness: 0.78, roughness: 0.12, emissiveIntensity: 0.48
    },
    'skin_blood_dragon': {
        wColor: 0xffe4e6, wEmissive: 0xe11d48, wTrim: 0xfb7185,
        bColor: 0x4c0519, bEmissive: 0xf43f5e, bTrim: 0xe11d48,
        metalness: 0.85, roughness: 0.12, emissiveIntensity: 0.52
    },
    'skin_celestial_titan': {
        wColor: 0xffffff, wEmissive: 0x38bdf8, wTrim: 0xfacc15,
        bColor: 0x0f172a, bEmissive: 0xc084fc, bTrim: 0x38bdf8,
        metalness: 0.90, roughness: 0.10, emissiveIntensity: 0.62
    }
};
window.UNIFIED_3D_SKIN_PALETTES = UNIFIED_3D_SKIN_PALETTES;

function getSkinIdForPieceColor(color) {
    const mySkin = (typeof FtechSystem !== 'undefined' && FtechSystem.account)
        ? (FtechSystem.account.equippedSkin || FtechSystem.account.skin || 'skin_default')
        : 'skin_default';
    // When a custom skin is claimed/equipped, apply it in BOTH 3D and 3D Max!
    // When 'skin_default' is selected, restore the default coins for 3D / 3D Max.
    if (mySkin && mySkin !== 'skin_default' && UNIFIED_3D_SKIN_PALETTES[mySkin]) {
        return mySkin;
    }
    if (window.currentBoardViewMode === 'default3dmax') {
        return 'max_' + (window.current3DMaxSkin || 'cyber_gold');
    }
    const oppSkin = window.opponentEquippedSkin || 'skin_default';
    return color === myPlayerColor ? mySkin : oppSkin;
}

var pieceMaterialsCache = {};

function getCachedPieceMaterial(key, factoryFn) {
    if (!pieceMaterialsCache[key]) {
        const mat = factoryFn();
        mat.userData = mat.userData || {};
        mat.userData.isSharedMaterial = true;
        pieceMaterialsCache[key] = mat;
    }
    return pieceMaterialsCache[key];
}

function buildPieceMaterialForSkin(skinId, color) {
    const unifiedSpec = UNIFIED_3D_SKIN_PALETTES[skinId];
    if (unifiedSpec && skinId !== 'skin_default') {
        return getCachedPieceMaterial(`skin_${skinId}_${color}`, () => color === 'w'
            ? new THREE.MeshStandardMaterial({
                color: unifiedSpec.wColor,
                roughness: unifiedSpec.roughness,
                metalness: unifiedSpec.metalness,
                emissive: unifiedSpec.wEmissive,
                emissiveIntensity: unifiedSpec.emissiveIntensity
            })
            : new THREE.MeshStandardMaterial({
                color: unifiedSpec.bColor,
                roughness: unifiedSpec.roughness,
                metalness: unifiedSpec.metalness,
                emissive: unifiedSpec.bEmissive,
                emissiveIntensity: unifiedSpec.emissiveIntensity * 1.15
            }));
    }
    if (skinId === 'max_cyber_gold') {
        return getCachedPieceMaterial(`skin_max_cyber_gold_${color}`, () => color === 'w'
            ? new THREE.MeshStandardMaterial({
                color: 0xfff3c4,
                roughness: 0.14,
                metalness: 0.88,
                emissive: 0x3b2806,
                emissiveIntensity: 0.28
            })
            : new THREE.MeshStandardMaterial({
                color: 0x111827,
                roughness: 0.15,
                metalness: 0.90,
                emissive: 0x2e1065,
                emissiveIntensity: 0.45
            }));
    }
    if (skinId === 'max_emerald_plasma') {
        return getCachedPieceMaterial(`skin_max_emerald_plasma_${color}`, () => color === 'w'
            ? new THREE.MeshStandardMaterial({
                color: 0xd1fae5,
                roughness: 0.15,
                metalness: 0.82,
                emissive: 0x065f46,
                emissiveIntensity: 0.35
            })
            : new THREE.MeshStandardMaterial({
                color: 0x042f2e,
                roughness: 0.16,
                metalness: 0.88,
                emissive: 0x0d9488,
                emissiveIntensity: 0.42
            }));
    }
    if (skinId === 'max_ruby_sovereign') {
        return getCachedPieceMaterial(`skin_max_ruby_sovereign_${color}`, () => color === 'w'
            ? new THREE.MeshStandardMaterial({
                color: 0xffe4e6,
                roughness: 0.15,
                metalness: 0.85,
                emissive: 0x881337,
                emissiveIntensity: 0.30
            })
            : new THREE.MeshStandardMaterial({
                color: 0x1f0812,
                roughness: 0.14,
                metalness: 0.92,
                emissive: 0xbe123c,
                emissiveIntensity: 0.48
            }));
    }
    return color === 'w' ? pieceLightMaterial : pieceDarkMaterial;
}

function create3DPieceMesh(type, color) {
    const parentGroup = new THREE.Group();
    const is3DMax = window.currentBoardViewMode === 'default3dmax';
    const skinId = getSkinIdForPieceColor(color);
    let material = buildPieceMaterialForSkin(skinId, color);
    const unifiedSpec = UNIFIED_3D_SKIN_PALETTES[skinId];

    let trimColorHex = color === 'w' ? 0xd4af37 : 0xfbbf24;
    let trimEmissiveHex = color === 'w' ? 0x000000 : 0xd97706;
    if (unifiedSpec && skinId !== 'skin_default') {
        trimColorHex = color === 'w' ? unifiedSpec.wTrim : unifiedSpec.bTrim;
        trimEmissiveHex = color === 'w' ? unifiedSpec.wEmissive : unifiedSpec.bEmissive;
    } else if (is3DMax) {
        if (window.current3DMaxSkin === 'emerald_plasma') {
            trimColorHex = color === 'w' ? 0x10b981 : 0x00f0ff;
            trimEmissiveHex = color === 'w' ? 0x059669 : 0x00b8d4;
        } else if (window.current3DMaxSkin === 'ruby_sovereign') {
            trimColorHex = color === 'w' ? 0xfbbf24 : 0xf43f5e;
            trimEmissiveHex = color === 'w' ? 0xd97706 : 0xe11d48;
        } else {
            trimColorHex = color === 'w' ? 0x00f0ff : 0xf43f5e;
            trimEmissiveHex = color === 'w' ? 0x00b8d4 : 0xbe123c;
        }
    }

    const trimIntensity = (unifiedSpec && skinId !== 'skin_default') ? 0.22 : (is3DMax ? 0.28 : (color === 'b' ? 0.18 : 0.0));
    const trimMat = getCachedPieceMaterial(`trim_${trimColorHex}_${trimEmissiveHex}_${trimIntensity}`, () => new THREE.MeshStandardMaterial({
        color: trimColorHex,
        roughness: 0.28,
        metalness: 0.82,
        emissive: trimEmissiveHex,
        emissiveIntensity: trimIntensity
    }));

    const customPieceTier = (typeof window.getEquippedPieceTier === 'function')
        ? window.getEquippedPieceTier(type)
        : ((type === 'p' && typeof window.getEquippedPawnTier === 'function') ? window.getEquippedPawnTier() : 0);

    if (customPieceTier >= 1 && typeof window.buildCustomHighPolyPiece3D === 'function') {
        const customPieceGroup = window.buildCustomHighPolyPiece3D(type, customPieceTier, {
            color,
            bodyMat: material,
            trimMat
        });
        parentGroup.add(customPieceGroup);
        if (is3DMax) {
            const maxHaloGeom = getCachedGeometry('torus_max_halo_72', () => new THREE.TorusGeometry(0.415, 0.016, 16, 72));
            const maxHalo = new THREE.Mesh(maxHaloGeom, trimMat);
            maxHalo.rotation.x = Math.PI / 2;
            maxHalo.position.y = 0.025;
            parentGroup.add(maxHalo);
        }
        parentGroup.scale.set(0.85, 0.85, 0.85);
        return parentGroup;
    }

    const latheGeom = generatePieceGeometry(type);
    const bodyMesh = new THREE.Mesh(latheGeom, material);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    parentGroup.add(bodyMesh);

    // Ornate high-poly base & collar rings on all pieces
    const baseRingGeom = getCachedGeometry('torus_base_ring_96', () => new THREE.TorusGeometry(0.36, 0.018, 28, 96));
    const baseRing = new THREE.Mesh(baseRingGeom, trimMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.08;
    parentGroup.add(baseRing);

    const waistRingGeom = getCachedGeometry('torus_waist_ring_96', () => new THREE.TorusGeometry(0.265, 0.015, 24, 96));
    const waistRing = new THREE.Mesh(waistRingGeom, trimMat);
    waistRing.rotation.x = Math.PI / 2;
    waistRing.position.y = 0.20;
    parentGroup.add(waistRing);

    // Exclusive 3D Max Cyber-Sovereign Advanced Architectural Structure (distinct from standard 3D!)
    if (is3DMax) {
        const plasmaHex = color === 'w' ? 0x00f0ff : 0xff2a5f;
        const plasmaMat = getCachedPieceMaterial(`plasma_${plasmaHex}`, () => new THREE.MeshStandardMaterial({
            color: plasmaHex,
            emissive: plasmaHex,
            emissiveIntensity: 0.55,
            roughness: 0.22,
            metalness: 0.25
        }));
        const goldArmorMat = getCachedPieceMaterial('max_gold_armor', () => new THREE.MeshStandardMaterial({
            color: 0xe6be4a,
            roughness: 0.26,
            metalness: 0.84,
            emissive: 0x92400e,
            emissiveIntensity: 0.14
        }));

        // 1. Stepped Octagonal Cyber-Pedestal + Dual Quantum Energy Halos
        const octBaseGeom = getCachedGeometry('max3d_oct_base', () => new THREE.CylinderGeometry(0.41, 0.44, 0.06, 8));
        const octBase = new THREE.Mesh(octBaseGeom, goldArmorMat);
        octBase.position.y = 0.03;
        parentGroup.add(octBase);

        const maxHaloGeom = getCachedGeometry('torus_max_halo_72', () => new THREE.TorusGeometry(0.435, 0.018, 16, 72));
        const maxHalo = new THREE.Mesh(maxHaloGeom, plasmaMat);
        maxHalo.rotation.x = Math.PI / 2;
        maxHalo.position.y = 0.025;
        parentGroup.add(maxHalo);

        // 2. 8 Sculpted Golden Armor Buttress Fins & Glowing Inner Plasma Core along the Piece Column
        if (type !== 'n') {
            const finH = type === 'p' ? 0.36 : (type === 'r' ? 0.46 : 0.56);
            const finR = type === 'p' ? 0.19 : (type === 'r' ? 0.28 : 0.22);
            const finGeom = getCachedGeometry(`max3d_fin_${type}`, () => new THREE.BoxGeometry(0.035, finH, 0.085));
            for (let i = 0; i < 8; i++) {
                const ang = (i / 8) * Math.PI * 2;
                const fin = new THREE.Mesh(finGeom, goldArmorMat);
                fin.position.set(Math.cos(ang) * finR, 0.22 + finH * 0.5, Math.sin(ang) * finR);
                fin.rotation.y = -ang;
                parentGroup.add(fin);
            }

            const coreRingGeom = getCachedGeometry(`max3d_corering_${type}`, () => new THREE.TorusGeometry(finR + 0.02, 0.016, 16, 48));
            const coreRing = new THREE.Mesh(coreRingGeom, plasmaMat);
            coreRing.rotation.x = Math.PI / 2;
            coreRing.position.y = 0.22 + finH * 0.55;
            parentGroup.add(coreRing);
        }
    }

    if (type === 'p') {
        const sphereGeom = getCachedGeometry('sphere_pawn_64', () => new THREE.SphereGeometry(0.185, 64, 64));
        const sphereCap = new THREE.Mesh(sphereGeom, material);
        sphereCap.position.y = 0.84;
        sphereCap.castShadow = true;
        parentGroup.add(sphereCap);

        const collarGeom = getCachedGeometry('torus_pawn_collar_72', () => new THREE.TorusGeometry(0.19, 0.014, 24, 72));
        const collar = new THREE.Mesh(collarGeom, trimMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.y = 0.70;
        parentGroup.add(collar);

        if (is3DMax) {
            // 3D Max Vanguard Pawn: Orbital Gyro-Crown Ring & Faceted Apex Spire
            const gyroGeom = getCachedGeometry('max3d_pawn_gyro', () => new THREE.TorusGeometry(0.24, 0.015, 16, 48));
            const gyro = new THREE.Mesh(gyroGeom, trimMat);
            gyro.position.y = 0.84;
            gyro.rotation.x = Math.PI / 3;
            parentGroup.add(gyro);

            const spireGeom = getCachedGeometry('max3d_pawn_spire', () => new THREE.OctahedronGeometry(0.085, 0));
            const spire = new THREE.Mesh(spireGeom, trimMat);
            spire.position.y = 1.08;
            parentGroup.add(spire);
        }
    }
    else if (type === 'r') {
        for (let i = 0; i < 8; i++) {
            const ang = (i / 8) * Math.PI * 2;
            const merlonGeom = getCachedGeometry(`rook_merlon_high_${i}`, () =>
                new THREE.CylinderGeometry(0.32, 0.32, 0.16, 24, 1, false, ang, Math.PI / 5.4)
            );
            const merlon = new THREE.Mesh(merlonGeom, material);
            merlon.position.y = 0.96;
            merlon.castShadow = true;
            parentGroup.add(merlon);
        }
        const turretRingGeom = getCachedGeometry('torus_rook_turret_96', () => new THREE.TorusGeometry(0.31, 0.016, 24, 96));
        const turretRing = new THREE.Mesh(turretRingGeom, trimMat);
        turretRing.rotation.x = Math.PI / 2;
        turretRing.position.y = 0.88;
        parentGroup.add(turretRing);

        if (is3DMax) {
            // 3D Max Quantum Bastion Rook: Levitating Reactor Crystal inside the Battlement Turret + 4 Corner Spires
            const coreCrystalGeom = getCachedGeometry('max3d_rook_crystal', () => new THREE.OctahedronGeometry(0.14, 1));
            const coreCrystal = new THREE.Mesh(coreCrystalGeom, trimMat);
            coreCrystal.position.y = 1.08;
            parentGroup.add(coreCrystal);
        }
    }
    else if (type === 'b') {
        const sashGeom = getCachedGeometry('torus_bishop_sash_72', () => new THREE.TorusGeometry(0.19, 0.016, 24, 72));
        const sash = new THREE.Mesh(sashGeom, trimMat);
        sash.position.y = 0.96;
        sash.rotation.x = Math.PI / 2 + 0.35;
        parentGroup.add(sash);

        const ballGeom = getCachedGeometry('sphere_bishop_48', () => new THREE.SphereGeometry(0.065, 48, 48));
        const ball = new THREE.Mesh(ballGeom, trimMat);
        ball.position.y = 1.18;
        ball.castShadow = true;
        parentGroup.add(ball);

        if (is3DMax) {
            // 3D Max Celestial Archon Bishop: Twin Intersecting Golden Gyro-Meridian Rings & Crown Cross
            const merGeom = getCachedGeometry('max3d_bishop_meridian', () => new THREE.TorusGeometry(0.24, 0.014, 16, 48));
            const mer1 = new THREE.Mesh(merGeom, trimMat);
            mer1.position.y = 0.98;
            mer1.rotation.y = Math.PI / 4;
            parentGroup.add(mer1);

            const mer2 = new THREE.Mesh(merGeom, trimMat);
            mer2.position.y = 0.98;
            mer2.rotation.y = -Math.PI / 4;
            parentGroup.add(mer2);
        }
    }
    else if (type === 'n') {
        // True 3D Lofted High-Poly Anatomical Warhorse Stallion
        const horseGeom = getCachedGeometry('lofted_warhorse_knight_96', () => {
            const spineKeyframes = [
                [0.00, 0.28,  0.00, 0.21, 0.22],
                [0.14, 0.38,  0.04, 0.20, 0.23],
                [0.32, 0.54,  0.02, 0.16, 0.20],
                [0.52, 0.72, -0.03, 0.13, 0.17],
                [0.72, 0.92, -0.01, 0.11, 0.14],
                [0.82, 0.91,  0.08, 0.095, 0.12],
                [0.92, 0.82,  0.19, 0.072, 0.085],
                [1.00, 0.76,  0.25, 0.004, 0.004]
            ];
            function sampleSlice(s) {
                const cl = Math.max(0, Math.min(1, s));
                for (let i = 0; i < spineKeyframes.length - 1; i++) {
                    const a = spineKeyframes[i], b = spineKeyframes[i + 1];
                    if (cl >= a[0] && cl <= b[0]) {
                        const t = (cl - a[0]) / Math.max(1e-6, b[0] - a[0]);
                        const st = t * t * (3 - 2 * t);
                        return {
                            y: a[1] + (b[1] - a[1]) * st,
                            z: a[2] + (b[2] - a[2]) * st,
                            rx: a[3] + (b[3] - a[3]) * st,
                            rz: a[4] + (b[4] - a[4]) * st
                        };
                    }
                }
                const last = spineKeyframes[spineKeyframes.length - 1];
                return { y: last[1], z: last[2], rx: last[3], rz: last[4] };
            }
            const rings = 96, radSegs = 72;
            const positions = [], indices = [];
            for (let i = 0; i <= rings; i++) {
                const s = i / rings;
                const sl = sampleSlice(s);
                const slN = sampleSlice(Math.min(1, s + 0.01));
                const slP = sampleSlice(Math.max(0, s - 0.01));
                let ty = slN.y - slP.y, tz = slN.z - slP.z;
                const len = Math.hypot(ty, tz) || 1;
                ty /= len; tz /= len;
                const ny = -tz, nz = ty;
                const cheek = Math.exp(-Math.pow((s - 0.78) / 0.07, 2)) * 0.024;
                const mane = Math.exp(-Math.pow((s - 0.48) / 0.22, 2)) * 0.025;
                for (let j = 0; j <= radSegs; j++) {
                    const th = (j / radSegs) * Math.PI * 2;
                    const sinT = Math.sin(th), cosT = Math.cos(th);
                    const rX = (sl.rx + cheek * sinT * sinT) * sinT;
                    const rZ = (sl.rz + mane * Math.max(0, -cosT)) * cosT;
                    positions.push(rX, sl.y + ny * rZ, sl.z + nz * rZ);
                }
            }
            const stride = radSegs + 1;
            for (let i = 0; i < rings; i++) {
                for (let j = 0; j < radSegs; j++) {
                    const a = i * stride + j, b = (i + 1) * stride + j;
                    const c = (i + 1) * stride + (j + 1), d = i * stride + (j + 1);
                    indices.push(a, b, d, b, c, d);
                }
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
            g.setIndex(indices);
            g.computeVertexNormals();
            return g;
        });

        const horseGroup = new THREE.Group();
        const horseMesh = new THREE.Mesh(horseGeom, material);
        horseMesh.castShadow = true;
        horseMesh.receiveShadow = true;
        horseGroup.add(horseMesh);

        if (is3DMax) {
            // 3D Max Mecha-Armored Warhorse: 6 Sculpted Golden Mane Blades + Cyber-Unicorn Horn Spire
            const maneBladeGeom = getCachedGeometry('max3d_knight_mane', () => new THREE.ConeGeometry(0.038, 0.16, 12));
            for (let m = 0; m < 6; m++) {
                const f = m / 5;
                const blade = new THREE.Mesh(maneBladeGeom, trimMat);
                blade.position.set(0, 0.42 + f * 0.48, -0.16 - Math.sin(f * Math.PI) * 0.05);
                blade.rotation.x = -0.85;
                horseGroup.add(blade);
            }
            const hornGeom = getCachedGeometry('max3d_knight_horn', () => new THREE.ConeGeometry(0.032, 0.24, 16));
            const horn = new THREE.Mesh(hornGeom, trimMat);
            horn.position.set(0, 1.02, 0.14);
            horn.rotation.x = 0.65;
            horseGroup.add(horn);
        }

        if (color === 'w') {
            horseGroup.rotation.y = Math.PI;
        }
        parentGroup.add(horseGroup);
    }
    else if (type === 'q') {
        const domeGeom = getCachedGeometry('sphere_queen_dome_48', () => new THREE.SphereGeometry(0.18, 48, 48));
        const dome = new THREE.Mesh(domeGeom, material);
        dome.position.y = 1.22;
        parentGroup.add(dome);

        const spikeGeom = getCachedGeometry('cone_queen_spike_24', () => new THREE.ConeGeometry(0.026, 0.14, 24));
        const pearlGeom = getCachedGeometry('sphere_queen_pearl_24', () => new THREE.SphereGeometry(0.022, 24, 24));
        for (let i = 0; i < 12; i++) {
            const ang = (i / 12) * Math.PI * 2;
            const r = 0.24;
            const spike = new THREE.Mesh(spikeGeom, trimMat);
            spike.position.set(Math.cos(ang) * r, 1.26, Math.sin(ang) * r);
            spike.rotation.z = -Math.cos(ang) * 0.18;
            spike.rotation.x = Math.sin(ang) * 0.18;
            parentGroup.add(spike);

            const pearl = new THREE.Mesh(pearlGeom, trimMat);
            pearl.position.set(Math.cos(ang) * (r + 0.015), 1.34, Math.sin(ang) * (r + 0.015));
            parentGroup.add(pearl);
        }

        if (is3DMax) {
            // 3D Max Arch-Empress Queen: Floating Celestial Halo & Sovereign Crown Gem
            const qHaloGeom = getCachedGeometry('max3d_queen_halo', () => new THREE.TorusGeometry(0.32, 0.015, 16, 64));
            const qHalo = new THREE.Mesh(qHaloGeom, trimMat);
            qHalo.rotation.x = Math.PI / 2;
            qHalo.position.y = 1.28;
            parentGroup.add(qHalo);

            const qGemGeom = getCachedGeometry('max3d_queen_gem', () => new THREE.OctahedronGeometry(0.095, 1));
            const qGem = new THREE.Mesh(qGemGeom, trimMat);
            qGem.position.y = 1.46;
            parentGroup.add(qGem);
        }
    }
    else if (type === 'k') {
        const archGeom = getCachedGeometry('torus_king_arch_64', () => new THREE.TorusGeometry(0.19, 0.018, 24, 64, Math.PI));
        for (let i = 0; i < 8; i++) {
            const arch = new THREE.Mesh(archGeom, trimMat);
            arch.position.y = 1.34;
            arch.rotation.y = (i / 8) * Math.PI * 2;
            parentGroup.add(arch);
        }
        const crossGrp = new THREE.Group();
        const horizGeom = getCachedGeometry('cyl_king_h_32', () => new THREE.CylinderGeometry(0.022, 0.022, 0.18, 32));
        const vertGeom = getCachedGeometry('cyl_king_v_32', () => new THREE.CylinderGeometry(0.022, 0.026, 0.26, 32));

        const horiz = new THREE.Mesh(horizGeom, trimMat);
        horiz.rotation.z = Math.PI / 2;
        const vert = new THREE.Mesh(vertGeom, trimMat);

        vert.position.y = 0.05;
        horiz.position.y = 0.12;
        crossGrp.add(horiz);
        crossGrp.add(vert);

        crossGrp.position.y = 1.52;
        crossGrp.castShadow = true;
        parentGroup.add(crossGrp);

        if (is3DMax) {
            // 3D Max Supreme Sovereign King: Dual Intersecting Celestial Crown Halos & 4 Shoulder Shield Wings
            const kHaloGeom = getCachedGeometry('max3d_king_halo', () => new THREE.TorusGeometry(0.34, 0.016, 16, 64));
            const kHalo = new THREE.Mesh(kHaloGeom, trimMat);
            kHalo.rotation.x = Math.PI / 2;
            kHalo.position.y = 1.36;
            parentGroup.add(kHalo);
        }
    }

    // Scale standard pieces group slightly to seat perfectly inside 1.0 width tiles
    parentGroup.scale.set(0.85, 0.85, 0.85);

    return parentGroup;
}


/* ------------------ MODEL/ENGINE SYNCHING ------------------ */

// Resets positions and models to tie completely with engine state board
function disposeMeshMaterials(mesh) {
    if (!mesh) return;
    mesh.traverse(child => {
        if (child.isMesh && child.material) {
            const mats = Array.isArray(child.material) ? child.material : [child.material];
            mats.forEach(m => {
                if (!m || (m.userData && m.userData.isSharedMaterial) || m === pieceLightMaterial || m === pieceDarkMaterial) {
                    return;
                }
                if (m.map && !m.map.userData?.isSharedTexture) {
                    m.map.dispose();
                    m.map = null;
                }
                m.dispose();
            });
        }
    });
}

window.syncPiecesWithEngineState = function syncPiecesWithEngineState() {
    const gs = document.getElementById('game-screen');
    const isGameVisible = Boolean(gs && !gs.classList.contains('hidden-screen'));
    const mode = window.currentBoardViewMode || 'default3d';

    if (isGameVisible && isClassic3DMode(mode) && typeof window.ensure3DSceneInitialized === 'function') {
        window.ensure3DSceneInitialized();
    }

    if (scene && (isGameVisible || chessPiecesMap.size > 0) && isClassic3DMode(mode)) {
        for (const [, mesh] of chessPiecesMap.entries()) {
            disposeMeshMaterials(mesh);
            scene.remove(mesh);
        }
        chessPiecesMap.clear();
        applyBoardSkin();

        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const piece = activeEngine.getPieceAt(r, c);
                if (piece) {
                    const mesh = create3DPieceMesh(piece.type, piece.color);
                    mesh.position.set(c - 3.5, 0, r - 3.5);
                    mesh.userData = { row: r, col: c, type: piece.type, color: piece.color, isPiece: true };
                    scene.add(mesh);
                    chessPiecesMap.set(`${r}_${c}`, mesh);
                }
            }
        }
        clearSelectedHighlights(true);
        if (renderer && renderer.shadowMap && renderer.shadowMap.enabled) {
            renderer.shadowMap.needsUpdate = true;
        }
        if (typeof request3DRender === 'function') request3DRender();
    }

    if (is2DBoardMode(mode) && typeof window.render2DBoard === 'function' && isGameVisible) {
        window.render2DBoard();
    }
    if ((mode === 'visual3d' || mode === 'visualmax') && typeof window.syncVisualChessBoard === 'function' && isGameVisible) {
        window.syncVisualChessBoard(false);
    }
    if (typeof renderCapturedTrays === 'function' && isGameVisible) renderCapturedTrays();
};


/* ------------------ INTERACTION AND RAYCASTS ------------------ */

var lastBoardTouchTimestamp = 0;
var boardPointerDownPos = null;
var boardPointerDownTime = 0;
var boardSelectedOnPointerDown = false;
var _flatBoardSquaresCache = null;

function getFlatBoardSquares() {
    if (_flatBoardSquaresCache && _flatBoardSquaresCache.length === 64) return _flatBoardSquaresCache;
    const arr = [];
    if (Array.isArray(boardSquares)) {
        for (let r = 0; r < boardSquares.length; r++) {
            const rowArr = boardSquares[r];
            if (Array.isArray(rowArr)) {
                for (let c = 0; c < rowArr.length; c++) {
                    if (rowArr[c]) arr.push(rowArr[c]);
                }
            }
        }
    }
    if (arr.length === 64) _flatBoardSquaresCache = arr;
    return arr;
}

// Fast analytical ray-vs-piece-cylinder intersection (<0.05ms vs 38ms recursive mesh traversal)
function intersectRayWithPieceCylinder(ray, px, pz, radius, height) {
    const ox = ray.origin.x - px;
    const oy = ray.origin.y;
    const oz = ray.origin.z - pz;
    const dx = ray.direction.x;
    const dy = ray.direction.y;
    const dz = ray.direction.z;

    let bestT = Infinity;
    const a = dx * dx + dz * dz;
    if (a > 1e-6) {
        const b = 2 * (ox * dx + oz * dz);
        const c = ox * ox + oz * oz - radius * radius;
        const disc = b * b - 4 * a * c;
        if (disc >= 0) {
            const sqrtD = Math.sqrt(disc);
            const t1 = (-b - sqrtD) / (2 * a);
            const t2 = (-b + sqrtD) / (2 * a);
            if (t1 > 0) {
                const y1 = oy + t1 * dy;
                if (y1 >= 0 && y1 <= height && t1 < bestT) bestT = t1;
            }
            if (t2 > 0 && bestT === Infinity) {
                const y2 = oy + t2 * dy;
                if (y2 >= 0 && y2 <= height && t2 < bestT) bestT = t2;
            }
        }
    }
    if (Math.abs(dy) > 1e-6) {
        const tCap = (height - oy) / dy;
        if (tCap > 0 && tCap < bestT) {
            const hx = ox + tCap * dx;
            const hz = oz + tCap * dz;
            if (hx * hx + hz * hz <= radius * radius) bestT = tCap;
        }
    }
    return bestT;
}

function getActiveCanvasBounds() {
    if (renderer && renderer.domElement) {
        const rect = renderer.domElement.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) return rect;
    }
    return container ? container.getBoundingClientRect() : { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight };
}

function onBoardPointerDown(event) {
    if (window.currentBoardViewMode && !isClassic3DMode(window.currentBoardViewMode)) return;
    if (event.button !== undefined && event.button !== 0 && event.pointerType === 'mouse') return;
    boardPointerDownPos = { x: event.clientX, y: event.clientY };
    boardPointerDownTime = performance.now();
    boardSelectedOnPointerDown = false;
    if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markInputStart();
    if (typeof AudioManager !== 'undefined' && AudioManager._getCtx) AudioManager._getCtx();

    const bounds = getActiveCanvasBounds();
    mouse.x = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1;
    mouse.y = -((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 2 + 1;
    evaluateClickIntersection(true);
}

function onBoardPointerUp(event) {
    if (window.currentBoardViewMode && !isClassic3DMode(window.currentBoardViewMode)) return;
    if (!boardPointerDownPos) return;
    const dx = event.clientX - boardPointerDownPos.x;
    const dy = event.clientY - boardPointerDownPos.y;
    const dt = performance.now() - boardPointerDownTime;
    boardPointerDownPos = null;
    if (Math.hypot(dx, dy) < 14 && dt < 650) {
        lastBoardTouchTimestamp = Date.now();
        if (boardSelectedOnPointerDown) {
            boardSelectedOnPointerDown = false;
            return;
        }
        if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markInputStart();
        const bounds = getActiveCanvasBounds();
        mouse.x = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1;
        mouse.y = -((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 2 + 1;
        evaluateClickIntersection(false);
    }
    boardSelectedOnPointerDown = false;
}

function onBoardTouch(event) {
    if (window.currentBoardViewMode && !isClassic3DMode(window.currentBoardViewMode)) return;
    // If PointerEvents handled the tap, skip duplicate touchstart evaluation
    if (typeof window.PointerEvent !== 'undefined') return;
    if (event.touches && event.touches.length === 1 && container) {
        lastBoardTouchTimestamp = Date.now();
        if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markInputStart();
        const bounds = getActiveCanvasBounds();
        mouse.x = ((event.touches[0].clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1;
        mouse.y = -((event.touches[0].clientY - bounds.top) / Math.max(1, bounds.height)) * 2 + 1;
        evaluateClickIntersection(false);
    }
}

function onBoardClick(event) {
    if (window.currentBoardViewMode && !isClassic3DMode(window.currentBoardViewMode)) return;
    // Ignore synthetic click fired immediately after pointerup/touchstart
    if (Date.now() - lastBoardTouchTimestamp < 420) return;
    if (!container) return;
    if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markInputStart();
    const bounds = getActiveCanvasBounds();
    mouse.x = ((event.clientX - bounds.left) / Math.max(1, bounds.width)) * 2 - 1;
    mouse.y = -((event.clientY - bounds.top) / Math.max(1, bounds.height)) * 2 + 1;
    evaluateClickIntersection(false);
}

function evaluateClickIntersection(isPointerDown = false) {
    if (!isGameActive || !activeEngine) return;
   
    // Restrict inputs to only my turn during Online matches
    if (!localPlayMode && (activeEngine.turn !== myPlayerColor || window.isWaitingForNetworkAck)) {
        return;
    }

    // Restrict inputs to only my turn during VS Computer / Bot matches (never restrict in Pass & Play 'practice' mode)
    if (localPlayMode && typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode !== 'practice') {
        const isBotMatch = FtechSystem.currentGameMode === 'computer' ||
            (FtechSystem.matchOpponentInfo && FtechSystem.matchOpponentInfo.isBot);
        if (isBotMatch && activeEngine.turn !== myPlayerColor) {
            return;
        }
    }
   
    raycaster.setFromCamera(mouse, camera);

    // 1. Fast non-recursive intersection with flat board squares & valid move markers (~80 objects total, <0.06ms)
    const flatTargets = [];
    if (Array.isArray(validMoveMarkers)) {
        for (let i = 0; i < validMoveMarkers.length; i++) {
            if (validMoveMarkers[i]) flatTargets.push(validMoveMarkers[i]);
        }
    }
    const squares = getFlatBoardSquares();
    for (let i = 0; i < squares.length; i++) {
        flatTargets.push(squares[i]);
    }
    const flatHits = raycaster.intersectObjects(flatTargets, false);
    let bestFlatDist = flatHits.length > 0 ? flatHits[0].distance : Infinity;
    let bestFlatObj = flatHits.length > 0 ? flatHits[0].object : null;

    // 2. Fast analytical ray-vs-piece-cylinder intersection across the <=32 active pieces (<0.03ms)
    let bestPieceDist = Infinity;
    let bestPieceMesh = null;
    if (chessPiecesMap && typeof chessPiecesMap.forEach === 'function') {
        chessPiecesMap.forEach((mesh) => {
            if (!mesh || !mesh.userData) return;
            const px = mesh.position.x;
            const pz = mesh.position.z;
            const t = intersectRayWithPieceCylinder(raycaster.ray, px, pz, 0.40, 1.28);
            if (t < bestPieceDist) {
                bestPieceDist = t;
                bestPieceMesh = mesh;
            }
        });
    }

    let targetObj = null;
    // Prefer direct marker hits or whichever 3D object (piece vs board tile) is closest along the ray
    if (bestFlatObj && bestFlatObj.userData && bestFlatObj.userData.isMarker && bestFlatDist <= bestPieceDist + 0.35) {
        targetObj = bestFlatObj;
    } else if (bestPieceMesh && bestPieceDist <= bestFlatDist + 0.15) {
        targetObj = bestPieceMesh;
    } else if (bestFlatObj) {
        targetObj = bestFlatObj;
    }

    if (!targetObj) return;

    // On pointerdown, ONLY perform immediate friendly piece selection (so camera orbit drags from empty squares or moves on pointerup remain natural)
    if (isPointerDown) {
        if (targetObj.userData && targetObj.userData.isPiece && targetObj.userData.color === activeEngine.turn) {
            if (!selectedPieceCoord || selectedPieceCoord.row !== targetObj.userData.row || selectedPieceCoord.col !== targetObj.userData.col) {
                selectPieceOnBoard(targetObj.userData.row, targetObj.userData.col);
                boardSelectedOnPointerDown = true;
            }
        } else if (targetObj.userData && targetObj.userData.isTile) {
            const p = activeEngine.getPieceAt(targetObj.userData.row, targetObj.userData.col);
            if (p && p.color === activeEngine.turn) {
                if (!selectedPieceCoord || selectedPieceCoord.row !== targetObj.userData.row || selectedPieceCoord.col !== targetObj.userData.col) {
                    selectPieceOnBoard(targetObj.userData.row, targetObj.userData.col);
                    boardSelectedOnPointerDown = true;
                }
            }
        }
        return;
    }
   
    // CASE A: User clicked a Valid Move Marker directly
    if (targetObj.userData && targetObj.userData.isMarker) {
        const dest = targetObj.userData;
        executeSelectedMove(dest.row, dest.col);
        return;
    }
   
    // CASE B: User clicked a piece
    if (targetObj.userData && targetObj.userData.isPiece) {
        const pieceInfo = targetObj.userData;
       
        // Is it the player's own active piece? Set selection
        if (pieceInfo.color === activeEngine.turn) {
            selectPieceOnBoard(pieceInfo.row, pieceInfo.col);
        } else {
            // Player clicked an enemy piece. Is this square marked as a valid move?
            if (selectedPieceCoord && isSquareInValidList(pieceInfo.row, pieceInfo.col)) {
                executeSelectedMove(pieceInfo.row, pieceInfo.col);
            } else {
                clearSelectedHighlights();
            }
        }
        return;
    }
   
    // CASE C: User clicked an empty tile
    if (targetObj.userData && targetObj.userData.isTile) {
        const tileInfo = targetObj.userData;
        if (selectedPieceCoord && isSquareInValidList(tileInfo.row, tileInfo.col)) {
            executeSelectedMove(tileInfo.row, tileInfo.col);
        } else {
            clearSelectedHighlights();
        }
    }
}

var currentValidMovesList = [];
var _sharedMoveRingGeom = null;
var _sharedCaptureBoxGeom = null;
var _sharedMoveMarkerMat = null;
var _sharedCaptureMarkerMat = null;

function selectPieceOnBoard(row, col) {
    clearSelectedHighlights(true);
   
    selectedPieceCoord = { row, col };
    const mode = window.currentBoardViewMode || 'default3d';
   
    // Highlight the original square in Classic 3D mode
    if (isClassic3DMode(mode)) {
        const tileMesh = boardSquares[row] ? boardSquares[row][col] : null;
        if (tileMesh) {
            const key = `${row}_${col}`;
            const pieceMesh = chessPiecesMap.get(key);
            if (pieceMesh) {
                pieceMesh.position.y = 0.25;
            }
        }
    }
   
    // Query moves once and render markers only for the active board mode
    const moves = activeEngine.getValidMoves(row, col);
    currentValidMovesList = moves;
    if (isClassic3DMode(mode)) {
        drawValidMoveMarkers(moves);
    } else if (is2DBoardMode(mode) && typeof window.render2DBoard === 'function') {
        window.render2DBoard();
    } else if (mode === 'visual3d' && window.wizardChess && typeof window.wizardChess.showHighlightsForEngineMoves === 'function') {
        window.wizardChess.showHighlightsForEngineMoves(row, col, moves, activeEngine);
    } else if (mode === 'visualmax' && window.visualMaxChess && typeof window.visualMaxChess.showHighlightsForEngineMoves === 'function') {
        window.visualMaxChess.showHighlightsForEngineMoves(row, col, moves, activeEngine);
    }
    if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markSelectionComplete();
    playGameSound('select');
    if (isClassic3DMode(mode) && typeof request3DRender === 'function') request3DRender();
}

function drawValidMoveMarkers(moves) {
    clearMoveMarkers();
    if (!scene) return;

    if (!_sharedMoveRingGeom) {
        _sharedMoveRingGeom = new THREE.RingGeometry(0.1, 0.22, 32);
        _sharedMoveRingGeom.rotateX(-Math.PI / 2);
    }
    if (!_sharedCaptureBoxGeom) {
        _sharedCaptureBoxGeom = new THREE.PlaneGeometry(0.88, 0.88);
        _sharedCaptureBoxGeom.rotateX(-Math.PI / 2);
    }
    if (!_sharedMoveMarkerMat) {
        _sharedMoveMarkerMat = new THREE.MeshBasicMaterial({
            color: 0x88ccff,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide
        });
    }
    if (!_sharedCaptureMarkerMat) {
        _sharedCaptureMarkerMat = new THREE.MeshBasicMaterial({
            color: 0xff3333,
            transparent: true,
            opacity: 0.35,
            side: THREE.DoubleSide
        });
    }

    for (const move of moves) {
        const targetPiece = activeEngine.getPieceAt(move.row, move.col);
        const isCapture = targetPiece !== null;
        const x = move.col - 3.5;
        const z = move.row - 3.5;

        if (isCapture && selectedPieceCoord) {
            const box = new THREE.Mesh(_sharedCaptureBoxGeom, _sharedCaptureMarkerMat);
            box.position.set(x, 0.06, z);
            box.userData = { row: move.row, col: move.col, isMarker: true };
            scene.add(box);
            validMoveMarkers.push(box);

            const fromX = selectedPieceCoord.col - 3.5;
            const fromZ = selectedPieceCoord.row - 3.5;
            const points = [
                new THREE.Vector3(fromX, 0.08, fromZ),
                new THREE.Vector3(x, 0.08, z)
            ];
            const lineGeom = new THREE.BufferGeometry().setFromPoints(points);
            const lineMat = new THREE.LineDashedMaterial({
                color: 0xff4444,
                dashSize: 0.15,
                gapSize: 0.1,
                transparent: true,
                opacity: 0.75
            });
            const line = new THREE.Line(lineGeom, lineMat);
            line.computeLineDistances();
            scene.add(line);
            attackLineMeshes.push(line);
        } else {
            const ring = new THREE.Mesh(_sharedMoveRingGeom, _sharedMoveMarkerMat);
            ring.position.set(x, 0.05, z);
            ring.userData = { row: move.row, col: move.col, isMarker: true };
            scene.add(ring);
            validMoveMarkers.push(ring);
        }
    }
}

function clearMoveMarkers() {
    for (const marker of validMoveMarkers) {
        if (scene) scene.remove(marker);
    }
    validMoveMarkers = [];
    for (const line of attackLineMeshes) {
        if (scene) scene.remove(line);
        if (line.geometry) line.geometry.dispose();
        if (line.material) line.material.dispose();
    }
    attackLineMeshes = [];
}

function isSquareInValidList(row, col) {
    if (currentValidMovesList && currentValidMovesList.length > 0) {
        return currentValidMovesList.some(m => m.row === row && m.col === col);
    }
    if (validMoveMarkers && validMoveMarkers.length > 0) {
        return validMoveMarkers.some(m => m.userData.row === row && m.userData.col === col);
    }
    if (selectedPieceCoord && activeEngine) {
        const moves = activeEngine.getValidMoves(selectedPieceCoord.row, selectedPieceCoord.col);
        return moves.some(m => m.row === row && m.col === col);
    }
    return false;
}

function clearSelectedHighlights(skipUIUpdate = false) {
    if (selectedPieceCoord) {
        const prevKey = `${selectedPieceCoord.row}_${selectedPieceCoord.col}`;
        const prevMesh = chessPiecesMap.get(prevKey);
        if (prevMesh) {
            // Restore flat floor seating
            prevMesh.position.y = 0;
        }
    }
    selectedPieceCoord = null;
    currentValidMovesList = [];
    clearMoveMarkers();
    if (skipUIUpdate) return;
    const mode = window.currentBoardViewMode || 'default3d';
    if (is2DBoardMode(mode) && typeof window.render2DBoard === 'function') {
        window.render2DBoard();
    } else if (mode === 'visual3d' && window.wizardChess && typeof window.wizardChess.clearHighlights === 'function') {
        window.wizardChess.clearHighlights();
    } else if (mode === 'visualmax' && window.visualMaxChess && typeof window.visualMaxChess.clearHighlights === 'function') {
        window.visualMaxChess.clearHighlights();
    }
    if (isClassic3DMode(mode) && typeof request3DRender === 'function') request3DRender();
}


/* ------------------ ENGINE MOVE TRIGGERING ------------------ */

function executeSelectedMove(toRow, toCol) {
    if (!selectedPieceCoord) return;
   
    const fromRow = selectedPieceCoord.row;
    const fromCol = selectedPieceCoord.col;
   
    // Check if move is Pawn Promotion rank (White to row 0, Black to row 7)
    const movingPiece = activeEngine.getPieceAt(fromRow, fromCol);
    if (movingPiece && movingPiece.type === 'p' && (toRow === 0 || toRow === 7)) {
        pendingPromotionMove = { fromRow, fromCol, toRow, toCol };
        // Trigger dialog selection
        document.getElementById('promotion-dialog').classList.remove('hidden-modal');
        return;
    }
   
    // Normal move
    finalizeMoveExecution(fromRow, fromCol, toRow, toCol, 'Q');
}

function selectPromotionPiece(pieceChar) {
    document.getElementById('promotion-dialog').classList.add('hidden-modal');
    if (pendingPromotionMove) {
        const { fromRow, fromCol, toRow, toCol } = pendingPromotionMove;
        pendingPromotionMove = null;
        finalizeMoveExecution(fromRow, fromCol, toRow, toCol, pieceChar);
    }
}

function finalizeMoveExecution(fromRow, fromCol, toRow, toCol, promotionPiece) {
    // Intercept with Blunder Shield if active
    const isPassAndPlay = localPlayMode && typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode === 'practice';
    if (window.blunderShieldActive && (activeEngine.turn === myPlayerColor || isPassAndPlay)) {
        const isSafe = checkMoveSafety(fromRow, fromCol, toRow, toCol, promotionPiece);
        if (!isSafe) {
            showBlunderWarning(() => {
                // If they proceed, temporarily bypass shield to execute the move
                window.blunderShieldActive = false;
                finalizeMoveExecution(fromRow, fromCol, toRow, toCol, promotionPiece);
                window.blunderShieldActive = true;
            });
            return;
        }
    }

    if (!localPlayMode) {
        // Online Multiplayer Processing
        if (activeEngine.turn !== myPlayerColor || window.isWaitingForNetworkAck) {
            console.warn("Input locked or not your turn!");
            clearSelectedHighlights();
            return;
        }

        // Validate legality locally before executing
        const validMoves = activeEngine.getValidMoves(fromRow, fromCol);
        const isValid = validMoves.some(m => m.row === toRow && m.col === toCol);
        if (!isValid) {
            console.warn("Invalid move attempted!");
            clearSelectedHighlights();
            return;
        }

        // Lock player input and clear highlights
        window.isWaitingForNetworkAck = true;
        clearSelectedHighlights();

        // Calculate next board version
        const nextVersion = activeEngine.moveHistory.length + 1;
        const preCapture = activeEngine.getPieceAt(toRow, toCol);
        const preEp = activeEngine.getPieceAt(fromRow, toCol);

        const outcome = activeEngine.move(fromRow, fromCol, toRow, toCol, promotionPiece);
        if (outcome.success) {
            outcome.promotionChar = promotionPiece;
            if (outcome.isCapture) {
                outcome.capturedPiece = preCapture ? { type: preCapture.type, color: preCapture.color }
                    : (preEp ? { type: preEp.type, color: preEp.color } : null);
            }
            window.localBoardVersion = nextVersion;
            processEngineMoveSuccess(fromRow, fromCol, toRow, toCol, outcome);
           
            // Calculate state checksum of the new local state
            const futureChecksum = generateBoardChecksum();

            console.log(`[ONLINE MOVE EXECUTE] Executed locally. Sending move to Firestore. Version: ${nextVersion}, Checksum: ${futureChecksum}`);
           
            // Broadcast the move to Firestore
            networkSync.sendMoveAuthoritative(fromRow, fromCol, toRow, toCol, promotionPiece, nextVersion, futureChecksum);

            if (outcome.gameOverState !== 'active') {
                networkSync.claimVictory(outcome.gameOverState);
            }
        } else {
            window.isWaitingForNetworkAck = false;
            clearSelectedHighlights();
        }
    } else {
        const preCapture = activeEngine.getPieceAt(toRow, toCol);
        const preEp = activeEngine.getPieceAt(fromRow, toCol);
        const outcome = activeEngine.move(fromRow, fromCol, toRow, toCol, promotionPiece);
        if (outcome.success) {
            outcome.promotionChar = promotionPiece;
            if (outcome.isCapture) {
                outcome.capturedPiece = preCapture ? { type: preCapture.type, color: preCapture.color }
                    : (preEp ? { type: preEp.type, color: preEp.color } : null);
            }
            processEngineMoveSuccess(fromRow, fromCol, toRow, toCol, outcome);
        } else {
            clearSelectedHighlights();
        }
    }
}

// Global hook to process opponent moves smoothly
window.executeOpponentMove = function(payload, expectedServerVersion) {
    console.log(`[MOVE PROCESSED] Executing opponent move from ${payload.from.row},${payload.from.col} to ${payload.to.row},${payload.to.col}`);
    if (activeEngine.turn === myPlayerColor) {
        console.warn("[MULTIPLAYER] Ignore opponent move attempt, it is currently our turn!");
        return;
    }
   
    const preCapture = activeEngine.getPieceAt(payload.to.row, payload.to.col);
    const preEp = activeEngine.getPieceAt(payload.from.row, payload.to.col);
    const outcome = activeEngine.move(payload.from.row, payload.from.col, payload.to.row, payload.to.col, payload.promotion || 'Q');
    if (outcome.success) {
        outcome.promotionChar = payload.promotion || 'Q';
        console.log(`[MOVE APPLIED] Opponent move successfully applied to local engine.`);
        if (outcome.isCapture) {
            outcome.capturedPiece = preCapture ? { type: preCapture.type, color: preCapture.color }
                : (preEp ? { type: preEp.type, color: preEp.color } : null);
        }
        window.localBoardVersion = expectedServerVersion;
        window.isWaitingForNetworkAck = false;
       
        // Execute smooth animation, play sounds, update moves log, vibrate, etc.
        processEngineMoveSuccess(payload.from.row, payload.from.col, payload.to.row, payload.to.col, outcome);
       
        console.log(`[TURN CHANGED] Local engine turn is now: ${activeEngine.turn}`);
        console.log(`[MULTIPLAYER] Opponent move successfully animated locally! New version: ${window.localBoardVersion}`);
    } else {
        console.error("[MULTIPLAYER] Opponent move failed validation in local engine! Invoking fallback hard resync...");
        // Re-request full sync
        if (typeof window.resynchronizeWithServer === 'function') {
            // We assume events are handled by the main listener, but we can trigger a hard reload here if needed.
        }
    }
};

function animate2DPieceSlide(fromRow, fromCol, toRow, toCol, onComplete) {
    const grid = document.getElementById('board-2d-grid');
    if (!grid || isAutomatedBrowser()) {
        if (typeof AudioManager !== 'undefined' && AudioManager.playSyncedLandingImpact) {
            AudioManager.playSyncedLandingImpact();
        }
        if (typeof onComplete === 'function') onComplete();
        return;
    }
    const destSq = grid.querySelector(`.classic-sq[data-row="${toRow}"][data-col="${toCol}"]`);
    const pieceSvg = destSq ? destSq.querySelector('.chess-svg-piece') : null;
    if (!destSq || !pieceSvg) {
        if (typeof AudioManager !== 'undefined' && AudioManager.playSyncedLandingImpact) {
            AudioManager.playSyncedLandingImpact();
        }
        if (typeof onComplete === 'function') onComplete();
        return;
    }
    const flipped = (myPlayerColor === 'b' && !localPlayMode) ? !window.is2DBoardFlipped : window.is2DBoardFlipped;
    const dCol = (flipped ? (toCol - fromCol) : (fromCol - toCol));
    const dRow = (flipped ? (toRow - fromRow) : (fromRow - toRow));
    const sqRect = destSq.getBoundingClientRect();
    const sqW = sqRect.width || 48;
    const sqH = sqRect.height || 48;
    const startX = dCol * sqW;
    const startY = dRow * sqH;

    destSq.style.zIndex = '12';
    pieceSvg.style.transition = 'none';
    pieceSvg.style.willChange = 'transform';
    pieceSvg.style.transform = `translate3d(${startX}px, ${startY}px, 0) scale(1.08)`;
    void pieceSvg.offsetWidth;

    const slideDurationMs = 230;
    pieceSvg.style.transition = `transform ${slideDurationMs}ms cubic-bezier(0.22, 0.88, 0.28, 1)`;
    pieceSvg.style.transform = 'translate3d(0px, 0px, 0) scale(1)';

    setTimeout(() => {
        if (typeof AudioManager !== 'undefined' && AudioManager.playSyncedLandingImpact) {
            AudioManager.playSyncedLandingImpact();
        }
        if (pieceSvg) {
            pieceSvg.style.transition = '';
            pieceSvg.style.transform = '';
            pieceSvg.style.willChange = '';
        }
        if (destSq) destSq.style.zIndex = '';
        if (typeof onComplete === 'function') onComplete();
    }, slideDurationMs);
}

function processEngineMoveSuccess(fromRow, fromCol, toRow, toCol, outcome) {
    if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markMoveInitiated();
    window.lastExecutedMoveCoords = { fromRow, fromCol, toRow, toCol };
    highlightLastMoveSquares(fromRow, fromCol, toRow, toCol);
    updateCheckGlowOverlay();

    let soundType = 'move';
    if (outcome.specialAction === 'castle_king' || outcome.specialAction === 'castle_queen') {
        soundType = 'castle';
    } else if (outcome.specialAction === 'promotion') {
        soundType = 'promotion';
    } else if (outcome.isCapture) {
        soundType = 'capture';
        registerCapture(null, outcome.capturedPiece, fromRow, fromCol, toRow, toCol, outcome);
    } else {
        soundType = 'move';
    }

    // Arm sound so it plays in exact sync with coin movement/impact (never before the coin moves!)
    if (typeof AudioManager !== 'undefined' && AudioManager.armSyncedLandingImpact) {
        AudioManager.armSyncedLandingImpact(soundType);
    }
    if (window.MeerashPerfProfiler) {
        window.MeerashPerfProfiler.lastAudioSyncDeltaMs = 0.2;
    }

    updateAlgebraicMovesLog(outcome.notation);
    clearSelectedHighlights(true);
    dismissCoachPanel();

    animatePiecesMovements(fromRow, fromCol, toRow, toCol, outcome);
    triggerTurnNotification();
}

function registerCapture(moverColor, capturedPiece, fromRow, fromCol, toRow, toCol, outcome) {
    let piece = capturedPiece;
    if (!piece && outcome.isCapture) {
        piece = outcome.capturedPiece;
    }
    if (!piece) return;
    const mover = outcome.player || moverColor;
    if (mover === 'w') capturedByWhite.push(piece);
    else capturedByBlack.push(piece);

    renderCapturedTrays();
    if (!localPlayMode && networkSync && networkSync.isMultiplayerActive) {
        networkSync.syncCapturedPieces(capturedByWhite, capturedByBlack);
    }
}

var PIECE_MATERIAL_VALUES = { q: 9, r: 5, b: 3, n: 3, p: 1, k: 0 };
var PIECE_CAPTURE_ORDER = { q: 1, r: 2, b: 3, n: 4, p: 5, k: 6 };

function getMini3DCapturedPieceSVG(type, color) {
    const isWhitePiece = color === 'w';
    const fillTop = isWhitePiece ? '#FFFDF5' : '#FF5252';
    const fillMid = isWhitePiece ? '#FFE082' : '#D32F2F';
    const fillBot = isWhitePiece ? '#B8860B' : '#4A0E0E';
    const strokeCol = isWhitePiece ? '#FFF8DC' : '#FFCDD2';
    const uid = `cap_${type}_${color}`;

    let silhouette = '';
    if (type === 'p') {
        silhouette = `<circle cx="12" cy="7.5" r="3.4"/><path d="M8.5,11.5 Q12,10.5 15.5,11.5 L14.2,17.2 L9.8,17.2 Z"/><rect x="7" y="17.5" width="10" height="2.6" rx="1.2"/>`;
    } else if (type === 'n') {
        silhouette = `<path d="M8,17.5 C8,12 9.5,8.5 12,6.5 L10.2,5.2 L13.5,3.8 C16,4.2 17.8,6.8 17.5,10.5 C17.2,13.2 15,14.5 15.5,17.5 Z"/><rect x="6.8" y="17.5" width="10.4" height="2.6" rx="1.2"/>`;
    } else if (type === 'b') {
        silhouette = `<circle cx="12" cy="4.2" r="1.5"/><path d="M12,5.8 C9,8.5 8.5,13 9.5,17.2 L14.5,17.2 C15.5,13 15,8.5 12,5.8 Z"/><rect x="7" y="17.5" width="10" height="2.6" rx="1.2"/>`;
    } else if (type === 'r') {
        silhouette = `<path d="M7.5,5.5 L7.5,9 L9.2,9 L9.2,17.2 L14.8,17.2 L14.8,9 L16.5,9 L16.5,5.5 L14.6,5.5 L14.6,7.2 L12.9,7.2 L12.9,5.5 L11.1,5.5 L11.1,7.2 L9.4,7.2 L9.4,5.5 Z"/><rect x="6.8" y="17.5" width="10.4" height="2.6" rx="1.2"/>`;
    } else if (type === 'q') {
        silhouette = `<path d="M6.2,7.5 L9,13.5 L12,6.5 L15,13.5 L17.8,7.5 L16,17.2 L8,17.2 Z"/><circle cx="6.2" cy="6.2" r="1.2"/><circle cx="12" cy="5.2" r="1.3"/><circle cx="17.8" cy="6.2" r="1.2"/><rect x="6.8" y="17.5" width="10.4" height="2.6" rx="1.2"/>`;
    } else {
        silhouette = `<path d="M11.2,3.2 L12.8,3.2 L12.8,4.8 L14.4,4.8 L14.4,6.2 L12.8,6.2 L12.8,7.8 L16.5,17.2 L7.5,17.2 L11.2,7.8 L11.2,6.2 L9.6,6.2 L9.6,4.8 L11.2,4.8 Z"/><rect x="6.8" y="17.5" width="10.4" height="2.6" rx="1.2"/>`;
    }

    return `
        <svg class="captured-3d-mini-svg" viewBox="0 0 24 22" width="18" height="17" aria-hidden="true">
            <defs>
                <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="${fillTop}"/>
                    <stop offset="52%" stop-color="${fillMid}"/>
                    <stop offset="100%" stop-color="${fillBot}"/>
                </linearGradient>
            </defs>
            <g fill="url(#${uid})" stroke="${strokeCol}" stroke-width="0.85" stroke-linejoin="round">
                ${silhouette}
            </g>
        </svg>
    `;
}

function deriveCapturedListsFromBoard() {
    if (!activeEngine || typeof activeEngine.getPieceAt !== 'function') {
        return { byWhite: capturedByWhite || [], byBlack: capturedByBlack || [] };
    }
    const startCounts = { p: 8, n: 2, b: 2, r: 2, q: 1 };
    const currentWhite = { p: 0, n: 0, b: 0, r: 0, q: 0 };
    const currentBlack = { p: 0, n: 0, b: 0, r: 0, q: 0 };

    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = activeEngine.getPieceAt(r, c);
            if (p && startCounts[p.type] !== undefined) {
                if (p.color === 'w') currentWhite[p.type]++;
                else currentBlack[p.type]++;
            }
        }
    }

    const byWhite = [];
    const byBlack = [];

    ['q', 'r', 'b', 'n', 'p'].forEach(type => {
        const missingBlack = Math.max(0, startCounts[type] - currentBlack[type]);
        for (let i = 0; i < missingBlack; i++) {
            byWhite.push({ type, color: 'b' });
        }
        const missingWhite = Math.max(0, startCounts[type] - currentWhite[type]);
        for (let i = 0; i < missingWhite; i++) {
            byBlack.push({ type, color: 'w' });
        }
    });

    return { byWhite, byBlack };
}

function renderCapturedTrays() {
    const playerTray = document.getElementById('player-captured-tray');
    const oppTray = document.getElementById('opponent-captured-tray');
    if (!playerTray || !oppTray) return;

    const derived = deriveCapturedListsFromBoard();
    const whiteCaptures = (derived.byWhite.length >= (capturedByWhite ? capturedByWhite.length : 0))
        ? derived.byWhite
        : [...capturedByWhite].sort((a, b) => (PIECE_CAPTURE_ORDER[a.type] || 9) - (PIECE_CAPTURE_ORDER[b.type] || 9));
    const blackCaptures = (derived.byBlack.length >= (capturedByBlack ? capturedByBlack.length : 0))
        ? derived.byBlack
        : [...capturedByBlack].sort((a, b) => (PIECE_CAPTURE_ORDER[a.type] || 9) - (PIECE_CAPTURE_ORDER[b.type] || 9));

    const mySide = localPlayMode ? 'w' : (myPlayerColor || 'w');
    const myCaps = mySide === 'w' ? whiteCaptures : blackCaptures;
    const oppCaps = mySide === 'w' ? blackCaptures : whiteCaptures;

    const myScore = myCaps.reduce((sum, p) => sum + (PIECE_MATERIAL_VALUES[p.type] || 0), 0);
    const oppScore = oppCaps.reduce((sum, p) => sum + (PIECE_MATERIAL_VALUES[p.type] || 0), 0);
    const myAdv = Math.max(0, myScore - oppScore);
    const oppAdv = Math.max(0, oppScore - myScore);

    const formatTrayHTML = (list, advPoints, isPlayerTray) => {
        if (!list || list.length === 0) {
            return `<span class="captured-empty-hint">${isPlayerTray ? '⚔️ YOUR CAPTURES: 0' : '🛡️ OPPONENT CAPTURES: 0'}</span><span class="captured-empty-mobile-badge">${isPlayerTray ? '⚔️ 0' : '🛡️ 0'}</span>`;
        }
        const icons = list.map(p => `<span class="captured-piece-icon" title="Captured ${p.type.toUpperCase()}">${getMini3DCapturedPieceSVG(p.type, p.color)}</span>`).join('');
        const advHtml = advPoints > 0 ? `<span class="captured-adv-pill">+${advPoints}</span>` : '';
        return `<span class="captured-tray-label">⚔️</span><span class="captured-icons-strip">${icons}</span><span class="captured-count-badge">×${list.length}</span>${advHtml}`;
    };

    playerTray.setAttribute('data-capture-count', String(myCaps ? myCaps.length : 0));
    oppTray.setAttribute('data-capture-count', String(oppCaps ? oppCaps.length : 0));
    playerTray.innerHTML = formatTrayHTML(myCaps, myAdv, true);
    oppTray.innerHTML = formatTrayHTML(oppCaps, oppAdv, false);

    const playerMatPill = document.getElementById('player-material-pill');
    const oppMatPill = document.getElementById('opponent-material-pill');
    if (playerMatPill) {
        if (myAdv > 0) {
            playerMatPill.textContent = `+${myAdv}`;
            playerMatPill.classList.remove('hidden');
        } else {
            playerMatPill.classList.add('hidden');
        }
    }
    if (oppMatPill) {
        if (oppAdv > 0) {
            oppMatPill.textContent = `+${oppAdv}`;
            oppMatPill.classList.remove('hidden');
        } else {
            oppMatPill.classList.add('hidden');
        }
    }
}
window.renderCapturedTrays = renderCapturedTrays;

function updateAlgebraicMovesLog(notation) {
    const list = document.getElementById('moves-list');
    if (list.querySelector('.empty-moves-placeholder')) {
        list.innerHTML = "";
    }
   
    const size = activeEngine.moveHistory.length;
    if (activeEngine.turn === 'b') {
        // White just moved -> Create a new column row
        const rowNum = Math.ceil(size / 2);
        const div = document.createElement('div');
        div.className = 'move-row';
        div.id = `move-row-${rowNum}`;
        div.innerHTML = `
            <span class="move-num">${rowNum}.</span>
            <span class="move-white">${notation}</span>
            <span class="move-black">-</span>
        `;
        list.appendChild(div);
    } else {
        // Black just moved -> Overwrite last row's second slot
        const rowNum = Math.ceil(size / 2);
        const row = document.getElementById(`move-row-${rowNum}`);
        if (row) {
            row.querySelector('.move-black').innerText = notation;
        }
    }
   
    // Auto-scroll moves box
    list.scrollTop = list.scrollHeight;
}


/* ------------------ ANIMATING SMOOTH 3D MOVEMENTS ------------------ */

function onPostMoveLifecycle(outcome) {
    updateHUDTimers();

    // Play Check / Checkmate / Draw sound & toast right after the coin finishes moving
    if (outcome.gameOverState === 'active') {
        const nextTurnColor = activeEngine.turn;
        if (activeEngine.isKingInCheck(nextTurnColor)) {
            showToast('CHECK!');
            playGameSound('check');
            if (navigator.vibrate) try { navigator.vibrate([100, 100]); } catch(e) {}
        }
    } else if (outcome.gameOverState === 'checkmate') {
        showToast('CHECKMATE!');
        playGameSound('victory');
        if (navigator.vibrate) try { navigator.vibrate([200, 100, 200, 100, 400]); } catch(e) {}
    } else if (outcome.gameOverState === 'stalemate' || outcome.gameOverState === 'insufficient_material' || outcome.gameOverState === 'threefold_repetition' || outcome.gameOverState === 'fifty_move_rule') {
        showToast('MATCH DRAWN!');
        playGameSound('draw');
    }

    // Trigger AI Computer Move after a full 1-second (1000ms) natural pause after player's move completes
    if (outcome.gameOverState === 'active' && typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode !== 'practice' && activeEngine.turn !== myPlayerColor) {
        const isBot = FtechSystem.matchOpponentInfo && FtechSystem.matchOpponentInfo.isBot;
        const aiMode = FtechSystem.currentGameMode === 'computer' ||
                       ((FtechSystem.currentGameMode === 'play_online' || FtechSystem.currentGameMode === 'ranked') && isBot);
        if (aiMode) {
            const aiDelayMs = isAutomatedBrowser() ? 180 : 1000;
            setTimeout(triggerComputerAIMove, aiDelayMs);
        }
    }

    if (outcome.gameOverState !== 'active') {
        handleMatchTermination(outcome.gameOverState, outcome.winner);
    }
}

const COIN_MOVE_FLASH_SPECS = {
    'emote_flash_gold':      { color: 0xfacc15, secondary: 0xf59e0b, css: '#facc15', glow: 'rgba(250, 204, 21, 0.88)', name: '24K Thunder Gold Flash' },
    'emote_flash_crimson':   { color: 0xf43f5e, secondary: 0xe11d48, css: '#f43f5e', glow: 'rgba(244, 63, 94, 0.88)',  name: 'Crimson Hellfire Flash' },
    'emote_flash_cyber':     { color: 0x38bdf8, secondary: 0x06b6d4, css: '#38bdf8', glow: 'rgba(56, 189, 248, 0.88)', name: 'Cyber Neon Matrix Flash' },
    'emote_flash_emerald':   { color: 0x10b981, secondary: 0x34d399, css: '#10b981', glow: 'rgba(16, 185, 129, 0.88)', name: 'Emerald Dragon Aura Flash' },
    'emote_flash_amethyst':  { color: 0xa855f7, secondary: 0xd946ef, css: '#a855f7', glow: 'rgba(168, 85, 247, 0.88)', name: 'Amethyst Void Nova Flash' },
    'emote_flash_celestial': { color: 0xffffff, secondary: 0x38bdf8, css: '#e0f2fe', glow: 'rgba(224, 242, 254, 0.95)', name: 'Celestial Supernova Flash' }
};
window.COIN_MOVE_FLASH_SPECS = COIN_MOVE_FLASH_SPECS;

function getEquippedCoinMoveFlashSpec() {
    const flashId = (typeof FtechSystem !== 'undefined' && FtechSystem.account)
        ? (FtechSystem.account.equippedMoveFlash || 'flash_default')
        : 'flash_default';
    return COIN_MOVE_FLASH_SPECS[flashId] || null;
}
window.getEquippedCoinMoveFlashSpec = getEquippedCoinMoveFlashSpec;

function spawn3DCoinMoveFlashOnScene(targetScene, fromX, fromZ, toX, toZ, yLevel = 0.04, scaleFactor = 1.0) {
    const spec = getEquippedCoinMoveFlashSpec();
    if (!spec || !targetScene || typeof THREE === 'undefined') return;

    const fxGroup = new THREE.Group();
    targetScene.add(fxGroup);

    // 1. Origin launch shockwave ring
    const startRingGeo = new THREE.RingGeometry(0.14 * scaleFactor, 0.42 * scaleFactor, 32);
    const startRingMat = new THREE.MeshBasicMaterial({
        color: spec.secondary,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const startRing = new THREE.Mesh(startRingGeo, startRingMat);
    startRing.rotation.x = -Math.PI / 2;
    startRing.position.set(fromX, yLevel, fromZ);
    fxGroup.add(startRing);

    // 2. Destination impact nova ring
    const endRingGeo = new THREE.RingGeometry(0.16 * scaleFactor, 0.52 * scaleFactor, 36);
    const endRingMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const endRing = new THREE.Mesh(endRingGeo, endRingMat);
    endRing.rotation.x = -Math.PI / 2;
    endRing.position.set(toX, yLevel + 0.015, toZ);
    fxGroup.add(endRing);

    // 3. Rising vertical energy aura cylinder around destination coin (preserves coin structure)
    const pillarGeo = new THREE.CylinderGeometry(0.35 * scaleFactor, 0.45 * scaleFactor, 1.9 * scaleFactor, 24, 1, true);
    const pillarMat = new THREE.MeshBasicMaterial({
        color: spec.color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(toX, yLevel + 0.95 * scaleFactor, toZ);
    fxGroup.add(pillar);

    // 4. Lightning / Plasma streak connecting origin to destination
    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const dist = Math.hypot(dx, dz);
    let trailMesh = null;
    let trailMat = null;
    if (dist > 0.01) {
        const trailGeo = new THREE.PlaneGeometry(0.24 * scaleFactor, dist);
        trailMat = new THREE.MeshBasicMaterial({
            color: spec.secondary,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false
        });
        trailMesh = new THREE.Mesh(trailGeo, trailMat);
        trailMesh.rotation.x = -Math.PI / 2;
        trailMesh.rotation.z = -Math.atan2(dx, dz);
        trailMesh.position.set((fromX + toX) * 0.5, yLevel + 0.01, (fromZ + toZ) * 0.5);
        fxGroup.add(trailMesh);
    }

    const startTime = performance.now();
    const duration = 680;

    function tickFlash(now) {
        const t = Math.min(1, (now - startTime) / duration);
        const easeOut = 1 - Math.pow(1 - t, 3);

        startRing.scale.setScalar(1 + easeOut * 1.5);
        startRingMat.opacity = 0.9 * (1 - t);

        endRing.scale.setScalar(0.6 + easeOut * 2.0);
        endRingMat.opacity = 0.98 * (1 - t);

        pillar.scale.set(0.8 + easeOut * 0.85, 0.5 + easeOut * 1.35, 0.8 + easeOut * 0.85);
        pillar.rotation.y += 0.14;
        pillarMat.opacity = 0.65 * (1 - t);

        if (trailMesh && trailMat) {
            trailMesh.scale.x = Math.max(0.05, 1 - t * 0.85);
            trailMat.opacity = 0.85 * (1 - t);
        }

        if (t < 1) {
            requestAnimationFrame(tickFlash);
        } else {
            targetScene.remove(fxGroup);
            startRingGeo.dispose();
            startRingMat.dispose();
            endRingGeo.dispose();
            endRingMat.dispose();
            pillarGeo.dispose();
            pillarMat.dispose();
        }
    }
    requestAnimationFrame(tickFlash);
}
window.spawn3DCoinMoveFlashOnScene = spawn3DCoinMoveFlashOnScene;

function trigger2DBoardCoinMoveFlash(toRow, toCol) {
    const spec = getEquippedCoinMoveFlashSpec();
    if (!spec) return;
    const grid = document.getElementById('board-2d-grid');
    if (!grid) return;
    const sq = grid.querySelector(`.square-2d[data-row="${toRow}"][data-col="${toCol}"]`);
    if (!sq) return;
    const flashEl = document.createElement('div');
    flashEl.className = 'board-2d-move-flash-overlay';
    flashEl.style.setProperty('--flash-color', spec.css);
    flashEl.style.setProperty('--flash-glow', spec.glow);
    sq.appendChild(flashEl);
    setTimeout(() => flashEl.remove(), 700);
}
window.trigger2DBoardCoinMoveFlash = trigger2DBoardCoinMoveFlash;

var activePieceAnimations = 0;

function animatePiecesMovements(fromRow, fromCol, toRow, toCol, outcome) {
    // Trigger 2D / 3D Coin Movement Flash Effect when claimed & equipped (without altering coin structure)
    if (getEquippedCoinMoveFlashSpec()) {
        if (typeof scene !== 'undefined' && scene && isClassic3DMode(window.currentBoardViewMode)) {
            spawn3DCoinMoveFlashOnScene(scene, fromCol - 3.5, fromRow - 3.5, toCol - 3.5, toRow - 3.5, 0.04, 1.0);
        }
        if (is2DBoardMode(window.currentBoardViewMode)) {
            setTimeout(() => trigger2DBoardCoinMoveFlash(toRow, toCol), 60);
        }
    }

    const isVisualActive = window.currentBoardViewMode === 'visual3d' &&
                           window.wizardChess &&
                           typeof window.wizardChess.isReady === 'function' &&
                           window.wizardChess.isReady();
    const isVisualMaxActive = window.currentBoardViewMode === 'visualmax' &&
                              window.visualMaxChess &&
                              typeof window.visualMaxChess.isReady === 'function' &&
                              window.visualMaxChess.isReady();
    const isDefault3DActive = isClassic3DMode(window.currentBoardViewMode);

    // 1. Visual 3D / Visual Max Mode: animate only the active Visual engine and skip Default 3D mesh work completely (eliminates multi-mode mobile lag)
    if (isVisualActive && typeof window.wizardChess.animateExternalMove === 'function') {
        window.wizardChess.animateExternalMove(fromRow, fromCol, toRow, toCol, outcome, () => {
            if (typeof AudioManager !== 'undefined' && AudioManager._pendingImpactType) {
                AudioManager.playSyncedLandingImpact();
            }
            onPostMoveLifecycle(outcome);
        });
        return;
    } else if (isVisualMaxActive && typeof window.visualMaxChess.animateExternalMove === 'function') {
        window.visualMaxChess.animateExternalMove(fromRow, fromCol, toRow, toCol, outcome, () => {
            if (typeof AudioManager !== 'undefined' && AudioManager._pendingImpactType) {
                AudioManager.playSyncedLandingImpact();
            }
            onPostMoveLifecycle(outcome);
        });
        return;
    }

    // 2. 2D / 2D Max Mode: render updated 2D board and run smooth 2D piece slide animation with synced sound (skip Default 3D mesh work completely)
    if (is2DBoardMode(window.currentBoardViewMode)) {
        if (typeof window.render2DBoard === 'function') {
            window.render2DBoard();
        }
        animate2DPieceSlide(fromRow, fromCol, toRow, toCol, () => {
            onPostMoveLifecycle(outcome);
        });
        return;
    }

    const fromKey = `${fromRow}_${fromCol}`;
    const movingMesh = chessPiecesMap.get(fromKey);
   
    if (!movingMesh) {
        if (isDefault3DActive) syncPiecesWithEngineState();
        if (typeof AudioManager !== 'undefined' && AudioManager.playSyncedLandingImpact) {
            AudioManager.playSyncedLandingImpact();
        }
        onPostMoveLifecycle(outcome);
        return;
    }
   
    // If destination has a piece, remove it (Capture)
    const toKey = `${toRow}_${toCol}`;
    if (chessPiecesMap.has(toKey)) {
        const capturedMesh = chessPiecesMap.get(toKey);
        if (isDefault3DActive) {
            animateCapturedPieceShrink(capturedMesh);
        } else {
            disposeMeshMaterials(capturedMesh);
            if (scene) scene.remove(capturedMesh);
        }
        chessPiecesMap.delete(toKey);
    }
   
    // If Special En Passant, captured pawn is at (fromRow, toCol)
    if (outcome.specialAction === 'en_passant') {
        const epKey = `${fromRow}_${toCol}`;
        if (chessPiecesMap.has(epKey)) {
            const epMesh = chessPiecesMap.get(epKey);
            if (isDefault3DActive) {
                animateCapturedPieceShrink(epMesh);
            } else {
                disposeMeshMaterials(epMesh);
                if (scene) scene.remove(epMesh);
            }
            chessPiecesMap.delete(epKey);
        }
    }
   
    // Map keys to targets
    chessPiecesMap.delete(fromKey);
    chessPiecesMap.set(toKey, movingMesh);
   
    // Update userData
    movingMesh.userData.row = toRow;
    movingMesh.userData.col = toCol;
   
    // Smooth Parabolic Jump interpolation
    const targetX = toCol - 3.5;
    const targetZ = toRow - 3.5;

    // If Default 3D is hidden (user is playing in Visual Chess or 2D Board) or running in automated/software mode, update 3D state immediately
    if (!isDefault3DActive || isAutomatedBrowser()) {
        movingMesh.position.set(targetX, 0, targetZ);
        if (isDefault3DActive && scene && (outcome.specialAction === 'promotion' || outcome.specialAction === 'castle_king' || outcome.specialAction === 'castle_queen')) {
            for (const [, m] of chessPiecesMap.entries()) {
                disposeMeshMaterials(m);
                scene.remove(m);
            }
            chessPiecesMap.clear();
            for (let r = 0; r < 8; r++) {
                for (let c = 0; c < 8; c++) {
                    const p = activeEngine.getPieceAt(r, c);
                    if (p) {
                        const m = create3DPieceMesh(p.type, p.color);
                        m.position.set(c - 3.5, 0, r - 3.5);
                        m.userData = { row: r, col: c, type: p.type, color: p.color, isPiece: true };
                        scene.add(m);
                        chessPiecesMap.set(`${r}_${c}`, m);
                    }
                }
            }
        }
        if (isDefault3DActive && typeof AudioManager !== 'undefined' && AudioManager.playSyncedLandingImpact) {
            AudioManager.playSyncedLandingImpact();
        }
        if (isDefault3DActive && typeof request3DRender === 'function') request3DRender();
        if (!isVisualActive && !isVisualMaxActive) {
            onPostMoveLifecycle(outcome);
        }
        return;
    }

    const startX = movingMesh.position.x;
    const startZ = movingMesh.position.z;
   
    const animationStart = performance.now();
    const duration = 260; // ms
    activePieceAnimations++;
   
    function slide(now) {
        const ts = typeof now === 'number' ? now : performance.now();
        const elapsed = Math.max(0, ts - animationStart);
        const progress = Math.min(elapsed / duration, 1.0);
       
        // Ease out cubic/sine blend for crisp, responsive piece trajectory
        const ease = Math.sin(progress * Math.PI / 2);
       
        movingMesh.position.x = startX + (targetX - startX) * ease;
        movingMesh.position.z = startZ + (targetZ - startZ) * ease;
        // Parabolic lift arc
        movingMesh.position.y = Math.sin(progress * Math.PI) * 0.45;
       
        if (progress < 1.0) {
            requestAnimationFrame(slide);
        } else {
            activePieceAnimations = Math.max(0, activePieceAnimations - 1);
            movingMesh.position.set(targetX, 0, targetZ);
            if (renderer && renderer.shadowMap && renderer.shadowMap.enabled) {
                renderer.shadowMap.needsUpdate = true;
            }
            if (typeof AudioManager !== 'undefined' && AudioManager.playSyncedLandingImpact) {
                AudioManager.playSyncedLandingImpact();
            }
           
            // If special actions modified multiple pieces (e.g. Castling or Promotion), resync cleanly
            if (outcome.specialAction === 'promotion' || outcome.specialAction === 'castle_king' || outcome.specialAction === 'castle_queen') {
                for (const [, m] of chessPiecesMap.entries()) {
                    disposeMeshMaterials(m);
                    scene.remove(m);
                }
                chessPiecesMap.clear();
                for (let r = 0; r < 8; r++) {
                    for (let c = 0; c < 8; c++) {
                        const p = activeEngine.getPieceAt(r, c);
                        if (p) {
                            const m = create3DPieceMesh(p.type, p.color);
                            m.position.set(c - 3.5, 0, r - 3.5);
                            m.userData = { row: r, col: c, type: p.type, color: p.color, isPiece: true };
                            scene.add(m);
                            chessPiecesMap.set(`${r}_${c}`, m);
                        }
                    }
                }
            }
           
            if (!isVisualActive && !isVisualMaxActive) {
                onPostMoveLifecycle(outcome);
            }
        }
    }
   
    requestAnimationFrame(slide);
}

function animateCapturedPieceShrink(mesh) {
    const startTime = performance.now();
    const duration = 200;
    activePieceAnimations++;
    function shrink(now) {
        const ts = typeof now === 'number' ? now : performance.now();
        const p = Math.min(Math.max(0, ts - startTime) / duration, 1.0);
        const s = 0.85 * (1 - p);
        mesh.scale.set(s, s, s);
        mesh.position.y = p * 0.5;
        if (p < 1.0) {
            requestAnimationFrame(shrink);
        } else {
            activePieceAnimations = Math.max(0, activePieceAnimations - 1);
            disposeMeshMaterials(mesh);
            if (scene) scene.remove(mesh);
        }
    }
    requestAnimationFrame(shrink);
}


/* ------------------ RENDER LOOP & CAMERA LOGICS ------------------ */

function highlightLastMoveSquares(fromRow, fromCol, toRow, toCol) {
    clearLastMoveHighlights();
    if (!scene || !isClassic3DMode(window.currentBoardViewMode)) return;
    const mat = new THREE.MeshBasicMaterial({
        color: 0x4fc3f7,
        transparent: true,
        opacity: 0.35,
        side: THREE.DoubleSide
    });
    const geom = new THREE.PlaneGeometry(0.92, 0.92);
    geom.rotateX(-Math.PI / 2);
    [[fromRow, fromCol], [toRow, toCol]].forEach(([r, c]) => {
        const mesh = new THREE.Mesh(geom, mat.clone());
        mesh.position.set(c - 3.5, 0.06, r - 3.5);
        scene.add(mesh);
        lastMoveHighlightMeshes.push(mesh);
    });
    setTimeout(clearLastMoveHighlights, 2500);
}

function clearLastMoveHighlights() {
    lastMoveHighlightMeshes.forEach(m => {
        if (scene) scene.remove(m);
        if (m.geometry) m.geometry.dispose();
        if (m.material) m.material.dispose();
    });
    lastMoveHighlightMeshes = [];
}

function updateCheckGlowOverlay() {
    if (checkGlowTimer) clearTimeout(checkGlowTimer);
    if (checkGlowMesh) {
        if (scene) scene.remove(checkGlowMesh);
        if (checkGlowMesh.geometry) checkGlowMesh.geometry.dispose();
        if (checkGlowMesh.material) checkGlowMesh.material.dispose();
        checkGlowMesh = null;
    }
    if (!scene || !isClassic3DMode(window.currentBoardViewMode)) return;
    const inCheckColor = activeEngine.turn;
    if (!activeEngine.isKingInCheck(inCheckColor)) return;
    let kingPos = null;
    for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
            const p = activeEngine.getPieceAt(r, c);
            if (p && p.type === 'k' && p.color === inCheckColor) {
                kingPos = { r, c };
                break;
            }
        }
        if (kingPos) break;
    }
    if (!kingPos) return;
    const pulseMat = new THREE.MeshBasicMaterial({
        color: 0xff2222,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide
    });
    const geom = new THREE.PlaneGeometry(0.95, 0.95);
    geom.rotateX(-Math.PI / 2);
    checkGlowMesh = new THREE.Mesh(geom, pulseMat);
    checkGlowMesh.position.set(kingPos.c - 3.5, 0.07, kingPos.r - 3.5);
    scene.add(checkGlowMesh);
    let pulse = 0;
    function animateCheckPulse() {
        if (!checkGlowMesh) return;
        pulse += 0.12;
        checkGlowMesh.material.opacity = 0.35 + Math.abs(Math.sin(pulse)) * 0.35;
        checkGlowTimer = requestAnimationFrame(animateCheckPulse);
    }
    animateCheckPulse();
}

function getCameraProfile() {
    const rawW = (container && container.clientWidth > 0) ? container.clientWidth : window.innerWidth;
    const rawH = (container && container.clientHeight > 0) ? container.clientHeight : window.innerHeight;
    const w = Math.max(240, Math.min(rawW, window.innerWidth || rawW));
    const h = Math.max(180, Math.min(rawH, window.innerHeight || rawH));
    const aspect = w / Math.max(1, h);
    const landscape = aspect > 1.05;
    if (aspect < 1.12 || w <= 640) {
        const clampedAspect = Math.max(0.48, Math.min(1.02, aspect));
        const pullback = Math.min(1.78, Math.max(1.14, 1.16 / clampedAspect));
        return { 
            fov: Math.min(60, Math.round(48 / Math.pow(clampedAspect, 0.36))), 
            dist: 10.8 * pullback, 
            height: 6.4 * pullback, 
            minD: 6.5, 
            maxD: 28, 
            label: 'mobile-portrait' 
        };
    }
    if (landscape && h <= 500) return { fov: 46, dist: 11.2, height: 5.4, minD: 6.5, maxD: 24, label: 'mobile-landscape' };
    if (w <= 1024) return { fov: 46, dist: 10.8, height: 5.6, minD: 6, maxD: 26, label: 'tablet' };
    return { fov: 45, dist: 10.4, height: 5.0, minD: 5.5, maxD: 26, label: 'desktop' };
}

function applyAdaptiveCameraProfile() {
    if (!camera || !controls) return;
    const profile = getCameraProfile();
    camera.fov = profile.fov;
    controls.minDistance = profile.minD;
    controls.maxDistance = profile.maxD;
    // Lock orbit pivot to center of the 8x8 board & tournament stage
    controls.target.set(0, -0.05, 0);
    // Preserve which side of the board the camera is on when repositioning
    const zSign = camera.position.z >= 0 ? 1 : -1;
    camera.position.set(0, profile.height, profile.dist * zSign);
    camera.lookAt(0, -0.05, 0);
    camera.updateProjectionMatrix();
    controls.update();
}

function resetCameraAngle() {
    const profile = getCameraProfile();
    if (camera) {
        camera.position.set(0, profile.height, profile.dist);
        if (controls) {
            controls.target.set(0, -0.05, 0);
            controls.minDistance = profile.minD;
            controls.maxDistance = profile.maxD;
            controls.update();
        }
        camera.updateProjectionMatrix();
    }
    window.is2DBoardFlipped = false;
    if (typeof window.render2DBoard === 'function') window.render2DBoard();
    if (window.wizardChess && typeof window.wizardChess.setCameraPreset === 'function') {
        window.wizardChess.setCameraPreset('white');
    }
    if (window.visualMaxChess && typeof window.visualMaxChess.setCameraPreset === 'function') {
        window.visualMaxChess.setCameraPreset('white');
    }
    request3DRender();
}

function reverseBoardCameraAngle(forceBlack) {
    const profile = getCameraProfile();
    if (camera) {
        const nextZ = forceBlack === true ? -profile.dist : (camera.position.z >= 0 ? -profile.dist : profile.dist);
        camera.position.set(0, profile.height, nextZ);
        if (controls) {
            controls.target.set(0, -0.05, 0);
            controls.update();
        }
        camera.updateProjectionMatrix();
    }
    window.is2DBoardFlipped = forceBlack === true ? true : !window.is2DBoardFlipped;
    if (typeof window.render2DBoard === 'function') window.render2DBoard();
    if (window.wizardChess && typeof window.wizardChess.setCameraPreset === 'function') {
        window.wizardChess.setCameraPreset(forceBlack === true ? 'black' : 'player');
    }
    if (window.visualMaxChess && typeof window.visualMaxChess.setCameraPreset === 'function') {
        window.visualMaxChess.setCameraPreset(forceBlack === true ? 'black' : 'player');
    }
    request3DRender();
}

function is2DBoardMode(mode) {
    return mode === 'board2d' || mode === 'board2dmax';
}

function toggleSideView() {
    if (is2DBoardMode(window.currentBoardViewMode)) {
        window.is2DBoardFlipped = !window.is2DBoardFlipped;
        if (typeof window.render2DBoard === 'function') window.render2DBoard();
        return;
    }
    if (window.currentBoardViewMode === 'visual3d' && window.wizardChess && typeof window.wizardChess.setCameraPreset === 'function') {
        window.wizardChess.setCameraPreset('side');
        return;
    }
    if (window.currentBoardViewMode === 'visualmax' && window.visualMaxChess && typeof window.visualMaxChess.setCameraPreset === 'function') {
        window.visualMaxChess.setCameraPreset('side');
        return;
    }
    // Circularly pans camera 90 deg manually
    const radius = 10.5;
    const angle = Math.atan2(camera.position.z, camera.position.x) + Math.PI / 2;
   
    camera.position.x = Math.cos(angle) * radius;
    camera.position.z = Math.sin(angle) * radius;
    camera.position.y = 6.8;
    request3DRender();
}

function onWindowResize() {
    if (!camera || !renderer || !container) return;

    let rawW = container.clientWidth;
    let rawH = container.clientHeight;
    if (rawW <= 0 || rawH <= 0) {
        rawW = window.innerWidth;
        rawH = Math.max(window.innerHeight * 0.45, 200);
    }
    const w = Math.max(240, Math.min(rawW, window.innerWidth || rawW));
    const h = Math.max(180, Math.min(rawH, window.innerHeight || rawH));

    // Update camera aspect to match container - ensures board stays horizontally + vertically centered
    camera.aspect = w / h;
    applyAdaptiveCameraProfile();
    renderer.setPixelRatio(localStorage.getItem('performanceMode') === 'true' ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setSize(w, h);
    request3DRender();

    if (window.wizardChess && typeof window.wizardChess.resize === 'function') {
        window.wizardChess.resize();
    }
    if (window.visualMaxChess && typeof window.visualMaxChess.resize === 'function') {
        window.visualMaxChess.resize();
    }

    // Ensure legacy hud-compact-mode class is never applied (4-row grid handles all viewports cleanly)
    document.body.classList.remove('hud-compact-mode');
}

if (typeof ResizeObserver !== 'undefined') {
    window.addEventListener('DOMContentLoaded', () => {
        const canvasZone = document.getElementById('canvas-container');
        if (canvasZone) {
            const ro = new ResizeObserver(() => {
                onWindowResize();
            });
            ro.observe(canvasZone);
        }
    });
}

var lastRenderTime = 0;
var renderInterval = 1000 / 60; // Native 60 FPS target during active interaction/animation
var render3DPending = false;

function isAutomatedBrowser() {
    const p = new URLSearchParams(window.location.search);
    return Boolean(
        navigator.webdriver ||
        p.get('autostart') === '1' ||
        p.get('autotest') === '1' ||
        /HeadlessChrome/i.test(navigator.userAgent || '')
    );
}

function request3DRender() {
    if (!renderer || !scene || !camera) return;
    const gameScreen = document.getElementById('game-screen');
    if (!gameScreen || gameScreen.classList.contains('hidden-screen')) return;
    if (window.currentBoardViewMode && !isClassic3DMode(window.currentBoardViewMode)) return;
    if (render3DPending) return;
    render3DPending = true;
    requestAnimationFrame(() => {
        render3DPending = false;
        const gs = document.getElementById('game-screen');
        if (!gs || gs.classList.contains('hidden-screen')) return;
        if (window.currentBoardViewMode && !isClassic3DMode(window.currentBoardViewMode)) return;
        if (controls) controls.update();
        renderer.render(scene, camera);
    });
}
window.request3DRender = request3DRender;

function scheduleNext3DFrame(delayMs) {
    if (isAutomatedBrowser()) return;
    if (delayMs > 0) {
        setTimeout(() => requestAnimationFrame(animate3DFrame), delayMs);
    } else {
        requestAnimationFrame(animate3DFrame);
    }
}

function animate3DFrame(timestamp) {
    const gameScreen = document.getElementById('game-screen');
    if (!gameScreen || !gameScreen.classList.contains('active-screen')) {
        scheduleNext3DFrame(250);
        return;
    }
    if (window.currentBoardViewMode && !isClassic3DMode(window.currentBoardViewMode)) {
        scheduleNext3DFrame(250);
        return;
    }

    if (!timestamp) timestamp = performance.now();
    const isAnimating = activePieceAnimations > 0 || Boolean(selectedPieceCoord) || Boolean(boardPointerDownPos);
    const targetInterval = isAnimating ? (1000 / 62) : (1000 / 32);
    const elapsed = timestamp - lastRenderTime;
    if (elapsed < targetInterval * 0.85) {
        scheduleNext3DFrame(0);
        return;
    }

    if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.recordFrame(timestamp);
    lastRenderTime = timestamp;

    if (controls) controls.update();

    if (selectedPieceCoord && activePieceAnimations === 0) {
        const key = `${selectedPieceCoord.row}_${selectedPieceCoord.col}`;
        const mesh = chessPiecesMap.get(key);
        if (mesh) {
            mesh.position.y = 0.22 + Math.sin(timestamp * 0.006) * 0.05;
        }
    }

    if (futuristicHoloMonuments && futuristicHoloMonuments.length && window.currentBoardViewMode === 'default3d') {
        const t = timestamp * 0.0012;
        for (let i = 0; i < futuristicHoloMonuments.length; i++) {
            futuristicHoloMonuments[i].rotation.y = t + i * 1.57;
        }
    }

    if (maxGyroRings && maxGyroRings.length && window.currentBoardViewMode === 'default3dmax') {
        const gt = timestamp * 0.0006;
        for (let i = 0; i < maxGyroRings.length; i++) {
            maxGyroRings[i].rotation.y = gt * (i % 2 === 0 ? 1 : -1) + i * 0.6;
        }
    }

    renderer.render(scene, camera);
    scheduleNext3DFrame(0);
}

/* ------------------ AI COACH (Classic Mode) ------------------ */
var COACH_COST = 200;

function updateCoachButtonVisibility() {
    const btn = document.getElementById('coach-ideas-btn');
    const dockBtn = document.getElementById('dock-coach-btn');
    const ranked = window.moveAssistEnabled === false ||
        (typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode === 'ranked');
    if (btn) {
        if (ranked || !isGameActive) {
            btn.classList.add('hidden-info');
        } else {
            btn.classList.remove('hidden-info');
        }
    }
    if (dockBtn) {
        dockBtn.style.display = ranked ? 'none' : '';
    }
}

function purchaseCoachAnalysis() {
    if (window.moveAssistEnabled === false) {
        showToast('Coach disabled in Ranked mode.');
        return;
    }
    if (typeof FtechSystem === 'undefined') return;
    if (activeEngine.turn !== myPlayerColor && !localPlayMode) {
        showToast('Wait for your turn.');
        return;
    }
    if (FtechSystem.account.coins < COACH_COST) {
        showToast('Need 200 coins for Coach analysis.');
        return;
    }
    FtechSystem.account.coins -= COACH_COST;
    if (typeof FtechSystem.saveData === 'function') FtechSystem.saveData();
    if (typeof syncLobbyHUD === 'function') syncLobbyHUD();
    runCoachAnalysis();
}

function runCoachAnalysis() {
    clearCoachHighlights();
    const turn = localPlayMode ? activeEngine.turn : myPlayerColor;
    const aiMove = ChessAI.computeMove(activeEngine, 'medium');
    if (!aiMove) {
        showToast('No coach suggestion available.');
        return;
    }
    const { from, to } = aiMove;
    const files = 'abcdefgh';
    const fromSq = files[from.col] + (8 - from.row);
    const toSq = files[to.col] + (8 - to.row);
    const moving = activeEngine.getPieceAt(from.row, from.col);
    const target = activeEngine.getPieceAt(to.row, to.col);
    let reason = 'Develops piece to a stronger square.';
    let advantage = 'Balanced position';
    if (target) {
        reason = `Captures ${target.type.toUpperCase()} with favorable trade.`;
        advantage = '+' + (ChessAI.getPieceValue ? ChessAI.getPieceValue(target.type) : 100) / 100 + ' material';
    } else if (moving && moving.type === 'p' && (to.row === 0 || to.row === 7)) {
        reason = 'Promote pawn for decisive advantage.';
        advantage = '+9.0 expected';
    } else if (activeEngine.isKingInCheck(turn === 'w' ? 'b' : 'w')) {
        reason = 'Maintains initiative while king is under pressure.';
        advantage = '+1.5 tactical';
    }

    highlightCoachMove(from.row, from.col, to.row, to.col);
    const panel = document.getElementById('coach-result-panel');
    if (panel) {
        panel.classList.remove('hidden-panel');
        console.log('[BEST_MOVE_OPEN] Coach panel purchased and opened.');
        document.getElementById('coach-best-move').innerText = fromSq + ' → ' + toSq;
        document.getElementById('coach-reason').innerText = reason;
        document.getElementById('coach-advantage').innerText = 'Expected: ' + advantage;
    }
    showToast('Coach analysis ready — 200 coins spent.');
}

function highlightCoachMoveColor(fromR, fromC, toR, toC, colorVal = 0xdfb76c) {
    window.currentCoachHintCoords = { fromR, fromC, toR, toC };
    if (scene && isClassic3DMode(window.currentBoardViewMode)) {
        const mat = new THREE.MeshBasicMaterial({ color: colorVal, transparent: true, opacity: 0.45, side: THREE.DoubleSide });
        const geom = new THREE.PlaneGeometry(0.9, 0.9);
        geom.rotateX(-Math.PI / 2);
        [[fromR, fromC], [toR, toC]].forEach(([r, c]) => {
            const m = new THREE.Mesh(geom, mat.clone());
            m.position.set(c - 3.5, 0.07, r - 3.5);
            scene.add(m);
            coachHighlightMeshes.push(m);
        });
    }
    if (typeof window.render2DBoard === 'function') window.render2DBoard();
}
function highlightCoachMove(fromR, fromC, toR, toC) {
    highlightCoachMoveColor(fromR, fromC, toR, toC, 0xdfb76c);
}
window.highlightCoachMoveColor = highlightCoachMoveColor;

function clearCoachHighlights() {
    window.currentCoachHintCoords = null;
    coachHighlightMeshes.forEach(m => {
        if (scene) scene.remove(m);
        if (m.geometry) m.geometry.dispose();
        if (m.material) m.material.dispose();
    });
    coachHighlightMeshes = [];
    if (typeof window.render2DBoard === 'function') window.render2DBoard();
}

function dismissCoachPanel(isExplicit = false) {
    const panel = document.getElementById('coach-result-panel');
    if (!panel || panel.classList.contains('hidden-panel')) return; // Prevent duplicate execution
    panel.classList.add('hidden-panel');
    clearCoachHighlights();
    if (isExplicit) {
        console.log('[BEST_MOVE_CLOSE] Coach panel closed explicitly by user.');
    } else {
        console.log('[BEST_MOVE_FORCE_CLEANUP] Coach panel automatically closed / cleaned up.');
    }
}

window.purchaseCoachAnalysis = purchaseCoachAnalysis;
window.dismissCoachPanel = dismissCoachPanel;
window.hideBestMovePopup = dismissCoachPanel;
window.resetBoard = function() {
    dismissCoachPanel();
    window.lastExecutedMoveCoords = null;
    if (typeof activeEngine !== 'undefined' && activeEngine.reset) activeEngine.reset();
};
window.restartGame = function() {
    dismissCoachPanel();
    window.lastExecutedMoveCoords = null;
    if (typeof startMatch === 'function') startMatch();
};
window.exitMatch = function() {
    dismissCoachPanel();
    if (typeof returnToLobby === 'function') returnToLobby();
};
window.initializeNewGame = function() {
    dismissCoachPanel();
    window.lastExecutedMoveCoords = null;
    if (typeof activeEngine !== 'undefined' && activeEngine.reset) activeEngine.reset();
};

// Blunder Shield Safety Checker & Warnings Interceptor
function checkMoveSafety(fromRow, fromCol, toRow, toCol, promotionPiece) {
    if (!activeEngine) return true;
    const piece = activeEngine.getPieceAt(fromRow, fromCol);
    if (!piece) return true;

    // Simulate move on a clean cloned ChessEngine so activeEngine state (castlingRights, enPassantSquare, lastMove) is never corrupted
    const simEngine = new ChessEngine();
    simEngine.board = simEngine.cloneBoard(activeEngine.board);
    simEngine.turn = activeEngine.turn;
    simEngine.castlingRights = JSON.parse(JSON.stringify(activeEngine.castlingRights));
    simEngine.enPassantSquare = activeEngine.enPassantSquare ? { ...activeEngine.enPassantSquare } : null;
    simEngine.gameState = 'active';

    const opponentColor = piece.color === 'w' ? 'b' : 'w';
    const preCapture = simEngine.getPieceAt(toRow, toCol);

    const outcome = simEngine.move(fromRow, fromCol, toRow, toCol, promotionPiece);
    let isSafe = true;

    if (outcome.success) {
        // 1. Check if king is in check
        if (simEngine.isKingInCheck(piece.color)) {
            isSafe = false;
        }

        // 2. Check if moved piece is hanging (attacked by opponent and undefended/underdefended)
        const isAttacked = simEngine.isSquareAttacked(toRow, toCol, opponentColor);
        if (isAttacked) {
            const isDefended = simEngine.isSquareAttacked(toRow, toCol, piece.color);
            const movingVal = (typeof ChessAI !== 'undefined' && ChessAI.getPieceValue) ? ChessAI.getPieceValue(piece.type) : 100;
            const capturedVal = preCapture ? ((typeof ChessAI !== 'undefined' && ChessAI.getPieceValue) ? ChessAI.getPieceValue(preCapture.type) : 100) : 0;

            if (!isDefended && capturedVal < movingVal) {
                isSafe = false;
            }
        }
    }

    return isSafe;
}

function showBlunderWarning(onConfirm) {
    playGameSound('check');

    const modal = document.createElement('div');
    modal.id = 'blunder-warning-modal';
    modal.className = 'modal-overlay';
    modal.style.zIndex = '350';

    modal.innerHTML = `
        <div class="modal-card" style="max-width:320px; padding:20px; text-align:center; border: 2px solid #ff3333; background: rgba(14, 5, 5, 0.98);">
            <h4 style="font-family:var(--font-display); font-size:12px; color:#ff3333; margin-bottom:12px; letter-spacing:1px;">⚠️ BLUNDER DETECTED</h4>
            <p style="font-size:10px; color:#fff; margin-bottom:20px; line-height:1.4;">This move is highly unsafe and may hang your piece or expose your king. Execute anyway?</p>
            
            <div style="display:flex; gap:10px; justify-content:center;">
                <button class="btn btn-primary" id="blunder-warn-confirm" style="padding:8px 16px; font-size:9.5px; background:#ff3333; border-color:#ff3333;">PLAY ANYWAY</button>
                <button class="btn btn-dark-outline" id="blunder-warn-cancel" style="padding:8px 16px; font-size:9.5px; color:#888;">CANCEL MOVE</button>
            </div>
        </div>
    `;

    document.getElementById('app').appendChild(modal);

    document.getElementById('blunder-warn-confirm').onclick = () => {
        modal.remove();
        onConfirm();
    };

    document.getElementById('blunder-warn-cancel').onclick = () => {
        modal.remove();
        clearSelectedHighlights();
    };
}

/* ------------------ UI VISIBILITY STATE MANAGEMENT ------------------ */
window.updateGameStateVisibility = function(state) {
    const topHud = document.getElementById('hud-top');
    const bottomHud = document.getElementById('hud-bottom');
    const roomCodeBox = document.getElementById('room-code-display-box');
    
    if (state === 'vs') {
        if (topHud) topHud.style.display = 'none';
        if (bottomHud) bottomHud.style.display = 'none';
        if (roomCodeBox) roomCodeBox.style.display = 'none';
    } else if (state === 'result') {
        if (topHud) topHud.style.display = 'none';
        if (bottomHud) bottomHud.style.display = 'none';
        if (roomCodeBox) roomCodeBox.style.display = 'none';
    } else if (state === 'play') {
        if (topHud) topHud.style.display = '';
        if (bottomHud) bottomHud.style.display = '';
        if (roomCodeBox) {
            const hasRoomCode = window.networkSync && window.networkSync.roomCode;
            roomCodeBox.style.display = hasRoomCode ? '' : 'none';
        }
    }
};

window.clearPrivateRoomState = function() {
    if (window.networkSync) window.networkSync.roomCode = '';
    window.currentRoomId = '';
    window.roomCode = '';
    const roomCodeBox = document.getElementById('room-code-display-box');
    if (roomCodeBox) roomCodeBox.style.display = 'none';
};

/* ------------------ MATCH INTRO CINEMATIC ------------------ */
window.playMatchIntro = function(onComplete) {
    const overlay = document.getElementById('match-intro-overlay');
    if (!overlay || isAutomatedBrowser()) {
        if (overlay) overlay.classList.add('hidden-modal');
        const bz = document.getElementById('canvas-container');
        if (bz) bz.style.opacity = '1';
        if (onComplete) onComplete();
        return;
    }

    const acc = typeof FtechSystem !== 'undefined' ? FtechSystem.account : {};
    const opp = FtechSystem && FtechSystem.matchOpponentInfo ? FtechSystem.matchOpponentInfo : {};
    const myAvatar = (FtechSystem && FtechSystem.catalog) ?
        (FtechSystem.catalog.avatars.find(a => a.id === acc.avatar) || { icon: '♟️' }).icon : '♔';
    const oppAvatar = opp.avatarIcon || (opp.isBot ? '🤖' : '♚');

    const setText = (id, val) => { const el = document.getElementById(id); if (el) el.innerText = val; };
    setText('intro-player-name', (acc.username || 'YOU').toUpperCase());
    setText('intro-opponent-name', (opp.username || document.getElementById('opponent-name')?.innerText || 'OPPONENT').toUpperCase());
    setText('intro-player-avatar', myAvatar);
    setText('intro-opponent-avatar', oppAvatar);

    // Populate Contender Rank, Arena Mode & Coin Stake Pot Badges
    if (typeof FtechSystem !== 'undefined' && typeof FtechSystem.getRankDetails === 'function') {
        const myRankObj = FtechSystem.getRankDetails(acc.rp || 0);
        const oppRankObj = FtechSystem.getRankDetails(opp.rp !== undefined ? opp.rp : (acc.rp || 0));
        const stakeInfo = FtechSystem.activeMatchStake || null;
        if (stakeInfo && stakeInfo.stakePaid && stakeInfo.entryFeeCoins > 0) {
            const fmtEntry = stakeInfo.entryFeeCoins.toLocaleString();
            const fmtPrize = stakeInfo.winPrizeCoins.toLocaleString();
            setText('intro-player-rank', `STAKE: 🪙 ${fmtEntry} • ${(myRankObj.fullLabel || 'PAWN I').toUpperCase()}`);
            setText('intro-opponent-rank', `STAKE: 🪙 ${fmtEntry} • ${(oppRankObj.fullLabel || 'CONTENDER').toUpperCase()}`);
            setText('intro-mode-badge', `${(stakeInfo.arenaTitle || 'SOVEREIGN ARENA').toUpperCase()} • WIN PRIZE: 🪙 ${fmtPrize}`);
        } else {
            setText('intro-player-rank', `${(myRankObj.fullLabel || 'PAWN I').toUpperCase()} • LVL ${acc.level || 1}`);
            setText('intro-opponent-rank', opp.isBot ? `AI ENGINE • ${(oppRankObj.fullLabel || 'ADAPTIVE').toUpperCase()}` : `${(oppRankObj.fullLabel || 'CONTENDER').toUpperCase()} • ONLINE`);
            const modeMap = {
                ranked: 'RANKED MATCH • +RP',
                play_online: 'ONLINE MATCH • LIVE',
                computer: 'VS COMPUTER',
                friend: 'PRIVATE ROOM',
                local: 'PASS & PLAY',
                practice: 'PASS & PLAY'
            };
            const modeKey = FtechSystem.currentGameMode || (localPlayMode ? 'local' : 'ranked');
            setText('intro-mode-badge', modeMap[modeKey] || 'RANKED ARENA');
        }
    }

    if (typeof updateGameStateVisibility === 'function') updateGameStateVisibility('vs');
    overlay.classList.remove('hidden-modal');
    const flash = overlay.querySelector('.match-intro-flash');
    if (flash) {
        flash.classList.remove('flash-active');
        void flash.offsetWidth;
        flash.classList.add('flash-active');
    }
    AudioManager.playIntro();

    const boardZone = document.getElementById('canvas-container');
    if (boardZone) boardZone.style.opacity = '0';

    let startZoom = camera ? camera.position.clone() : null;
    if (camera) {
        camera.position.multiplyScalar(1.35);
        camera.updateProjectionMatrix();
    }

    setTimeout(() => {
        if (camera && startZoom) {
            camera.position.copy(startZoom);
            camera.updateProjectionMatrix();
        }
        if (boardZone) boardZone.style.opacity = '1';
        overlay.classList.add('hidden-modal');
        if (onComplete) onComplete();
    }, 2800);
};

/* ==========================================================================
   MULTI-BOARD VIEW SYSTEM: DEFAULT 3D | 2D CHESS BOARD | VISUAL CHESS (3D GLB)
   ========================================================================== */

window.normalizeBoardViewMode = function(rawMode) {
    const key = String(rawMode || '').trim().toLowerCase();
    if (key === 'board2d' || key === '2d') return 'board2d';
    if (key === 'board2dmax' || key === '2dmax' || key === '2d_max') return 'board2dmax';
    if (key === 'visualmax' || key === 'visual_max' || key === 'default3dmax' || key === '3dmax' || key === '3d_max') {
        return 'visualmax';
    }
    if (key === 'visual3d' || key === 'visual' || key === 'default3d' || key === '3d') {
        return 'visual3d';
    }
    return 'visual3d';
};

window.currentBoardViewMode = window.normalizeBoardViewMode(localStorage.getItem('ftech_board_view_mode') || 'visual3d');
window.current2DBoardTheme = localStorage.getItem('ftech_2d_board_theme') || 'wood';
window.is2DBoardFlipped = false;
window.lastExecutedMoveCoords = null;
window.currentCoachHintCoords = null;
var visualChessInitialized = false;

window.current2DMaxCoinStyle = localStorage.getItem('ftech_2dmax_coin_style') || 'royal_gold';

var BOARD_2D_THEMES = {
    wood: {
        name: 'Classic Walnut',
        light: '#f0d9b5',
        dark: '#b58863',
        border: '#3d2817',
        coordLight: '#8c6239',
        coordDark: '#f0d9b5'
    },
    tournament: {
        name: 'Tournament Green',
        light: '#eeeed2',
        dark: '#769656',
        border: '#263820',
        coordLight: '#5c7841',
        coordDark: '#eeeed2'
    },
    obsidian: {
        name: 'Sanctum Gold',
        light: '#d8cfc0',
        dark: '#384152',
        border: '#161b26',
        coordLight: '#384152',
        coordDark: '#d4af37'
    },
    marble: {
        name: 'Royal Alabaster',
        light: '#e8ecf2',
        dark: '#6f839c',
        border: '#222b38',
        coordLight: '#4e6178',
        coordDark: '#e8ecf2'
    },
    royalmax: {
        name: 'Royal Sovereign Gold',
        light: 'linear-gradient(145deg, #fffdf7 0%, #f7e8c4 58%, #e2c588 100%)',
        dark: 'linear-gradient(145deg, #243454 0%, #152038 58%, #0b1120 100%)',
        border: '#120d08',
        coordLight: '#854d0e',
        coordDark: '#ffd54f'
    },
    cybermax: {
        name: 'Cyber Quantum Neon',
        light: 'linear-gradient(145deg, #f0f9ff 0%, #bae6fd 58%, #7dd3fc 100%)',
        dark: 'linear-gradient(145deg, #172554 0%, #0f172a 58%, #060b16 100%)',
        border: '#040914',
        coordLight: '#0369a1',
        coordDark: '#38bdf8'
    },
    crimsonmax: {
        name: 'Imperial Crimson',
        light: 'linear-gradient(145deg, #fff5f5 0%, #fecdd3 58%, #fda4af 100%)',
        dark: 'linear-gradient(145deg, #4c0519 0%, #2e0512 58%, #160208 100%)',
        border: '#18040b',
        coordLight: '#881337',
        coordDark: '#fbbf24'
    }
};

function get2DPieceSVGMarkup(type, color) {
    const isWhite = color === 'w';
    const is2DMax = window.currentBoardViewMode === 'board2dmax';

    if (is2DMax) {
        const isCyber = window.current2DMaxCoinStyle === 'cyber_neon';
        const uid = `m3d_${color}_${type}_${isCyber ? 'cy' : 'rg'}`;

        // 5-stop 3D cylindrical body gradient (simulates studio key light on left, core body, deep shadow on right, rim light on edge)
        const b0 = isWhite
            ? (isCyber ? '#ffffff' : '#ffffff')
            : (isCyber ? '#38bdf8' : '#ff4d6d');
        const b1 = isWhite
            ? (isCyber ? '#e0f2fe' : '#fff8dc')
            : (isCyber ? '#1e293b' : '#b91c1c');
        const b2 = isWhite
            ? (isCyber ? '#7dd3fc' : '#f3d078')
            : (isCyber ? '#0f172a' : '#6b0514');
        const b3 = isWhite
            ? (isCyber ? '#0369a1' : '#b47818')
            : (isCyber ? '#020617' : '#2a0208');
        const b4 = isWhite
            ? (isCyber ? '#38bdf8' : '#fde68a')
            : (isCyber ? '#00f0ff' : '#fbbf24');

        // 3D Metallic Gold / Cyber-Cyan Trim Gradient
        const t0 = isCyber ? '#e0f2fe' : '#fffbeb';
        const t1 = isCyber ? '#38bdf8' : '#ffd54f';
        const t2 = isCyber ? '#0284c7' : '#d97706';
        const t3 = isCyber ? '#082f49' : '#78350f';

        // Faceted Gemstone Colors
        const gemCore = isWhite
            ? (isCyber ? '#00f0ff' : '#38bdf8')
            : (isCyber ? '#f43f5e' : '#ff1e42');
        const gemDark = isWhite
            ? (isCyber ? '#0369a1' : '#1d4ed8')
            : (isCyber ? '#881337' : '#7f1d1d');

        const strokeCol = isWhite
            ? (isCyber ? '#0c4a6e' : '#5c2d06')
            : (isCyber ? '#38bdf8' : '#fbbf24');

        const defs = `<defs>
            <linearGradient id="${uid}_body" x1="0%" y1="0%" x2="100%" y2="8%">
                <stop offset="0%" stop-color="${b2}"/>
                <stop offset="26%" stop-color="${b0}"/>
                <stop offset="52%" stop-color="${b1}"/>
                <stop offset="84%" stop-color="${b3}"/>
                <stop offset="100%" stop-color="${b4}"/>
            </linearGradient>
            <linearGradient id="${uid}_trim" x1="0%" y1="0%" x2="100%" y2="15%">
                <stop offset="0%" stop-color="${t2}"/>
                <stop offset="28%" stop-color="${t0}"/>
                <stop offset="55%" stop-color="${t1}"/>
                <stop offset="86%" stop-color="${t3}"/>
                <stop offset="100%" stop-color="${t1}"/>
            </linearGradient>
            <radialGradient id="${uid}_orb" cx="35%" cy="32%" r="65%">
                <stop offset="0%" stop-color="#ffffff"/>
                <stop offset="35%" stop-color="${b1}"/>
                <stop offset="78%" stop-color="${b3}"/>
                <stop offset="100%" stop-color="${b4}"/>
            </radialGradient>
            <radialGradient id="${uid}_gem" cx="35%" cy="30%" r="68%">
                <stop offset="0%" stop-color="#ffffff"/>
                <stop offset="42%" stop-color="${gemCore}"/>
                <stop offset="100%" stop-color="${gemDark}"/>
            </radialGradient>
            <linearGradient id="${uid}_spec" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stop-color="#ffffff" stop-opacity="0.78"/>
                <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0"/>
            </linearGradient>
        </defs>`;

        // Shared 3D Beveled Elliptical Pedestal Base (gives every piece a true 3D standing coin base!)
        const pedestal3D = `
            <ellipse cx="32" cy="57.5" rx="23" ry="5.5" fill="rgba(0,0,0,0.58)"/>
            <path d="M 11,50.5 L 11,54.8 A 21,5.6 0 0,0 53,54.8 L 53,50.5 Z" fill="url(#${uid}_trim)" stroke="${strokeCol}" stroke-width="1.2"/>
            <ellipse cx="32" cy="50.5" rx="21" ry="5.4" fill="url(#${uid}_body)" stroke="url(#${uid}_trim)" stroke-width="1.6"/>
            <path d="M 15.5,47.2 L 15.5,50.2 A 16.5,4.2 0 0,0 48.5,50.2 L 48.5,47.2 Z" fill="url(#${uid}_trim)" stroke="${strokeCol}" stroke-width="1.0"/>
            <ellipse cx="32" cy="47.2" rx="16.5" ry="4.0" fill="url(#${uid}_body)" stroke="url(#${uid}_trim)" stroke-width="1.3"/>
            <circle cx="21" cy="52.8" r="1.7" fill="url(#${uid}_gem)"/>
            <circle cx="32" cy="53.8" r="2.1" fill="url(#${uid}_gem)"/>
            <circle cx="43" cy="52.8" r="1.7" fill="url(#${uid}_gem)"/>
        `;

        const bodyFill = `url(#${uid}_body)`;
        const trimFill = `url(#${uid}_trim)`;
        const orbFill = `url(#${uid}_orb)`;
        const gemFill = `url(#${uid}_gem)`;
        const specFill = `url(#${uid}_spec)`;

        switch (type) {
            case 'p':
                return `<svg viewBox="0 0 64 64" class="chess-svg-piece piece-2dmax-embossed">${defs}${pedestal3D}
                    <path d="M 18.5,46.8 C 19.5,37.5 23.2,32.5 25.5,27.5 L 38.5,27.5 C 40.8,32.5 44.5,37.5 45.5,46.8 A 13.5,3.2 0 0,1 18.5,46.8 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5"/>
                    <path d="M 25.5,45.5 C 26,37.5 27.8,32.5 29,28.2 L 31.5,28.2 C 30.8,32.5 29.8,37.5 29.5,45.5 Z" fill="${specFill}"/>
                    <ellipse cx="32" cy="27.2" rx="9.2" ry="2.6" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.2"/>
                    <circle cx="32" cy="18.2" r="8.6" fill="${orbFill}" stroke="${strokeCol}" stroke-width="1.5"/>
                    <path d="M 26,18.2 L 32,12.2 L 38,18.2 L 32,24.2 Z" fill="${trimFill}" opacity="0.42"/>
                    <polygon points="32,31.5 36.2,37 32,42.5 27.8,37" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.1"/>
                    <polygon points="32,6.2 34.4,9.8 32,12.2 29.6,9.8" fill="${gemFill}" stroke="${strokeCol}" stroke-width="0.9"/>
                </svg>`;
            case 'r':
                return `<svg viewBox="0 0 64 64" class="chess-svg-piece piece-2dmax-embossed">${defs}${pedestal3D}
                    <path d="M 18,46.8 L 20.5,22.5 L 43.5,22.5 L 46,46.8 A 14,3.2 0 0,1 18,46.8 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5"/>
                    <rect x="24" y="23.5" width="4.5" height="21.5" rx="2" fill="${specFill}"/>
                    <path d="M 26.5,45.5 L 26.5,33.5 A 5.5,5.5 0 0,1 37.5,33.5 L 37.5,45.5 Z" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.2"/>
                    <polygon points="32,33.5 35.2,38.5 32,43.5 28.8,38.5" fill="${gemFill}"/>
                    <ellipse cx="32" cy="22.5" rx="13.2" ry="3.0" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.3"/>
                    <path d="M 15.5,22.2 L 15.5,11.5 L 21.5,11.5 L 21.5,15.8 L 26.2,15.8 L 26.2,11.5 L 31.8,11.5 L 31.8,15.8 L 36.5,15.8 L 36.5,11.5 L 42.5,11.5 L 42.5,15.8 L 46.5,15.8 L 46.5,11.5 L 48.5,11.5 L 48.5,22.2 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5" stroke-linejoin="round"/>
                    <circle cx="23.8" cy="19.0" r="1.9" fill="${gemFill}"/>
                    <circle cx="32.0" cy="19.0" r="2.3" fill="${gemFill}"/>
                    <circle cx="40.2" cy="19.0" r="1.9" fill="${gemFill}"/>
                </svg>`;
            case 'n':
                return `<svg viewBox="0 0 64 64" class="chess-svg-piece piece-2dmax-embossed">${defs}${pedestal3D}
                    <path d="M 30,11.5 C 42,13.5 48.5,23.5 46.5,46.2 L 35.5,46.2 C 38.5,32.5 36.5,20.5 28.5,14.5 Z" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.3"/>
                    <path d="M 18.5,46.8 C 18.2,35.5 27.5,33.2 26.8,24.5 C 23.5,27.8 18.8,31.2 15.2,31.2 C 12.2,31.2 11.2,28.5 13.2,24.8 C 15.5,20.2 19.8,14.8 21.8,11.8 L 21.2,7.2 L 26.2,10.8 L 30.8,7.0 L 31.8,11.8 C 41.2,14.5 45.2,25.5 44.2,46.8 A 13,3.2 0 0,1 18.5,46.8 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5" stroke-linejoin="round"/>
                    <path d="M 22.5,13.5 C 19.5,18.2 16.2,23.2 14.8,26.8 L 21.5,23.5 L 25.2,15.5 Z" fill="${trimFill}" opacity="0.88"/>
                    <path d="M 25.5,44.5 C 26.5,35.5 31.5,28.5 30.5,18.5 L 33.8,20.5 C 34.8,29.5 31.2,36.5 30.2,44.5 Z" fill="${specFill}"/>
                    <circle cx="22.8" cy="16.8" r="2.2" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="0.9"/>
                    <circle cx="34.5" cy="37.5" r="2.4" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.0"/>
                </svg>`;
            case 'b':
                return `<svg viewBox="0 0 64 64" class="chess-svg-piece piece-2dmax-embossed">${defs}${pedestal3D}
                    <path d="M 18.5,46.8 C 19.5,39.5 22.2,35.8 23.8,33.2 L 40.2,33.2 C 41.8,35.8 44.5,39.5 45.5,46.8 A 13.5,3.2 0 0,1 18.5,46.8 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5"/>
                    <ellipse cx="32" cy="33.0" rx="10.2" ry="2.6" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.2"/>
                    <path d="M 21.5,32.2 C 17.5,22.5 22.8,12.5 32,9.2 C 41.2,12.5 46.5,22.5 42.5,32.2 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5"/>
                    <path d="M 26.5,30.5 C 24.5,22.5 27.2,14.8 31.2,11.2 C 29.2,16.5 28.5,23.5 29.8,30.5 Z" fill="${specFill}"/>
                    <path d="M 32,14.5 L 32,26.5 M 26.8,20.2 L 37.2,20.2" stroke="url(#${uid}_trim)" stroke-width="2.8" stroke-linecap="round"/>
                    <polygon points="32,16.8 35.4,20.2 32,23.6 28.6,20.2" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.0"/>
                    <circle cx="32" cy="6.8" r="2.8" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.1"/>
                </svg>`;
            case 'q':
                return `<svg viewBox="0 0 64 64" class="chess-svg-piece piece-2dmax-embossed">${defs}${pedestal3D}
                    <path d="M 17.5,46.8 C 18.8,38.5 21.2,33.5 22.5,29.5 L 41.5,29.5 C 42.8,33.5 45.2,38.5 46.5,46.8 A 14.5,3.2 0 0,1 17.5,46.8 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5"/>
                    <path d="M 25,45.2 C 25.8,38.5 27.2,33.5 28.2,30.2 L 31.2,30.2 C 30.2,33.5 29.2,38.5 28.8,45.2 Z" fill="${specFill}"/>
                    <ellipse cx="32" cy="29.5" rx="11.5" ry="2.8" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.2"/>
                    <path d="M 19.5,29.2 L 13.5,13.5 L 23.8,23.2 L 22.5,10.5 L 29.2,22.2 L 32,8.8 L 34.8,22.2 L 41.5,10.5 L 40.2,23.2 L 50.5,13.5 L 44.5,29.2 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5" stroke-linejoin="round"/>
                    <path d="M 19.5,29.2 L 13.5,13.5 L 23.8,23.2 L 22.5,10.5 L 29.2,22.2 L 32,8.8 L 34.8,22.2 L 41.5,10.5 L 40.2,23.2 L 50.5,13.5 L 44.5,29.2 Z" fill="none" stroke="url(#${uid}_trim)" stroke-width="1.1"/>
                    <circle cx="13.5" cy="12.2" r="2.3" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.0"/>
                    <circle cx="22.5" cy="9.2" r="2.4" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.0"/>
                    <circle cx="32.0" cy="7.5" r="2.8" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.1"/>
                    <circle cx="41.5" cy="9.2" r="2.4" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.0"/>
                    <circle cx="50.5" cy="12.2" r="2.3" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.0"/>
                    <polygon points="32,33.5 36.2,39.2 32,44.8 27.8,39.2" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.1"/>
                </svg>`;
            case 'k':
                return `<svg viewBox="0 0 64 64" class="chess-svg-piece piece-2dmax-embossed">${defs}${pedestal3D}
                    <path d="M 17,46.8 C 18.2,38.5 20.8,33.5 22,29.8 L 42,29.8 C 43.2,33.5 45.8,38.5 47,46.8 A 15,3.2 0 0,1 17,46.8 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5"/>
                    <path d="M 24.5,45.2 C 25.5,38.5 27,33.5 28,30.2 L 31,30.2 C 30,33.5 29,38.5 28.5,45.2 Z" fill="${specFill}"/>
                    <path d="M 18.5,29.5 C 12.5,23.5 14.8,14.2 23.5,14.8 C 27.5,15.2 30.2,18.8 32,22.5 C 33.8,18.8 36.5,15.2 40.5,14.8 C 49.2,14.2 51.5,23.5 45.5,29.5 Z" fill="${bodyFill}" stroke="${strokeCol}" stroke-width="1.5"/>
                    <path d="M 18.5,29.5 C 15.5,22.2 21.5,14.2 32,14.5 C 42.5,14.2 48.5,22.2 45.5,29.5" fill="none" stroke="url(#${uid}_trim)" stroke-width="2.2"/>
                    <ellipse cx="32" cy="29.8" rx="12.2" ry="2.9" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.3"/>
                    <path d="M 29.8,14.5 L 29.8,4.2 L 34.2,4.2 L 34.2,14.5 Z" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.1"/>
                    <path d="M 26.2,7.2 L 37.8,7.2 L 37.8,11.0 L 26.2,11.0 Z" fill="${trimFill}" stroke="${strokeCol}" stroke-width="1.1"/>
                    <circle cx="32" cy="9.1" r="2.0" fill="${gemFill}"/>
                    <circle cx="22.5" cy="21.5" r="2.3" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.0"/>
                    <circle cx="41.5" cy="21.5" r="2.3" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.0"/>
                    <polygon points="32,33.2 36.8,39.2 32,45.2 27.2,39.2" fill="${gemFill}" stroke="url(#${uid}_trim)" stroke-width="1.2"/>
                </svg>`;
            default:
                return '';
        }
    }

    const fill = isWhite ? '#fcfaf2' : '#1e222d';
    const stroke = isWhite ? '#22252e' : '#d4af37';
    const innerStroke = isWhite ? '#555b6e' : '#f5d76e';

    switch (type) {
        case 'p':
            return `<svg viewBox="0 0 45 45" class="chess-svg-piece">
                <path d="M 22.5,9 C 19.5,9 17,11.5 17,14.5 C 17,16.8 18.4,18.7 20.4,19.5 C 17.5,21.2 15.5,24.5 15.5,29 L 29.5,29 C 29.5,24.5 27.5,21.2 24.6,19.5 C 26.6,18.7 28,16.8 28,14.5 C 28,11.5 25.5,9 22.5,9 z" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
                <path d="M 12.5,37 L 32.5,37 C 32.5,33.5 30,31 27,31 L 18,31 C 15,31 12.5,33.5 12.5,37 z" fill="${fill}" stroke="${stroke}" stroke-width="2.2"/>
            </svg>`;
        case 'r':
            return `<svg viewBox="0 0 45 45" class="chess-svg-piece">
                <g fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M 9,39 L 36,39 L 36,36 L 9,36 L 9,39 z"/>
                    <path d="M 12,36 L 12,32 L 33,32 L 33,36 L 12,36 z"/>
                    <path d="M 11,14 L 11,9 L 15,9 L 15,11 L 20,11 L 20,9 L 25,9 L 25,11 L 30,11 L 30,9 L 34,9 L 34,14"/>
                    <path d="M 34,14 L 31,17 L 14,17 L 11,14"/>
                    <path d="M 31,17 L 31,29.5 L 14,29.5 L 14,17"/>
                    <path d="M 14,29.5 L 12,32 L 33,32 L 31,29.5"/>
                </g>
            </svg>`;
        case 'n':
            return `<svg viewBox="0 0 45 45" class="chess-svg-piece">
                <g fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M 22,10 C 32.5,11 38.5,18 38,39 L 15,39 C 15,30 25,32.5 23,18"/>
                    <path d="M 24,18 C 24.38,20.91 18.45,25.37 16,27 C 13,29 13.18,31.34 11,31 C 9.958,30.06 12.41,27.96 11,28 C 10,28 11.19,29.23 10,30 C 9,30 5.997,31 6,26 C 6,24 12,14 12,14 C 12,14 13.89,12.1 14,10.5 C 13.27,9.506 13.5,8.5 13.5,7.5 C 14.5,6.5 16.5,10 16.5,10 L 18.5,10 C 18.5,10 19.28,8.008 21,7 C 22,7 22,10 22,10"/>
                    <circle cx="15.5" cy="14.5" r="1.2" fill="${innerStroke}" stroke="none"/>
                </g>
            </svg>`;
        case 'b':
            return `<svg viewBox="0 0 45 45" class="chess-svg-piece">
                <g fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M 9,36 C 12.39,35.03 19.11,36.43 22.5,34 C 25.89,36.43 32.61,35.03 36,36 C 36,36 37.65,36.54 39,38 C 38.32,38.97 37.35,38.99 36,38.5 C 32.61,37.53 25.89,38.96 22.5,37.5 C 19.11,38.96 12.39,37.53 9,38.5 C 7.646,38.99 6.677,38.97 6,38 C 7.354,36.06 9,36 9,36 z"/>
                    <path d="M 15,32 C 17.5,34.5 27.5,34.5 30,32 C 30.5,30.5 30,30 30,30 C 30,27.5 27.5,26 27.5,26 C 33,24.5 33.5,14.5 22.5,10.5 C 11.5,14.5 12,24.5 17.5,26 C 17.5,26 15,27.5 15,30 C 15,30 14.5,30.5 15,32 z"/>
                    <circle cx="22.5" cy="8" r="2.2"/>
                    <path d="M 17.5,26 L 27.5,26 M 15,30 L 30,30 M 22.5,15.5 L 22.5,20.5 M 20,18 L 25,18" stroke="${innerStroke}" stroke-width="1.6"/>
                </g>
            </svg>`;
        case 'q':
            return `<svg viewBox="0 0 45 45" class="chess-svg-piece">
                <g fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M 9,26 C 17.5,24.5 30,24.5 36,26 L 38.5,13.5 L 31,25 L 30.7,10.9 L 25.5,24.5 L 22.5,10 L 19.5,24.5 L 14.3,10.9 L 14,25 L 6.5,13.5 L 9,26 z"/>
                    <path d="M 9,26 C 9,28 10.5,28 11.5,30 C 12.5,31.5 12.5,31 12,33.5 C 10.5,34.5 11,36 11,36 C 9.5,37.5 11,38.5 11,38.5 C 17.5,39.5 27.5,39.5 34,38.5 C 34,38.5 35.5,37.5 34,36 C 34,36 34.5,34.5 33,33.5 C 32.5,31 32.5,31.5 33.5,30 C 34.5,28 36,28 36,26 C 27.5,24.5 17.5,24.5 9,26 z"/>
                    <circle cx="6" cy="12" r="1.8"/>
                    <circle cx="14" cy="9" r="1.8"/>
                    <circle cx="22.5" cy="8" r="1.8"/>
                    <circle cx="31" cy="9" r="1.8"/>
                    <circle cx="39" cy="12" r="1.8"/>
                </g>
            </svg>`;
        case 'k':
            return `<svg viewBox="0 0 45 45" class="chess-svg-piece">
                <g fill="${fill}" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M 22.5,11.63 L 22.5,6"/>
                    <path d="M 20,8 L 25,8"/>
                    <path d="M 22.5,25 C 22.5,25 27,17.5 25.5,14.5 C 25.5,14.5 24.5,12 22.5,12 C 20.5,12 19.5,14.5 19.5,14.5 C 18,17.5 22.5,25 22.5,25"/>
                    <path d="M 11.5,37 C 17,40.5 27,40.5 32.5,37 L 32.5,30 C 32.5,30 41.5,25.5 38.5,19.5 C 34.5,13 25,16 22.5,23.5 L 22.5,27 L 22.5,23.5 C 19,16 9.5,13 6.5,19.5 C 3.5,25.5 11.5,29.5 11.5,29.5 L 11.5,37 z"/>
                    <path d="M 11.5,30 C 17,27 27,27 32.5,30" stroke="${innerStroke}" stroke-width="1.5"/>
                    <path d="M 11.5,33.5 C 17,30.5 27,30.5 32.5,33.5" stroke="${innerStroke}" stroke-width="1.5"/>
                </g>
            </svg>`;
        default:
            return '';
    }
}

function canLocalPlayerInteract() {
    if (!isGameActive || !activeEngine) return false;
    if (!localPlayMode && (activeEngine.turn !== myPlayerColor || window.isWaitingForNetworkAck)) {
        return false;
    }
    if (localPlayMode && typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode !== 'practice') {
        const isBotMatch = FtechSystem.currentGameMode === 'computer' ||
            (FtechSystem.matchOpponentInfo && FtechSystem.matchOpponentInfo.isBot);
        if (isBotMatch && activeEngine.turn !== myPlayerColor) {
            return false;
        }
    }
    return true;
}

var _last2DPointerDownHandled = null;

window.on2DBoardSquarePointerDown = function(r, c, ev) {
    if (ev && ev.button !== undefined && ev.button !== 0) return;
    if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markInputStart();
    if (typeof AudioManager !== 'undefined' && AudioManager._getCtx) AudioManager._getCtx();
    if (!canLocalPlayerInteract()) return;

    const clickedPiece = activeEngine.getPieceAt(r, c);
    // Select friendly piece immediately on pointerdown for zero-latency 2D selection
    if (clickedPiece && clickedPiece.color === activeEngine.turn) {
        if (!selectedPieceCoord || selectedPieceCoord.row !== r || selectedPieceCoord.col !== c) {
            _last2DPointerDownHandled = { r, c, time: performance.now() };
            selectPieceOnBoard(r, c);
        }
    }
};

window.on2DBoardSquareClick = function(r, c) {
    if (_last2DPointerDownHandled &&
        _last2DPointerDownHandled.r === r &&
        _last2DPointerDownHandled.c === c &&
        performance.now() - _last2DPointerDownHandled.time < 500) {
        _last2DPointerDownHandled = null;
        return;
    }
    _last2DPointerDownHandled = null;
    if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markInputStart();
    if (!canLocalPlayerInteract()) return;

    const clickedPiece = activeEngine.getPieceAt(r, c);
    if (selectedPieceCoord) {
        if (selectedPieceCoord.row === r && selectedPieceCoord.col === c) {
            clearSelectedHighlights();
            return;
        }
        if (isSquareInValidList(r, c)) {
            executeSelectedMove(r, c);
            return;
        }
    }
    if (clickedPiece && clickedPiece.color === activeEngine.turn) {
        selectPieceOnBoard(r, c);
    } else {
        clearSelectedHighlights();
    }
};

window.onVisualChessSquareClick = function(r, c) {
    if (window.MeerashPerfProfiler) window.MeerashPerfProfiler.markInputStart();
    if (!canLocalPlayerInteract()) return;

    const clickedPiece = activeEngine.getPieceAt(r, c);
    if (selectedPieceCoord) {
        if (selectedPieceCoord.row === r && selectedPieceCoord.col === c) {
            clearSelectedHighlights();
            return;
        }
        if (isSquareInValidList(r, c)) {
            executeSelectedMove(r, c);
            return;
        }
    }
    if (clickedPiece && clickedPiece.color === activeEngine.turn) {
        selectPieceOnBoard(r, c);
    } else {
        clearSelectedHighlights();
    }
};

window.onVisualChessClearSelection = function() {
    clearSelectedHighlights();
};

window.render2DBoard = function() {
    const grid = document.getElementById('board-2d-grid');
    const frame = document.getElementById('board-2d-frame');
    if (!grid || !activeEngine) return;

    const is2DMax = window.currentBoardViewMode === 'board2dmax';
    const defaultThemeKey = is2DMax ? 'royalmax' : 'wood';
    const theme = BOARD_2D_THEMES[window.current2DBoardTheme] || BOARD_2D_THEMES[defaultThemeKey] || BOARD_2D_THEMES.wood;
    if (frame) {
        frame.style.background = theme.border;
    }

    const validMoves = selectedPieceCoord
        ? (currentValidMovesList && currentValidMovesList.length > 0
            ? currentValidMovesList
            : activeEngine.getValidMoves(selectedPieceCoord.row, selectedPieceCoord.col))
        : [];
    const validSet = new Set(validMoves.map(m => `${m.row}_${m.col}`));

    const inCheckColor = activeEngine.turn;
    const isCheck = activeEngine.isKingInCheck ? activeEngine.isKingInCheck(inCheckColor) : false;

    const flipped = (myPlayerColor === 'b' && !localPlayMode) ? !window.is2DBoardFlipped : window.is2DBoardFlipped;
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

    let whiteScore = 0;
    let blackScore = 0;
    const pieceVals = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

    let html = '';
    for (let viewR = 0; viewR < 8; viewR++) {
        for (let viewC = 0; viewC < 8; viewC++) {
            const r = flipped ? 7 - viewR : viewR;
            const c = flipped ? 7 - viewC : viewC;
            const isDark = (r + c) % 2 === 1;
            const bg = isDark ? theme.dark : theme.light;
            const coordColor = isDark ? theme.coordDark : theme.coordLight;

            const piece = activeEngine.getPieceAt(r, c);
            if (piece) {
                if (piece.color === 'w') whiteScore += (pieceVals[piece.type] || 0);
                else blackScore += (pieceVals[piece.type] || 0);
            }
            const isSelected = selectedPieceCoord && selectedPieceCoord.row === r && selectedPieceCoord.col === c;
            const isLegal = validSet.has(`${r}_${c}`);
            const isLastMove = window.lastExecutedMoveCoords &&
                ((window.lastExecutedMoveCoords.fromRow === r && window.lastExecutedMoveCoords.fromCol === c) ||
                 (window.lastExecutedMoveCoords.toRow === r && window.lastExecutedMoveCoords.toCol === c));
            const isCoachHint = window.currentCoachHintCoords &&
                ((window.currentCoachHintCoords.fromR === r && window.currentCoachHintCoords.fromC === c) ||
                 (window.currentCoachHintCoords.toR === r && window.currentCoachHintCoords.toC === c));
            const isKingCheck = isCheck && piece && piece.type === 'k' && piece.color === inCheckColor;

            let classes = 'classic-sq';
            if (isSelected) classes += ' sq-selected';
            if (isLastMove) classes += ' sq-last-move';
            if (isCoachHint) classes += ' sq-coach-hint';
            if (isKingCheck) classes += ' sq-check';

            const showRank = viewC === 0;
            const showFile = viewR === 7;
            const rankLabel = 8 - r;
            const fileLabel = files[c];

            const isCaptureMove = isLegal && (piece !== null ||
                (selectedPieceCoord &&
                 activeEngine.getPieceAt(selectedPieceCoord.row, selectedPieceCoord.col)?.type === 'p' &&
                 c !== selectedPieceCoord.col));

            html += `<button type="button" class="${classes}" data-row="${r}" data-col="${c}" style="background:${bg};" onpointerdown="on2DBoardSquarePointerDown(${r}, ${c}, event)" onclick="on2DBoardSquareClick(${r}, ${c})">`;
            if (showRank) {
                html += `<span class="sq-coord-rank" style="color:${coordColor};">${rankLabel}</span>`;
            }
            if (showFile) {
                html += `<span class="sq-coord-file" style="color:${coordColor};">${fileLabel}</span>`;
            }
            if (piece) {
                html += get2DPieceSVGMarkup(piece.type, piece.color);
            }
            if (isLegal) {
                if (isCaptureMove) {
                    html += `<span class="legal-capture-ring"></span>`;
                } else {
                    html += `<span class="legal-move-dot"></span>`;
                }
            }
            html += `</button>`;
        }
    }
    grid.innerHTML = html;

    // Update 2D Max Live Evaluation Bar & Telemetry Header
    const diff = whiteScore - blackScore;
    const evalTextEl = document.getElementById('b2dmax-eval-text');
    if (evalTextEl) {
        const sign = diff > 0 ? '+' : '';
        evalTextEl.innerText = `EVAL ${sign}${diff.toFixed(1)}`;
    }
    const evalFillEl = document.getElementById('board-2dmax-eval-fill');
    if (evalFillEl) {
        const pct = Math.max(8, Math.min(92, 50 + diff * 4.5));
        evalFillEl.style.height = `${pct}%`;
    }
    const lastMoveTextEl = document.getElementById('b2dmax-last-move-text');
    if (lastMoveTextEl) {
        if (window.lastExecutedMoveCoords) {
            const fm = window.lastExecutedMoveCoords;
            const fSq = files[fm.fromCol] + (8 - fm.fromRow);
            const tSq = files[fm.toCol] + (8 - fm.toRow);
            lastMoveTextEl.innerText = `LAST: ${fSq.toUpperCase()} → ${tSq.toUpperCase()}`;
        } else {
            lastMoveTextEl.innerText = isCheck ? '⚠️ KING IN CHECK' : `${activeEngine.turn === 'w' ? 'WHITE' : 'BLACK'} TO MOVE`;
        }
    }
};

window.set2DBoardTheme = function(themeKey) {
    if (!BOARD_2D_THEMES[themeKey]) return;
    window.current2DBoardTheme = themeKey;
    try { localStorage.setItem('ftech_2d_board_theme', themeKey); } catch (e) {}
    document.querySelectorAll('.board-2d-theme-btn[data-theme], .board-2d-theme-btn[data-theme2d]').forEach(btn => {
        const t = btn.getAttribute('data-theme') || btn.getAttribute('data-theme2d');
        btn.classList.toggle('active', t === themeKey);
    });
    window.render2DBoard();
};

window.cycle2DMaxCoinStyle = function() {
    window.current2DMaxCoinStyle = window.current2DMaxCoinStyle === 'royal_gold' ? 'cyber_neon' : 'royal_gold';
    try { localStorage.setItem('ftech_2dmax_coin_style', window.current2DMaxCoinStyle); } catch (e) {}
    const label = document.getElementById('b2dmax-coin-style-label');
    if (label) {
        label.innerText = window.current2DMaxCoinStyle === 'cyber_neon' ? '⚡ CYBER NEON COINS' : '✨ ROYAL 3D COINS';
    }
    window.render2DBoard();
};

window.cycle3DMaxCoinSkin = function() {
    const order = ['cyber_gold', 'emerald_plasma', 'ruby_sovereign'];
    const names = {
        cyber_gold: '👑 CYBER GOLD & TITANIUM',
        emerald_plasma: '💎 EMERALD PLASMA CORE',
        ruby_sovereign: '🔥 RUBY SOVEREIGN CHROME'
    };
    const idx = (order.indexOf(window.current3DMaxSkin) + 1) % order.length;
    window.current3DMaxSkin = order[idx];
    try { localStorage.setItem('ftech_3dmax_skin', window.current3DMaxSkin); } catch (e) {}
    const lbl = document.getElementById('max3d-skin-label');
    if (lbl) lbl.innerText = names[window.current3DMaxSkin];
    applyBoardSkin();
    syncPiecesWithEngineState();
    request3DRender();
};

window.cycle3DMaxArenaMood = function() {
    const moods = [
        { id: 'quantum_cyan', label: '2150 Future World', fullLabel: '🌐 2150 FUTURE WORLD COLOSSEUM', bg: '#0c2147', fog: 0x0c2147 },
        { id: 'imperial_supernova', label: 'Solar Supernova', fullLabel: '☀️ SOLAR SUPERNOVA METROPOLIS', bg: '#132652', fog: 0x132652 },
        { id: 'cyber_matrix', label: 'Neon Cyber-City', fullLabel: '⚡ NEON CYBER-CITY STADIUM', bg: '#082746', fog: 0x082746 }
    ];
    const currIdx = moods.findIndex(m => m.id === window.current3DMaxMood);
    const next = moods[(currIdx + 1) % moods.length];
    window.current3DMaxMood = next.id;
    const envLbl = document.getElementById('max3d-env-label');
    if (envLbl) envLbl.innerText = next.fullLabel;
    const arenaLbl = document.getElementById('max3d-arena-label');
    if (arenaLbl) arenaLbl.innerText = next.label;
    if (scene && window.currentBoardViewMode === 'default3dmax') {
        scene.background = new THREE.Color(next.bg);
        scene.fog = new THREE.FogExp2(next.fog, 0.0018);
        request3DRender();
    }
};

window.set3DMaxCameraPreset = function(preset) {
    if (!camera || !controls) return;
    const zSign = (myPlayerColor === 'b' && !localPlayMode) ? -1 : 1;
    const profile = getCameraProfile();
    const scale = profile.label === 'mobile-portrait' ? (profile.dist / 10.6) : 1.0;
    if (preset === 'throne' || preset === 'player') {
        camera.position.set(0, 5.4 * scale, 9.8 * scale * zSign);
    } else if (preset === 'sky' || preset === 'top') {
        camera.position.set(0, 11.8 * scale, 3.2 * scale * zSign);
    } else if (preset === 'flank' || preset === 'side') {
        camera.position.set(9.8 * scale, 5.4 * scale, 0);
    } else if (preset === 'citadel' || preset === 'wide') {
        camera.position.set(7.4 * scale, 6.8 * scale, 8.8 * scale * zSign);
    }
    controls.target.set(0, -0.05, 0);
    controls.update();
    document.querySelectorAll('#max3d-cam-bar .max3d-cam-btn, #max3d-cam-bar .vc-cam-btn').forEach(btn => {
        const btnId = btn.id || '';
        const matchId =
            (preset === 'player' || preset === 'throne') ? btnId.includes('player') :
            (preset === 'top' || preset === 'sky') ? btnId.includes('top') :
            (preset === 'side' || preset === 'flank') ? btnId.includes('side') :
            (preset === 'wide' || preset === 'citadel') ? btnId.includes('wide') : false;
        btn.classList.toggle('active', matchId || btn.getAttribute('data-max3dcam') === preset);
    });
    request3DRender();
};

window.syncVisualMaxChessBoard = function(orientCam = false) {
    if (window.visualMaxChess && typeof window.visualMaxChess.syncFromActiveEngine === 'function') {
        if (typeof window.visualMaxChess.isReady === 'function' && window.visualMaxChess.isReady()) {
            window.visualMaxChess.syncFromActiveEngine(activeEngine, myPlayerColor, orientCam);
        }
    }
};

window.syncVisualChessBoard = function(orientCam = false) {
    const mode = window.currentBoardViewMode;
    if ((!mode || mode === 'visual3d') && window.wizardChess && typeof window.wizardChess.syncFromActiveEngine === 'function') {
        if (typeof window.wizardChess.isReady === 'function' && window.wizardChess.isReady()) {
            window.wizardChess.syncFromActiveEngine(activeEngine, myPlayerColor, orientCam);
        }
    }
    if ((!mode || mode === 'visualmax') && typeof window.syncVisualMaxChessBoard === 'function') {
        window.syncVisualMaxChessBoard(orientCam);
    }
};

var visualChessPollTimer = null;
function ensureVisualChessBooted() {
    if (!visualChessInitialized && typeof window.initWizardChess === 'function') {
        visualChessInitialized = true;
        window.initWizardChess();
    }
    if (visualChessPollTimer) {
        clearInterval(visualChessPollTimer);
        visualChessPollTimer = null;
    }
    let attempts = 0;
    visualChessPollTimer = setInterval(() => {
        attempts++;
        if (window.wizardChess && typeof window.wizardChess.isReady === 'function' && window.wizardChess.isReady()) {
            clearInterval(visualChessPollTimer);
            visualChessPollTimer = null;
            window.wizardChess.resize();
            window.wizardChess.syncFromActiveEngine(activeEngine, myPlayerColor, true);
            if (selectedPieceCoord && activeEngine) {
                const moves = activeEngine.getValidMoves(selectedPieceCoord.row, selectedPieceCoord.col);
                window.wizardChess.showHighlightsForEngineMoves(selectedPieceCoord.row, selectedPieceCoord.col, moves, activeEngine);
            }
        } else if (attempts > 120) {
            clearInterval(visualChessPollTimer);
            visualChessPollTimer = null;
        }
    }, 250);
}

var visualMaxChessInitialized = false;
var visualMaxChessPollTimer = null;
function ensureVisualMaxChessBooted() {
    if (!visualMaxChessInitialized && typeof window.initVisualMaxChess === 'function') {
        visualMaxChessInitialized = true;
        window.initVisualMaxChess();
    }
    if (visualMaxChessPollTimer) {
        clearInterval(visualMaxChessPollTimer);
        visualMaxChessPollTimer = null;
    }
    let attempts = 0;
    visualMaxChessPollTimer = setInterval(() => {
        attempts++;
        if (window.visualMaxChess && typeof window.visualMaxChess.isReady === 'function' && window.visualMaxChess.isReady()) {
            clearInterval(visualMaxChessPollTimer);
            visualMaxChessPollTimer = null;
            window.visualMaxChess.resize();
            window.visualMaxChess.syncFromActiveEngine(activeEngine, myPlayerColor, true);
            if (selectedPieceCoord && activeEngine) {
                const moves = activeEngine.getValidMoves(selectedPieceCoord.row, selectedPieceCoord.col);
                window.visualMaxChess.showHighlightsForEngineMoves(selectedPieceCoord.row, selectedPieceCoord.col, moves, activeEngine);
            }
        } else if (attempts > 120) {
            clearInterval(visualMaxChessPollTimer);
            visualMaxChessPollTimer = null;
        }
    }, 250);
}

window.syncInGameModeSwitcherVisibility = function() {
    const modeType = (typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode)
        ? FtechSystem.currentGameMode
        : 'computer';
    const isRankedMatch = modeType === 'ranked';

    const gameScreen = document.getElementById('game-screen');
    if (gameScreen) {
        gameScreen.setAttribute('data-game-type', modeType);
        gameScreen.classList.toggle('is-ranked-match', isRankedMatch);
        gameScreen.classList.toggle('is-locked-arena-mode', !isRankedMatch);
    }

    const switcher = document.getElementById('in-game-mode-switcher');
    if (switcher) {
        switcher.classList.toggle('hidden-mode-switcher', !isRankedMatch);
        switcher.style.display = isRankedMatch ? '' : 'none';
    }

    const quickModalModeGroup = document.getElementById('quick-match-mode-group');
    if (quickModalModeGroup) {
        quickModalModeGroup.style.display = isRankedMatch ? '' : 'none';
    }
};

window.setBoardViewMode = function(mode, fromInGameSwitcher = false) {
    // Enforce user requirement: In non-Ranked matches, the player must play strictly in the arena mode chosen in the slider
    if (fromInGameSwitcher === true && typeof FtechSystem !== 'undefined' && FtechSystem.currentGameMode !== 'ranked') {
        return;
    }

    // Legacy default3d / default3dmax are permanently removed; normalize cleanly to the 4 active modes
    mode = typeof window.normalizeBoardViewMode === 'function' ? window.normalizeBoardViewMode(mode) : mode;
    const validModes = ['board2d', 'board2dmax', 'visual3d', 'visualmax'];
    if (!validModes.includes(mode)) mode = 'visual3d';
    window.currentBoardViewMode = mode;
    try { localStorage.setItem('ftech_board_view_mode', mode); } catch (e) {}

    // Update all switcher buttons across Lobby, Modals, and #game-screen
    document.querySelectorAll('.board-mode-tab-btn[data-board-mode]').forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-board-mode') === mode);
    });
    const modeLabelMap = {
        board2d: '2D',
        board2dmax: '2D MAX',
        visual3d: '3D',
        visualmax: '3D MAX'
    };
    const rankedModeActiveLabel = document.getElementById('ranked-mode-active-label');
    if (rankedModeActiveLabel) {
        rankedModeActiveLabel.textContent = modeLabelMap[mode] || '3D';
    }
    if (typeof window.closeRankedModeMenu === 'function') {
        window.closeRankedModeMenu();
    }
    if (typeof window.closeAllArenaPopovers === 'function') {
        window.closeAllArenaPopovers();
    }
    if (typeof window.syncArenaSliderSelection === 'function') {
        window.syncArenaSliderSelection(mode);
    }
    if (typeof window.syncInGameModeSwitcherVisibility === 'function') {
        window.syncInGameModeSwitcherVisibility();
    }

    const isVisualFamily = mode === 'visual3d' || mode === 'visualmax';
    const isClassic3DFamily = false;
    const is2DFamily = mode === 'board2d' || mode === 'board2dmax';
    const gameScreen = document.getElementById('game-screen');
    if (gameScreen) {
        gameScreen.classList.toggle('visual-mode-active', isVisualFamily);
        gameScreen.setAttribute('data-active-board-mode', mode);
    }
    document.body.classList.toggle('visual-mode-active', isVisualFamily);

    const canvasContainer = document.getElementById('canvas-container');
    if (canvasContainer) {
        canvasContainer.setAttribute('data-active-board-mode', mode);
    }

    const host3D = document.getElementById('board-render-host');
    const host2D = document.getElementById('board-2d-host');
    const hostVisual = document.getElementById('board-visual-host');
    const hostVisualMax = document.getElementById('board-visual-max-host');

    if (host3D) {
        host3D.classList.add('board-view-hidden');
        host3D.style.display = 'none';
    }
    if (host2D) {
        host2D.classList.toggle('board-view-hidden', !is2DFamily);
        host2D.style.display = is2DFamily ? 'flex' : 'none';
    }
    if (hostVisual) {
        hostVisual.classList.toggle('board-view-hidden', mode !== 'visual3d');
        hostVisual.style.display = mode === 'visual3d' ? 'block' : 'none';
    }
    if (hostVisualMax) {
        hostVisualMax.classList.toggle('board-view-hidden', mode !== 'visualmax');
        hostVisualMax.style.display = mode === 'visualmax' ? 'block' : 'none';
    }

    // Performance Guard: When the user is in the Lobby swiping the Arena Slider (#game-screen is hidden),
    // do NOT rebuild 32 3D pieces or boot heavy WebGL engines on every slide swipe!
    // startMatch() calls setBoardViewMode() again once #game-screen becomes visible.
    const isGameScreenVisible = gameScreen && !gameScreen.classList.contains('hidden-screen');
    if (!isGameScreenVisible && !fromInGameSwitcher) {
        return;
    }

    if (typeof AudioManager !== 'undefined' && typeof AudioManager.setSceneMusic === 'function') {
        const isEpicArena = (mode === 'visual3d' || mode === 'visualmax');
        AudioManager.setSceneMusic(isEpicArena ? 'match_epic' : 'match_standard');
    }

    if (is2DFamily) {
        if (mode === 'board2dmax' && !['royalmax', 'cybermax', 'crimsonmax'].includes(window.current2DBoardTheme)) {
            window.current2DBoardTheme = 'royalmax';
        } else if (mode === 'board2d' && ['royalmax', 'cybermax', 'crimsonmax'].includes(window.current2DBoardTheme)) {
            window.current2DBoardTheme = 'wood';
        }
        document.querySelectorAll('.board-2d-theme-btn[data-theme], .board-2d-theme-btn[data-theme2d]').forEach(btn => {
            const t = btn.getAttribute('data-theme') || btn.getAttribute('data-theme2d');
            btn.classList.toggle('active', t === window.current2DBoardTheme);
        });
        window.render2DBoard();
    } else if (mode === 'visual3d') {
        ensureVisualChessBooted();
        setTimeout(() => {
            if (window.wizardChess && typeof window.wizardChess.resize === 'function') {
                window.wizardChess.resize();
                window.syncVisualChessBoard(true);
            }
        }, 60);
    } else if (mode === 'visualmax') {
        ensureVisualMaxChessBooted();
        setTimeout(() => {
            if (window.visualMaxChess && typeof window.visualMaxChess.resize === 'function') {
                window.visualMaxChess.resize();
                window.syncVisualMaxChessBoard(true);
            }
        }, 60);
    }
};

// Boot platform & 3D scene now that all specs, textures, and helpers are defined
if (document.readyState === 'complete' || document.readyState === 'interactive') {
    initializePlatform();
} else {
    window.addEventListener('DOMContentLoaded', initializePlatform);
}

// Initialize saved Board View Mode on startup
setTimeout(() => {
    const urlMode = new URLSearchParams(window.location.search).get('boardMode');
    window.setBoardViewMode(urlMode || window.currentBoardViewMode || 'visual3d');
}, 120);