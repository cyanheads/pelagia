/** src/sound/instrument.ts — a beating chord, pitched droplets and a diffuse stereo tail. */

// Ratios above a shared tonic let the bell and the water stay in tune while the tonic moves.
const scale = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4, 5 / 2, 3, 10 / 3, 4, 9 / 2, 5];

/** Build the instrument in a live or offline audio graph. The caller owns the context. */
export function instrument(context: BaseAudioContext, tonicHz: number) {
  const mix = context.createGain();
  const room = context.createConvolver();
  const impulse = context.createBuffer(2, Math.round(context.sampleRate * 3.6), context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = impulse.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) {
      const s = i / context.sampleRate;
      samples[i] = (2 * Math.random() - 1) * Math.min(1, s * 42) * Math.exp(-1.95 * s);
    }
  }
  room.buffer = impulse;
  const master = context.createGain();
  master.gain.value = 0;
  const wet = context.createGain();
  wet.gain.value = 1.4;
  mix.connect(room).connect(wet).connect(master);
  mix.connect(master);
  const compressor = context.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.ratio.value = 5;
  master.connect(compressor).connect(context.destination);

  const bed = context.createGain();
  bed.gain.value = 0.068;
  bed.connect(mix);
  const voices = [0.5, 1, 1.002, 1.5, 2.25, 3.004].map((ratio, i) => {
    const tone = context.createOscillator();
    const amp = context.createGain();
    amp.gain.value = 0.72 / (1 + i * 0.47);
    tone.frequency.value = tonicHz * ratio;
    tone.connect(amp).connect(bed);
    const slow = context.createOscillator();
    slow.frequency.value = 0.049 + i * 0.023;
    const depth = context.createGain();
    depth.gain.value = amp.gain.value * 0.66;
    slow.connect(depth).connect(amp.gain);
    slow.start();
    tone.start();
    return { tone, ratio };
  });

  let lastNote = -1,
    lastPitch = -1,
    lastBloom = -1;
  let pan = 0,
    pitch = 3;
  function ring(index: number, at: number, gain: number, position: number) {
    const ratio = scale[index];
    if (ratio === undefined) throw new RangeError('Note falls outside the scale.');
    const stereo = context.createStereoPanner();
    stereo.pan.value = position;
    stereo.connect(mix);
    for (const harmonic of [1, 2.006, 3.99]) {
      const voice = context.createOscillator();
      const amplitude = context.createGain();
      const frequency = tonicHz * 2 * ratio * harmonic;
      voice.frequency.setValueAtTime(frequency * 1.014, at);
      voice.frequency.exponentialRampToValueAtTime(frequency, at + 0.14);
      const end = at + 3.2 / Math.sqrt(harmonic);
      amplitude.gain.setValueAtTime(0, at);
      amplitude.gain.linearRampToValueAtTime(gain / (harmonic * harmonic), at + 0.021);
      amplitude.gain.exponentialRampToValueAtTime(0.00001, end);
      voice.connect(amplitude).connect(stereo);
      voice.start(at);
      voice.stop(end + 0.01);
    }
  }

  function bloom(charge: number) {
    const now = context.currentTime;
    if (now - lastBloom < 0.11) return;
    lastBloom = now;
    const count = 2 + Math.round(4 * charge);
    for (let i = 0; i < count; i++)
      ring(pitch + i, now + i * 0.116, 0.091 / (1 + i * 0.47), pan * 0.6 + 0.4 * Math.sin(i * 2));
  }
  return {
    bloom,
    volume(on: boolean) {
      master.gain.setTargetAtTime(on ? 0.83 : 0, context.currentTime, on ? 0.25 : 0.025);
    },
    tune(hz: number) {
      tonicHz = hz;
      for (const { tone, ratio } of voices)
        tone.frequency.setTargetAtTime(hz * ratio, context.currentTime, 0.29);
      bloom(0.68);
    },
    swell(held: boolean) {
      bed.gain.setTargetAtTime(held ? 0.144 : 0.068, context.currentTime, held ? 0.54 : 0.24);
    },
    guide(x: number, y: number) {
      pan = Math.max(-1, Math.min(1, 2 * x - 1));
      pitch = Math.max(0, Math.min(7, Math.floor((1 - y) * 8)));
      const now = context.currentTime;
      if (pitch !== lastPitch && now - lastNote > 0.15) {
        lastPitch = pitch;
        lastNote = now;
        ring(pitch, now, 0.043, pan);
      }
    },
  };
}
