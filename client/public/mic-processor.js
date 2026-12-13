// This small file runs in a separate audio thread in the browser (AudioWorklet).
// It collects microphone sound, turns it into 16-bit numbers (PCM),
// and sends one small chunk (about 0.1 second) at a time to the main page.

class MicProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.chunkSize = Math.round(sampleRate / 10); // 0.1 second of samples
    this.buffer = new Int16Array(this.chunkSize);
    this.index = 0;
  }

  process(inputs) {
    const samples = inputs[0][0]; // first input, first channel (mono)
    if (!samples) return true;

    for (let i = 0; i < samples.length; i++) {
      // Browser gives numbers from -1 to 1. Gemini wants numbers from -32768 to 32767.
      const s = Math.max(-1, Math.min(1, samples[i]));
      this.buffer[this.index++] = s * 32767;

      // When the chunk is full, send it to the page and start a new one.
      if (this.index === this.chunkSize) {
        this.port.postMessage(this.buffer.buffer.slice(0));
        this.index = 0;
      }
    }
    return true; // keep running
  }
}

registerProcessor('mic-processor', MicProcessor);
