// Keep each physical pointer/key owner separate, but send only one Down/Up pair
// for a logical game key. All writes for a token follow their original order.
export function createGameKeys({send, disconnect, change, failure}) {
  const owners = new Map();
  let token = 0, epoch = 0, pending = 0, tail = Promise.resolve();
  function notify() { change({token, pending, held: [...new Set(owners.values())]}); }
  function reset(next = 0) {
    ++epoch; token = next; owners.clear(); pending = 0; tail = Promise.resolve(); notify();
  }
  function abort() {
    const uncertain = owners.size > 0 || pending > 0;
    reset();
    if (uncertain) void disconnect();
  }
  function enqueue(action, key) {
    const id = epoch, selected = token;
    if (pending >= 12) { abort(); failure('REMOTE_QUEUE'); return; }
    pending++; notify();
    tail = tail.then(async () => {
      if (id !== epoch) return;
      try { await send(action, key, selected); }
      catch (err) {
        if (id !== epoch) return;
        abort(); failure(err?.code || 'REMOTE_DISCONNECTED');
      } finally {
        if (id === epoch) { pending--; notify(); }
      }
    });
  }
  function down(owner, key) {
    if (!token || owners.has(owner)) return;
    const first = ![...owners.values()].includes(key);
    owners.set(owner, key);
    if (first) enqueue('press', key);
  }
  function up(owner) {
    if (!owners.has(owner)) return;
    const key = owners.get(owner); owners.delete(owner);
    if (![...owners.values()].includes(key)) enqueue('release', key);
  }
  return Object.freeze({reset, abort, down, up, idle: () => !owners.size && !pending});
}
