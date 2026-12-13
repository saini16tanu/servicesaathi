// Speaker: plays the AI's voice. Gemini sends 16-bit PCM audio at 24000 Hz.
// onSpeakingChange(true/false) tells the page when Priya starts or stops talking.

export function createPlayer(onSpeakingChange = () => {}) {
  const context = new AudioContext({ sampleRate: 24000 });
  let nextStartTime = 0; // when the next piece of audio should start
  const playing = new Set(); // pieces that are playing or waiting

  // Play one chunk (base64 text) right after the previous chunk.
  function play(base64) {
    const int16 = new Int16Array(fromBase64(base64));

    // Convert numbers back to the -1 to 1 range the browser uses.
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }

    const buffer = context.createBuffer(1, float32.length, 24000);
    buffer.copyToChannel(float32, 0);

    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);

    // Start after the previous chunk, so there are no gaps or overlaps.
    nextStartTime = Math.max(nextStartTime, context.currentTime);
    source.start(nextStartTime);
    nextStartTime += buffer.duration;

    if (playing.size === 0) onSpeakingChange(true); // first piece -> Priya started talking
    playing.add(source);
    source.onended = () => {
      playing.delete(source);
      if (playing.size === 0) onSpeakingChange(false); // last piece finished
    };
  }

  // Used when the user interrupts: stop the AI's voice immediately.
  function stopAll() {
    playing.forEach((source) => source.stop());
    playing.clear();
    nextStartTime = 0;
    onSpeakingChange(false);
  }

  function close() {
    stopAll();
    context.close();
  }

  return { play, stopAll, close };
}

function fromBase64(base64) {
  const text = atob(base64);
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) {
    bytes[i] = text.charCodeAt(i);
  }
  return bytes.buffer;
}
