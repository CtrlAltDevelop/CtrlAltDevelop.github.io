// Asks for the microphone as soon as the site opens, before any game starts.
import { setText } from './i18n.js';
import { askMic } from './voice.js';

const $ = (id) => document.getElementById(id);
const read = (store, key) => { try { return globalThis[store].getItem(key); } catch { return null; } };
const write = (store, key) => { try { globalThis[store].setItem(key, '1'); } catch { /* private mode */ } };

// Resolves once the player has answered, or at once when there is nothing to ask.
export async function micPopup() {
  if (read('sessionStorage', 'mic-later')) return;
  if (read('localStorage', 'mic')) {
    const state = await navigator.permissions?.query({ name: 'microphone' }).catch(() => null);
    if (state?.state === 'granted') { await askMic().catch(() => {}); return; }
  }
  const box = $('mic-ask');
  // In-app browsers (Telegram, Instagram) and plain http have no microphone at all.
  const supported = !!navigator.mediaDevices?.getUserMedia;
  setText($('mic-ask-text'), supported ? 'micAsk' : 'micUnsupported');
  $('mic-allow').hidden = !supported;
  await new Promise((done) => {
    box.onclose = () => { write('sessionStorage', 'mic-later'); done(); };
    $('mic-later').onclick = () => box.close();
    $('mic-allow').onclick = async () => {
      try {
        await askMic();
        write('localStorage', 'mic');
        box.close();
      } catch {
        setText($('mic-ask-text'), 'micBlocked');
      }
    };
    box.showModal();
  });
}
