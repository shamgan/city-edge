// Inside a learning system (SCORM 1.2: Moodle and others) the game tells it two things: that a mission was finished, and the best score. Anywhere else this file does nothing.
function find(w) { for (let i = 0; i < 9; i++) { try { if (w.API && w.API.LMSInitialize) return w.API; if (!w.parent || w.parent === w) return null; w = w.parent; } catch (e) { return null; } } return null; }
let api = find(window); if (!api) { try { api = window.opener ? find(window.opener) : null; } catch (e) { api = null; } }
const call = (f, ...a) => { try { return String(api[f](...a)); } catch (e) { return ''; } }, t0 = Date.now(); let open = false;
export const lms = {
  get on() { return open; },
  done(score) { if (!open) return; const was = parseFloat(call('LMSGetValue', 'cmi.core.score.raw')); call('LMSSetValue', 'cmi.core.score.min', '0'); call('LMSSetValue', 'cmi.core.score.max', '100'); call('LMSSetValue', 'cmi.core.score.raw', String(Math.max(score, was || 0))); call('LMSSetValue', 'cmi.core.lesson_status', 'completed'); call('LMSCommit', ''); },
};
if (api) {
  open = call('LMSInitialize', '') === 'true'; if (open && /^(not attempted|unknown|)$/.test(call('LMSGetValue', 'cmi.core.lesson_status'))) { call('LMSSetValue', 'cmi.core.lesson_status', 'incomplete'); call('LMSCommit', ''); }
  addEventListener('pagehide', () => { if (!open) return; const s = Math.floor((Date.now() - t0) / 1000), n = v => String(v).padStart(2, '0'); call('LMSSetValue', 'cmi.core.session_time', `${n(Math.floor(s / 3600))}:${n(Math.floor(s / 60) % 60)}:${n(s % 60)}`); call('LMSFinish', ''); open = false; });
}
