import { WAITLIST_ENDPOINT } from '../config';

/** The waitlist form. Never shows success unless a request actually succeeded. */
export function initForm(root: ParentNode = document) {
  const form = root.querySelector<HTMLFormElement>('form.reserve');
  if (!form) return;
  const input = form.querySelector<HTMLInputElement>('input[type="email"]')!;
  const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const msgs = Array.from(form.querySelectorAll<HTMLElement>('[data-msg]'));
  const show = (k: string | null) => msgs.forEach((m) => (m.hidden = m.dataset.msg !== k));
  const idle = btn?.querySelector<HTMLElement>('[data-state="idle"]');
  const sending = btn?.querySelector<HTMLElement>('[data-state="sending"]');
  let busy = false;
  // No endpoint yet: the field can't send anything, so it reads as closed rather than broken.
  if (!WAITLIST_ENDPOINT) input.disabled = true;

  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') === 'true' && input.validity.valid) {
      input.removeAttribute('aria-invalid');
      show(null);
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (busy || !WAITLIST_ENDPOINT || !btn) return;
    const email = input.value.trim();
    if (!email || !input.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      input.setAttribute('aria-invalid', 'true');
      show('invalid');
      input.focus();
      return;
    }
    input.removeAttribute('aria-invalid');
    busy = true;
    show(null);
    if (idle && sending) { idle.hidden = true; sending.hidden = false; }
    btn.disabled = true;
    try {
      const res = await fetch(WAITLIST_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) throw new Error(String(res.status));
      show('success');
      form.reset();
    } catch {
      show('failed');
    } finally {
      busy = false;
      btn.disabled = false;
      if (idle && sending) { idle.hidden = false; sending.hidden = true; }
    }
  });
}
