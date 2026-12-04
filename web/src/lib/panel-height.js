// The mobile navigation and preview can wrap after a language or text-size change.
// Share their border-box heights with the footer without polling or device reads.
const observations = new WeakMap();

export const panelHeight = {
  mounted(element, { arg }) {
    const root = element.closest('.filemanager');
    if (!root || typeof ResizeObserver === 'undefined') return;
    const property = '--panel-' + arg + '-height';
    const update = () => root.style.setProperty(property, element.getBoundingClientRect().height + 'px');
    const observer = new ResizeObserver(update);
    observer.observe(element, { box: 'border-box' });
    update();
    observations.set(element, { observer, property, root });
  },
  beforeUnmount(element) {
    const observation = observations.get(element);
    if (!observation) return;
    observation.observer.disconnect();
    observation.root.style.removeProperty(observation.property);
    observations.delete(element);
  },
};
