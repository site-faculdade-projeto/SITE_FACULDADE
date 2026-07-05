(() => {
  const SESSION_ID = 'brand-marquee-click';
  const DEBUG_URL = 'http://127.0.0.1:7777/event';
  const SELECTOR = 'div.cursor-grab[style*="touch-action: pan-y"]';
  const MAX_LOGS = 40;

  const report = (msg, data = {}, hypothesisId = 'G') => {
    fetch(DEBUG_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: SESSION_ID,
        runId: 'browser-sniffer',
        hypothesisId,
        location: 'browser-console',
        msg: `[DEBUG] ${msg}`,
        data,
        ts: Date.now()
      })
    }).catch(() => {});
  };

  const panel = document.createElement('div');
  panel.id = '__brand_marquee_sniffer_panel__';
  panel.style.cssText = [
    'position:fixed',
    'right:12px',
    'bottom:12px',
    'z-index:2147483647',
    'width:380px',
    'max-height:50vh',
    'overflow:auto',
    'padding:10px',
    'border-radius:12px',
    'background:rgba(17,24,39,0.94)',
    'color:#fff',
    'font:12px/1.4 monospace',
    'box-shadow:0 12px 30px rgba(0,0,0,.35)'
  ].join(';');
  panel.innerHTML = '<div style="font-weight:700;margin-bottom:8px">Brand Marquee Sniffer</div><div id="__brand_marquee_sniffer_logs__"></div>';
  document.body.appendChild(panel);

  const logsNode = panel.querySelector('#__brand_marquee_sniffer_logs__');
  const appendLine = (text) => {
    const line = document.createElement('div');
    line.textContent = text;
    logsNode.prepend(line);
    while (logsNode.childNodes.length > MAX_LOGS) {
      logsNode.removeChild(logsNode.lastChild);
    }
  };

  const describeNode = (node) => {
    if (!node || !node.tagName) return 'unknown';
    const title = node.getAttribute?.('title');
    const alt = node.getAttribute?.('alt');
    const classes = node.className && typeof node.className === 'string' ? `.${node.className.trim().replace(/\s+/g, '.')}` : '';
    return `${node.tagName.toLowerCase()}${classes}${title ? `[title="${title}"]` : ''}${alt ? `[alt="${alt}"]` : ''}`;
  };

  const phaseName = (phase) => {
    if (phase === Event.CAPTURING_PHASE) return 'capture';
    if (phase === Event.AT_TARGET) return 'target';
    if (phase === Event.BUBBLING_PHASE) return 'bubble';
    return 'unknown';
  };

  const containers = Array.from(document.querySelectorAll(SELECTOR));
  appendLine(`containers encontrados: ${containers.length}`);
  report('browser sniffer started', { selector: SELECTOR, containers: containers.length }, 'G');

  const listeners = [];
  const register = (target, type, capture) => {
    const handler = (event) => {
      const payload = {
        type,
        capture,
        phase: phaseName(event.eventPhase),
        target: describeNode(event.target),
        currentTarget: describeNode(event.currentTarget),
        pointerType: event.pointerType || '',
        button: typeof event.button === 'number' ? event.button : null,
        defaultPrevented: event.defaultPrevented
      };
      appendLine(`${type} | ${payload.phase} | target=${payload.target} | current=${payload.currentTarget} | prevented=${payload.defaultPrevented}`);
      report('browser sniffer event', payload, 'H');
    };
    target.addEventListener(type, handler, capture);
    listeners.push(() => target.removeEventListener(type, handler, capture));
  };

  containers.forEach((container, index) => {
    appendLine(`container[${index}]: ${describeNode(container)}`);
    ['pointerdown', 'pointerup', 'click'].forEach((type) => {
      register(container, type, true);
      register(container, type, false);
    });
    container.querySelectorAll('button, img').forEach((node) => {
      ['pointerdown', 'pointerup', 'click'].forEach((type) => {
        register(node, type, true);
        register(node, type, false);
      });
    });
  });

  window.__brandMarqueeSnifferCleanup = () => {
    listeners.forEach((dispose) => dispose());
    panel.remove();
    report('browser sniffer stopped', {}, 'G');
    delete window.__brandMarqueeSnifferCleanup;
  };

  appendLine('sniffer ativo: clique em uma marca e depois rode o report no terminal');
})();
