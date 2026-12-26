// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initForm } from '../../src/ui/form';

const ENDPOINT = 'https://waitlist.test/join';

const input = () => document.querySelector('input') as HTMLInputElement;
const button = () => document.querySelector('button') as HTMLButtonElement;
const shown = () =>
  [...document.querySelectorAll<HTMLElement>('[data-msg]')]
    .filter((el) => !el.hidden)
    .map((el) => el.dataset.msg);

function submit(email: string) {
  input().value = email;
  document.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
}

/** Answers every request with `status`, or fails as a lost connection does. */
function answerWith(status: number | 'offline') {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => {
    if (status === 'offline') throw new TypeError('Failed to fetch');
    return new Response(null, { status });
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

beforeEach(() => {
  document.body.innerHTML = `
    <form class="reserve">
      <input type="email" required>
      <button type="submit"><span data-label>RESERVE YOURS</span></button>
      <p class="reserve__note"></p>
      <span data-msg="success" hidden></span>
      <span data-msg="invalid" hidden></span>
      <span data-msg="failed" hidden></span>
    </form>`;
  initForm(ENDPOINT);
});

describe('the waitlist form', () => {
  it('posts the address as JSON and says so only once it has arrived', async () => {
    const fetch = answerWith(200);
    submit('  someone@example.com ');
    expect(shown()).toEqual([]);
    expect(button().getAttribute('aria-disabled')).toBe('true');
    expect(button().disabled).toBe(false); // it would lose the keyboard's focus
    expect(button().textContent).toBe('SENDING');

    await vi.waitFor(() => expect(shown()).toEqual(['success']));
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe(ENDPOINT);
    expect(JSON.parse(String(init.body))).toEqual({ email: 'someone@example.com' });
    expect(button().getAttribute('aria-disabled')).toBe('false');
    expect(button().textContent).toBe('RESERVE YOURS');
  });

  it.each([500, 404, 'offline'] as const)(
    'reports a failure on %s and keeps the address',
    async (status) => {
      answerWith(status);
      submit('someone@example.com');
      await vi.waitFor(() => expect(shown()).toEqual(['failed']));
      expect(input().value).toBe('someone@example.com');
    },
  );

  it.each(['', 'someone', 'someone@example', 'a b@example.com'])(
    'sends nothing for %j, and points at the field',
    (email) => {
      const fetch = answerWith(200);
      submit(email);
      expect(fetch).not.toHaveBeenCalled();
      expect(shown()).toEqual(['invalid']);
      expect(input().getAttribute('aria-invalid')).toBe('true');
    },
  );

  it('takes the complaint back as soon as the address is fixed', () => {
    const note = document.querySelector<HTMLElement>('.reserve__note');
    submit('someone');
    expect(note?.hidden).toBe(true);
    input().value = 'someone@example.com';
    input().dispatchEvent(new Event('input'));
    expect(shown()).toEqual([]);
    expect(note?.hidden).toBe(false);
    expect(input().hasAttribute('aria-invalid')).toBe(false);
  });

  it('sends once, however often the button is pressed', async () => {
    const fetch = answerWith(200);
    submit('someone@example.com');
    submit('someone@example.com');
    await vi.waitFor(() => expect(shown()).toEqual(['success']));
    expect(fetch).toHaveBeenCalledOnce();
  });
});
