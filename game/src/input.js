// Word Garden — input only: clicks on garden tiles, typing letters, and the
// buttons. It never decides whether a pick is legal — it just hands the
// event to main, which asks the world. One-shot presses are queued and taken
// once, so a fast keypress between frames is never lost or counted twice.

export function createInput(callbacks) {
  const grid = document.getElementById('grid');

  grid.addEventListener('click', (event) => {
    const tile = event.target.closest('.tile');
    if (!tile) return;
    callbacks.onTile(Number(tile.dataset.index));
  });

  function bind(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  }
  bind('btn-submit', () => callbacks.onSubmit());
  bind('btn-cancel', () => callbacks.onCancel());
  bind('btn-clear-weed', () => callbacks.onClearWeed());
  bind('btn-mute', () => callbacks.onMute());
  bind('btn-how', () => callbacks.onHelp());
  bind('btn-close-help', () => callbacks.onCloseHelp());
  bind('btn-daily', () => callbacks.onNewGame('daily'));
  bind('btn-free', () => callbacks.onNewGame('free'));
  bind('btn-new-daily', () => callbacks.onNewGame('daily'));
  bind('btn-new-free', () => callbacks.onNewGame('free'));
  bind('btn-continue', () => callbacks.onContinue());
  bind('btn-again', () => callbacks.onNewGame(null)); // same mode, fresh garden
  bind('btn-menu', () => callbacks.onMenu());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    // Typing a letter tries to add that letter to the word in progress.
    if (/^[a-zA-Z]$/.test(event.key)) {
      callbacks.onLetter(event.key.toUpperCase());
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      callbacks.onSubmit();
    } else if (event.key === 'Escape') {
      callbacks.onCancel();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      callbacks.onBackspace();
    }
  });
}
