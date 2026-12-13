// Microphone: records the user's voice and gives us small PCM chunks.

export async function startMic(onChunk) {
  // Ask permission for the mic. echoCancellation stops the AI hearing its own voice.
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });

  const context = new AudioContext();
  await context.audioWorklet.addModule('/mic-processor.js');

  const source = context.createMediaStreamSource(stream);
  const processor = new AudioWorkletNode(context, 'mic-processor');

  // Every chunk from mic-processor.js comes here.
  processor.port.onmessage = (event) => {
    onChunk(toBase64(event.data), context.sampleRate);
  };

  source.connect(processor);

  // Return a function that stops the mic.
  return function stopMic() {
    processor.disconnect();
    source.disconnect();
    stream.getTracks().forEach((track) => track.stop());
    context.close();
  };
}

// Gemini wants audio as a base64 text string.
function toBase64(arrayBuffer) {
  const bytes = new Uint8Array(arrayBuffer);
  let text = '';
  for (let i = 0; i < bytes.length; i++) {
    text += String.fromCharCode(bytes[i]);
  }
  return btoa(text);
}
