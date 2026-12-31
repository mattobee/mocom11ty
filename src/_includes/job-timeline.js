import '@awesome.me/webawesome/dist/components/timeline-item/timeline-item.js';
import '@awesome.me/webawesome/dist/components/timeline/timeline.js';

const timeline = document.querySelector('wa-timeline');
await timeline.updateComplete;
// The upgraded component supplies its own named list in the shadow root.
timeline.removeAttribute('role');
timeline.removeAttribute('aria-labelledby');
