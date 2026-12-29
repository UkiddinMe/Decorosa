// The mail forms (MailForm.astro). The site is static, so there are two ways to actually
// deliver a mail:
//   1. PUBLIC_CONTACT_ENDPOINT is set at build time → JSON POST to that mail relay
//      (Formspree/Web3Forms/Basin all accept this shape), handled in place.
//   2. no endpoint → open a message to the address in the visitor's own mail client via
//      `mailto:`: filled in when the form has a subject (dark side), blank otherwise
//      (contacts), where they write it themselves.
// Lifecycle-safe for View-Transition navigation.

let cleanup: Array<() => void> = [];

function init(): void {
  document.querySelectorAll<HTMLFormElement>('[data-contact-form]').forEach(wire);
}

function wire(form: HTMLFormElement): void {
  const status = form.querySelector<HTMLElement>('[data-contact-status]');
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
  const { endpoint = '', to = '', subject } = form.dataset;

  const say = (text: string, state: 'idle' | 'error' = 'idle'): void => {
    if (!status) return;
    status.textContent = text;
    status.dataset.state = state;
  };

  const onSubmit = async (event: SubmitEvent): Promise<void> => {
    event.preventDefault();
    if (form.dataset.busy || !form.reportValidity()) return;

    const data = new FormData(form);
    if (data.get('_gotcha')) return; // bot

    const email = String(data.get('email') ?? '');
    // the ticked option, where the form has any, opens the text of the mail
    const message = [data.get('option'), data.get('message')].filter(Boolean).join('\n\n');

    if (!endpoint) {
      say(form.dataset.fallback ?? '');
      window.location.href = `mailto:${to}` + (subject ? prefill(subject, `${message}\n\n${email}`) : '');
      return;
    }

    form.dataset.busy = 'true';
    if (button) button.disabled = true;
    say(form.dataset.sending ?? '');
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        // `undefined` keys are left out
        body: JSON.stringify({ name: data.get('name') ?? undefined, email, subject, message }),
      });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      say(form.dataset.sent ?? '');
    } catch {
      say(form.dataset.error ?? '', 'error');
    } finally {
      delete form.dataset.busy;
      if (button) button.disabled = false;
    }
  };

  // Options are checkboxes, so that a tick can be taken back, but only one stays ticked.
  const onChange = ({ target }: Event): void => {
    if (!(target instanceof HTMLInputElement) || target.name !== 'option' || !target.checked) return;
    form.querySelectorAll<HTMLInputElement>('[name="option"]').forEach((option) => {
      option.checked = option === target;
    });
  };

  form.addEventListener('submit', onSubmit);
  form.addEventListener('change', onChange);
  cleanup.push(() => {
    form.removeEventListener('submit', onSubmit);
    form.removeEventListener('change', onChange);
  });
}

/** The query of a `mailto:` link; line breaks must be CRLF there (RFC 6068). */
function prefill(subject: string, body: string): string {
  const crlf = body.replace(/\r?\n/g, '\r\n');
  return `?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(crlf)}`;
}

function teardown(): void {
  for (const off of cleanup) off();
  cleanup = [];
}

document.addEventListener('astro:page-load', init);
document.addEventListener('astro:before-swap', teardown);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    teardown();
    document.removeEventListener('astro:page-load', init);
    document.removeEventListener('astro:before-swap', teardown);
  });
}
