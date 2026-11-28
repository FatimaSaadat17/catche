export function watchResponse(host, onChange) {
  let route = location.pathname;
  let running = false;
  let pendingCheck = 0;
  let readyTimer = 0;

  function hasStopControl() {
    return [...document.querySelectorAll(host.stop)].some((button) =>
      !button.closest('[hidden], [aria-hidden="true"]') &&
      button.checkVisibility({ visibilityProperty: true, opacityProperty: true })
    );
  }

  function check() {
    pendingCheck = 0;
    if (location.pathname !== route) {
      route = location.pathname;
      clearTimeout(readyTimer);
      readyTimer = 0;
      running = false;
      onChange('idle');
    }

    if (hasStopControl()) {
      clearTimeout(readyTimer);
      readyTimer = 0;
      if (!running) {
        running = true;
        onChange('responding');
      }
      return;
    }

    if (running && !readyTimer) {
      readyTimer = setTimeout(() => {
        readyTimer = 0;
        if (hasStopControl()) return;
        if (route !== location.pathname) {
          schedule();
          return;
        }
        running = false;
        onChange('ready');
      }, 600);
    }
  }

  function schedule() {
    if (!pendingCheck) pendingCheck = requestAnimationFrame(check);
  }

  const observer = new MutationObserver(schedule);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['aria-label', 'data-testid', 'aria-hidden', 'hidden', 'style', 'class'],
  });
  window.addEventListener('popstate', schedule);
  document.addEventListener('visibilitychange', schedule);
  check();
}
