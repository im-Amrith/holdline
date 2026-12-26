"use client";

/** Whisper's free limit is about 20 requests a minute, so clips are never shorter than 5 s. */
const CLIP_MS = 6000;
/** Below this loudness a clip is treated as silence and never leaves the phone. */
const SILENCE_RMS = 0.01;

/**
 * Records complete 6-second clips by restarting MediaRecorder, so each one is a playable file.
 * `onLoudness` gets 0 to 1 ten times a second. Returns a function that stops listening and releases the microphone.
 */
export async function listen(onClip: (clip: File) => void, onLoudness: (level: number) => void): Promise<() => void> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 2048;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const samples = new Float32Array(analyser.fftSize);
  let peak = 0;
  const meter = setInterval(() => {
    analyser.getFloatTimeDomainData(samples);
    const rms = Math.sqrt(samples.reduce((a, x) => a + x * x, 0) / samples.length);
    peak = Math.max(peak, rms);
    onLoudness(Math.min(1, rms * 8));
  }, 100);

  const type = ["audio/webm;codecs=opus", "audio/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
  let stopped = false;
  let current: MediaRecorder;
  let timer: ReturnType<typeof setTimeout>;
  const next = () => {
    if (stopped) return;
    peak = 0;
    const rec = (current = new MediaRecorder(stream, type ? { mimeType: type } : undefined));
    rec.ondataavailable = (e) => {
      if (stopped || e.data.size === 0 || peak < SILENCE_RMS) return;
      const mime = rec.mimeType.split(";")[0] || "audio/webm";
      onClip(new File([e.data], mime === "audio/mp4" ? "clip.mp4" : "clip.webm", { type: mime }));
    };
    rec.onstop = next;
    rec.start();
    timer = setTimeout(() => rec.state === "recording" && rec.stop(), CLIP_MS);
  };
  next();

  return () => {
    stopped = true;
    clearTimeout(timer);
    clearInterval(meter);
    if (current.state === "recording") current.stop();
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  };
}
