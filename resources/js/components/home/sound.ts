let context: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = false;

export function setSound(on: boolean) {
    enabled = on;
    if (!on) return;
    if (!context) {
        context = new AudioContext();
        master = context.createGain();
        master.gain.value = 0.5;
        master.connect(context.destination);
    }
    void context.resume();
}

function voice(
    type: OscillatorType,
    from: number,
    to: number,
    length: number,
    volume: number,
    delay = 0,
) {
    if (!enabled || !context || !master) return;
    const start = context.currentTime + delay;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length * 0.6);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + length);
}

/** Mosque drum: a low skin thump with a short wooden knock on top. */
export function bedug() {
    voice('sine', 118, 46, 0.9, 0.9);
    voice('triangle', 240, 90, 0.09, 0.35);
}

export function tick() {
    voice('triangle', 1500 + Math.random() * 900, 900, 0.05, 0.08);
}

/** Pentatonic pluck, so any order of touches still sounds like a tune. */
export function pluck(step: number) {
    const scale = [392, 440, 523.25, 587.33, 698.46, 784];
    const f = scale[Math.abs(step) % scale.length];
    voice('triangle', f, f * 0.995, 0.7, 0.3);
    voice('sine', f * 2, f * 2, 0.35, 0.1);
}

export function pour() {
    for (let i = 0; i < 12; i++)
        voice(
            'triangle',
            1700 + Math.random() * 1500,
            1000,
            0.04,
            0.05,
            i * 0.035 * Math.random() * 2,
        );
}
