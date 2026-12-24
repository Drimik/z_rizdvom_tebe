// Runs the scenes one after another on one clock and fires every sound cue once.
// hold: after the end the last scene keeps living, its time goes on.
export function createPlayer({ scenes, clock, onCue = () => {}, onEnd = () => {}, hold = false }) {
  const starts = [];
  let total = 0;
  for (const s of scenes) { starts.push(total); total += s.dur; }
  const cues = scenes.flatMap((s, i) => (s.cues ?? []).map((c) => ({ time: starts[i] + c.at, cue: c, scene: s.id }))).sort((a, b) => a.time - b.time);

  let running = false, from = 0, done = 0, nextCue = 0, ended = false;
  const now = () => Math.min(hold ? Infinity : total, done + (running ? clock() - from : 0));

  return {
    total,
    play() { if (!running) { from = clock(); running = true; } },
    pause() { done = now(); running = false; },
    seek(sec) {
      done = Math.max(0, Math.min(total, sec)); from = clock(); ended = false;
      nextCue = cues.findIndex((c) => c.time >= done);
      if (nextCue < 0) nextCue = cues.length;
    },
    get running() { return running; },
    get time() { return now(); },
    at() {
      const t = now();
      while (nextCue < cues.length && cues[nextCue].time <= t) { const c = cues[nextCue++]; onCue(c.cue, c.scene); }
      if (t >= total && !ended) { ended = true; onEnd(); }
      let i = scenes.length - 1;
      while (i > 0 && t < starts[i]) i--;
      return { scene: scenes[i].id, t: t - starts[i] };
    },
  };
}
