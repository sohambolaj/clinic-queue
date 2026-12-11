let ctx = null;
let enabled = false;

function chime() {
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") ctx.resume();
  const now = ctx.currentTime;
  // two soft notes, falling: E6 then B5
  [[1318.5, 0], [987.8, 0.28]].forEach(([freq, offset]) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.35, now + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 1.1);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + offset);
    osc.stop(now + offset + 1.2);
  });
}

// prefer an Indian English male voice, fall back to any en-IN voice
function pickVoice() {
  const voices = speechSynthesis.getVoices();
  const indian = voices.filter((v) => v.lang.replace("_", "-").toLowerCase() === "en-in");
  return indian.find((v) => /prabhat|ravi|male/i.test(v.name)) ?? indian[0] ?? null;
}

// Chrome and Edge load voices late, so touch the list once up front
if ("speechSynthesis" in window) {
  speechSynthesis.getVoices();
  speechSynthesis.addEventListener("voiceschanged", () => speechSynthesis.getVoices());
}

export const sound = {
  get enabled() { return enabled; },

  // browsers only allow audio after a click, so this is called from one
  enable() {
    enabled = true;
    ctx ??= new AudioContext();
    ctx.resume();
  },
  disable() {
    enabled = false;
    speechSynthesis.cancel();
  },

  announce(text) {
    if (!enabled) return;
    chime();
    if (!("speechSynthesis" in window)) return;
    speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    speech.lang = "en-IN";
    const voice = pickVoice();
    if (voice) speech.voice = voice;
    speech.rate = 0.92;
    setTimeout(() => speechSynthesis.speak(speech), 900);
  },
};