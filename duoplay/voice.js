// Voice chat over a WebRTC media call, directly between the two players.
import { setText } from './i18n.js';

let granted = null; // one microphone stream for the page, so phones ask only once

export async function askMic() {
  granted ??= await navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  });
  return granted;
}

export function createVoice(peer, opponentId, ui) { // peer() is replaced after a lost connection
  const audio = new Audio();
  audio.autoplay = true;
  let mic = null;
  let calls = [];
  // Phones block sound until a tap; the next one anywhere starts it.
  addEventListener('pointerdown', () => { if (audio.srcObject) audio.play().then(() => { ui.hear.hidden = true; }, () => {}); });

  const label = () => {
    const on = mic?.getAudioTracks()[0].enabled;
    setText(ui.button, !mic ? 'micOff' : on ? 'micOn' : 'micMuted');
    ui.button.setAttribute('aria-pressed', String(!!on));
  };

  function track(call) {
    calls = [...calls, call];
    call.on('stream', (stream) => {
      audio.srcObject = stream;
      audio.play().catch(() => { ui.hear.hidden = false; });
    });
    call.on('error', () => { setText(ui.note, 'callFailed'); });
  }

  ui.button.onclick = async () => {
    if (mic) {
      const [t] = mic.getAudioTracks();
      t.enabled = !t.enabled;
      return label();
    }
    ui.button.disabled = true;
    try {
      mic = await askMic();
      setText(ui.note, '');
      // A new call carries our mic; the other side answers with theirs if it is on.
      if (opponentId()) track(peer().call(opponentId(), mic));
      label();
    } catch {
      setText(ui.note, 'noMic');
    } finally {
      ui.button.disabled = false;
    }
  };
  ui.hear.onclick = () => audio.play().then(() => { ui.hear.hidden = true; });

  return {
    listen(next) {
      next.on('call', (call) => {
        if (call.peer !== opponentId()) return call.close();
        mic ??= granted;
        call.answer(mic ?? undefined);
        label();
        track(call);
      });
    },
    // Ends the calls but keeps the mic, so it comes back on after a reconnect.
    stop() {
      calls.forEach((c) => c.close());
      calls = [];
      audio.srcObject = null;
      ui.hear.hidden = true;
    },
    resume() {
      mic ??= granted;
      label();
      if (mic && opponentId()) track(peer().call(opponentId(), mic));
    },
  };
}
