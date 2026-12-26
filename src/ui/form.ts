import { find, findAll } from '../lib/dom';

/** A waitlist that has not answered by now is treated as a failure. */
const TIMEOUT_MS = 12_000;
/** Something, an @, something, a dot, something. The endpoint does the real checking. */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type Message = 'success' | 'invalid' | 'failed';

/**
 * The waitlist form. It posts `{ "email": "…" }` as JSON to `endpoint`, and says YOU'RE ON THE
 * LIST only when a request has actually succeeded. Without an endpoint the build has already
 * closed the form, or made it a link that opens a mail.
 */
export function initForm(endpoint: string, root: ParentNode = document) {
  if (!endpoint) return;
  const form = find<HTMLFormElement>('.reserve', root);
  const input = find<HTMLInputElement>('input[type="email"]', form);
  const button = find<HTMLButtonElement>('button[type="submit"]', form);
  const label = find('[data-label]', button);
  const note = find('.reserve__note', form);
  const messages = findAll('[data-msg]', form);
  const idleLabel = label.textContent;
  let sending = false;
  form.noValidate = true; // the messages below take over from the browser's own

  /** Shows a message in the place of the note below the field; null brings the note back. */
  const say = (message: Message | null) => {
    note.hidden = message !== null;
    for (const el of messages) el.hidden = el.dataset.msg !== message;
  };
  const setSending = (on: boolean) => {
    sending = on;
    // Not `disabled`, which would take the focus away from a visitor using the keyboard.
    button.setAttribute('aria-disabled', String(on));
    label.textContent = on ? 'SENDING' : idleLabel;
  };
  const isValid = () => input.validity.valid && EMAIL.test(input.value.trim());

  // Once a mistake has been pointed out, it is taken back as soon as it is fixed.
  input.addEventListener('input', () => {
    if (input.getAttribute('aria-invalid') !== 'true' || !isValid()) return;
    input.removeAttribute('aria-invalid');
    say(null);
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (sending) return;
    if (!isValid()) {
      input.setAttribute('aria-invalid', 'true');
      say('invalid');
      input.focus();
      return;
    }
    say(null);
    setSending(true);
    const sent = await post(endpoint, input.value.trim());
    setSending(false);
    say(sent ? 'success' : 'failed');
    if (sent) form.reset();
  });
}

async function post(endpoint: string, email: string): Promise<boolean> {
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    return false;
  }
}
