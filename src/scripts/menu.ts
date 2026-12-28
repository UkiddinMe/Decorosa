// The site menu (SiteMenu.astro): opens and closes its modal <dialog>. Esc, the focus trap
// and the inert page behind are the browser's. Lifecycle-safe for View-Transition navigation.

let cleanup: Array<() => void> = [];

function init(): void {
  const dialog = document.querySelector<HTMLDialogElement>('[data-menu]');
  const opener = document.querySelector<HTMLElement>('[data-menu-open]');
  if (!dialog || !opener) return;
  const root = document.documentElement;

  // A modal dialog doesn't stop the wheel from scrolling the page under it. The gutter
  // keeps the page from shifting where it had a scrollbar to lose.
  const unlock = (): void => {
    root.style.overflow = '';
    root.style.scrollbarGutter = '';
  };
  const open = (): void => {
    if (window.innerWidth > root.clientWidth) root.style.scrollbarGutter = 'stable';
    root.style.overflow = 'hidden';
    dialog.showModal();
  };
  const onClick = (event: MouseEvent): void => {
    const target = event.target as HTMLElement;
    const link = target.closest('a');
    // the dialog itself is only hit outside the panel; a link to this very page goes nowhere
    if (target === dialog || target.closest('[data-menu-close]')) dialog.close();
    else if (link && link.pathname === location.pathname) {
      event.preventDefault();
      dialog.close();
    }
  };

  opener.addEventListener('click', open);
  dialog.addEventListener('click', onClick);
  dialog.addEventListener('close', unlock);
  cleanup.push(() => {
    opener.removeEventListener('click', open);
    dialog.removeEventListener('click', onClick);
    dialog.removeEventListener('close', unlock);
    unlock();
  });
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
