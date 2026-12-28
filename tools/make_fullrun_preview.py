"""Create a visual replay page that auto-plays the complete 17-level adventure."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
source = (ROOT / 'preview' / 'replay.html').read_text(encoding='utf8')
script = r'''
<script>
(() => {
  let fullRunActive = false;
  let started = false;
  let lastStage = -1;
  let startedAt = 0;
  const originalUpdate = game.update.bind(game);

  function autoKeys() {
    try {
      if (game.mode === 'vertical') return drive(game);
      if (game.mode === 'maze') return navigate(game);
      return runner(game);
    } catch (error) {
      console.warn('fullrun controller fallback', error);
      return new Set(['KeyJ']);
    }
  }

  game.update = function (held) {
    return originalUpdate(fullRunActive ? autoKeys() : held);
  };

  function begin() {
    if (started || !ready) return;
    started = true;
    game.best = 0;
    game.record = game.store = () => {};
    game.book = {};
    game.sound = () => {};
    T = 140;
    game.start(1, 'adventure');
    fullRunActive = true;
    startedAt = performance.now();
    document.title = '马里奥大战FC · 全关卡自动通关 · 01 / 17';
    relayout();
  }

  function monitor() {
    if (!started) begin();
    if (fullRunActive) {
      if (game.stage !== lastStage) {
        lastStage = game.stage;
        document.title = '马里奥大战FC · 全关卡自动通关 · ' +
          String(game.stage + 1).padStart(2, '0') + ' / 17';
      }
      if (game.state === 'won') {
        fullRunActive = false;
        document.title = '马里奥大战FC · 全部通关完成';
        document.body.dataset.fullrun = 'complete';
        console.log('FULLRUN_COMPLETE', Math.round((performance.now() - startedAt) / 1000));
      }
    }
    setTimeout(monitor, 500);
  }
  monitor();
})();
</script>
'''
target = ROOT / 'preview' / 'fullrun.html'
target.write_text(source.replace('</body>', script + '</body>'), encoding='utf8')
print(target)
