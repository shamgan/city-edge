// One simulation step, used by the game and by the test page. (owner: crash agent)
// The player's car moves inside crash.step, in short steps together with everything it can hit.
export function stepWorld(W, dt, input) {
  W.time = (W.time || 0) + dt;
  W.crash.before(); W.traffic.step(dt, W.player); W.crash.step(dt, input); W.people.step(dt, W.player); W.signals.step(); W.tick(dt, W.time);
}
