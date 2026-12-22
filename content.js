(() => {
  const main = window === window.top;
  const site = location.hostname || 'file:';
  const key = 'site:' + site;
  const mark = 'data-adsolo-keep', skip = 'data-adsolo-hide';
  const kept = '[' + mark + ']';
  const hidden = '[' + skip + ']';
  const empty = {keep:[],hide:[]};
  let on = false, extra = true, outline = false, rules = empty;
  let globalOn = false, local = {}, latest = [], current = -1;
  let generation = 0, timer, watch, lastScan = 0, lastStatus, panel, nextBtn, countEl, textEl;
  let marked = new Set(), blocked = new Set(), sheets = new Map(), silenced = new Set();
  const frames = new Map();
  const observer = new MutationObserver(() => schedule());
  const frameTag = 'adsolo-frame-v1';
  const parentOf = e => e.parentElement || e.getRootNode().host;
  function within(el, group) {
    for (let p = el; p; p = parentOf(p)) if (group.has(p)) return true;
    return false;
  }
  function patch(before, after, attr) {
    for (const el of before) if (!after.has(el)) el.removeAttribute(attr);
    for (const el of after) if (!el.hasAttribute(attr)) el.setAttribute(attr,'');
    return after;
  }
  function style(root) {
    if (!sheets.has(root)) sheets.set(root, new CSSStyleSheet());
    const sheet = sheets.get(root);
    if (!root.adoptedStyleSheets.includes(sheet)) root.adoptedStyleSheets.push(sheet);
    const css = (root === document ? `
      html:root,html:root body {background:#f5f8ff !important; color-scheme:light !important}
      html:root {overflow-y:auto !important}
      html:root body {overflow-y:visible !important}
    ` : '') + `
      :is(#adsolo-nonexistent, *):not(${kept},${kept} *) {
        visibility:hidden !important; pointer-events:none !important;
      }
      :is(#adsolo-nonexistent, *):not(${kept},${kept} *)::before,
      :is(#adsolo-nonexistent, *):not(${kept},${kept} *)::after,
      :not(${kept},${kept} *)::backdrop {visibility:hidden !important; background:transparent !important}
      :is(#adsolo-nonexistent, *)${kept} {
        visibility:visible !important; pointer-events:auto !important;
        ${outline ? 'outline:2px solid #2855eb !important; outline-offset:2px !important' : ''}
      }
      :is(#adsolo-nonexistent, *)${hidden} {opacity:0 !important;pointer-events:none !important}
      :is(#adsolo-nonexistent, *)${hidden} * {pointer-events:none !important;visibility:hidden !important}
    `;
    if (sheet.adsoloCSS !== css) {
      sheet.replaceSync(css);
      sheet.adsoloCSS = css;
    }
  }
  function unstyle(root) {
    const sheet = sheets.get(root);
    if (!sheet) return;
    root.adoptedStyleSheets = root.adoptedStyleSheets.filter(s => s !== sheet);
    sheets.delete(root);
  }
  function frameMode(el, mode, force = false) {
    const item = frames.get(el);
    if (!item || (!force && item.mode === mode)) return;
    item.mode = mode;
    if (mode === 'off') item.match = false;
    try { el.contentWindow?.postMessage({tag:frameTag,mode},'*'); } catch {}
  }
  function loaded(e) {
    if (!on || !frames.has(e.target)) return;
    const state = frames.get(e.target);
    state.match = false;
    frameMode(e.target, state.mode, true);
    schedule();
  }
  // Frames exchange mode and presence only. Never send URLs, selectors or storage.
  window.addEventListener('message', async e => {
    const msg = e.data;
    if (!msg || msg.tag !== frameTag || !e.source) return;
    if (!main && e.source === parent && ['off','normal','extra'].includes(msg.mode)) {
      const changed = on !== (msg.mode !== 'off') || extra !== (msg.mode === 'extra');
      const id = ++generation;
      if (!changed || !chrome.runtime?.id) return;
      if (msg.mode !== 'off') {
        const mode = await chrome.runtime.sendMessage({type:'frameCheck'}).catch(() => 'off');
        if (id !== generation || mode !== msg.mode) return;
      }
      extra = msg.mode === 'extra';
      enable(msg.mode !== 'off');
    } else if (on && typeof msg.match === 'boolean') {
      for (const [el, item] of frames) {
        if (el.contentWindow === e.source && item.mode !== 'off' && item.match !== msg.match) {
          item.match = msg.match;
          schedule();
          break;
        }
      }
    }
  });
  function mute(media) {
    const next = new Set();
    for (const el of media) {
      if (within(el,marked) && !within(el,blocked)) continue;
      if (silenced.has(el) || !el.muted) {
        next.add(el);
        if (!el.muted) el.muted = true;
      }
    }
    for (const el of silenced) if (!next.has(el)) el.muted = false;
    silenced = next;
  }
  function schedule() {
    if (!on || timer || document.hidden) return;
    timer = setTimeout(scan, Math.max(110, lastScan + 400 - performance.now()));
  }
  function scan() {
    clearTimeout(timer);
    timer = null;
    if (!on) return;
    lastScan = performance.now();
    observer.disconnect();
    const roots = [document], active = new Set(), hits = new Set(), exclude = new Set();
    const media = [], now = new Set();
    for (const root of roots) {
      const inside = root.host && within(root.host,hits);
      if (!inside) {
        active.add(root);
        for (const sel of rules.hide) {
          try {
            for (const el of root.querySelectorAll(sel)) {
              if (!el.matches('html,body') && el !== panel) exclude.add(el);
            }
          } catch {}
        }
        for (const el of AdSoloDetect(root,extra,rules)) {
          if (el !== panel && !within(el,exclude)) hits.add(el);
        }
      }
      for (const el of root.querySelectorAll('*')) {
        if (el.shadowRoot) roots.push(el.shadowRoot);
        if (el.localName === 'audio' || el.localName === 'video') media.push(el);
        if (el.localName !== 'iframe') continue;
        now.add(el);
        if (!frames.has(el)) frames.set(el,{match:false});
        frameMode(el, within(el,hits) || within(el,exclude) ? 'off' : extra ? 'extra' : 'normal');
        if (frames.get(el).match) hits.add(el);
      }
    }
    for (const el of frames.keys()) if (!now.has(el)) frames.delete(el);
    const unique = new Set();
    for (const el of hits) if (!within(parentOf(el),hits)) unique.add(el);
    const old = latest[current];
    latest = [...unique].sort((a,b) => {
      const order = a.compareDocumentPosition(b);
      return order & 1 ? 0 : order & 4 ? -1 : 1;
    });
    current = latest.indexOf(old);
    if (main) {
      controls();
      unique.add(panel);
    }
    marked = patch(marked,unique,mark);
    blocked = patch(blocked,exclude,skip);
    for (const root of sheets.keys()) if (!active.has(root)) unstyle(root);
    for (const root of active) style(root);
    mute(media);
    report();
    for (const root of roots) observer.observe(root,{
      childList:true,subtree:true,characterData:true,attributes:true,
      attributeFilter:['data-is-ad','data-ad-playing','data-ad-state','class','id','src','href','alt','title','aria-label','data-src',
        'data-ad-slot','data-ad-client','data-google-query-id','data-ad','data-sponsored',
        'data-ad-id','data-ad-unit','data-advertisement','rel','data-testid','width','height']
    });
  }
  function report() {
    const status = on ? latest.length : -1;
    if (status === lastStatus) return;
    lastStatus = status;
    if (main) {
      if (chrome.runtime?.id) chrome.runtime.sendMessage({type:'badge',on,count:latest.length}).catch(()=>{});
    } else {
      parent.postMessage({tag:frameTag,match:status > 0},'*');
    }
  }
  function jump(step = 1) {
    if (!latest.length) return;
    for (let i = 0; i < latest.length; i++) {
      current = (current + step + latest.length) % latest.length;
      const el = latest[current];
      const box = el.getBoundingClientRect();
      if (!el.isConnected || box.width < 2 || box.height < 2 || !el.checkVisibility?.({opacityProperty:true,visibilityProperty:true}) && typeof el.checkVisibility === 'function') continue;
      el.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
      el.animate([{outline:'4px solid #2855eb',outlineOffset:'3px'},{outline:'0 solid transparent',outlineOffset:'8px'}],650);
      controls();
      return true;
    }
    current = -1;
    return false;
  }
  function controls() {
    if (!panel) {
      panel = document.createElement('div');
      panel.style.cssText = 'all:initial; position:fixed!important; bottom:16px!important; right:16px!important; z-index:2147483647!important; outline:none!important';
      const root = panel.attachShadow({mode:'closed'});
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(`
        section{font:13px/1.5 system-ui,sans-serif;display:flex;align-items:center;gap:10px;background:#142953;color:white;box-shadow:0 4px 20px #14295333;border-radius:12px;padding:7px 10px 7px 14px;white-space:nowrap}
        b{color:#71efcd;font-variant-numeric:tabular-nums}
        button{font:inherit;cursor:pointer;border:0;color:#fff;background:#ffffff17;border-radius:7px;padding:5px 9px}
        button:hover{background:#2855eb} button[hidden]{display:none}`);
      root.adoptedStyleSheets = [sheet];
      const row = document.createElement('section');
      textEl = document.createElement('span');
      countEl = document.createElement('b');
      nextBtn = document.createElement('button');
      nextBtn.textContent = '下一处 ↓';
      nextBtn.onclick = e => { if (e.isTrusted && !jump()) textEl.textContent = '暂无可定位的广告'; };
      const exit = document.createElement('button');
      exit.textContent = '恢复网页';
      exit.onclick = e => {
        if (e.isTrusted) chrome.storage.local.set({[key]:{...local,on:false}});
      };
      row.append(textEl,countEl,nextBtn,exit);
      root.append(row);
    }
    if (!panel.isConnected) document.documentElement.append(panel);
    textEl.textContent = latest.length ? '只看广告' : '未识别到广告';
    countEl.textContent = latest.length ? (current < 0 ? latest.length+' 处' : (current+1)+' / '+latest.length) : '';
    nextBtn.hidden = !latest.length;
  }
  function enable(state) {
    on = state;
    clearInterval(watch);
    if (on) {
      document.addEventListener('visibilitychange',schedule);
      window.addEventListener('load', loaded, true);
      scan();
      // Catch late shadow roots and changes in attributes referenced by site rules.
      watch = setInterval(() => {
        if (!chrome.runtime?.id) return enable(false);
        if (!document.hidden && performance.now()-lastScan > 3500) schedule();
      }, 4000);
    } else {
      observer.disconnect();
      document.removeEventListener('visibilitychange',schedule);
      window.removeEventListener('load',loaded,true);
      clearTimeout(timer);
      timer = null;
      for (const el of frames.keys()) frameMode(el,'off');
      frames.clear();
      for (const root of sheets.keys()) unstyle(root);
      marked = patch(marked,new Set(),mark);
      blocked = patch(blocked,new Set(),skip);
      mute([]);
      panel?.remove();
      latest = [];
      current = -1;
      report();
    }
  }
  if (!main) return;
  async function settings() {
    const data = await chrome.storage.local.get([key,'globalOn','extra','outline']);
    globalOn = !!data.globalOn;
    extra = data.extra !== false;
    outline = !!data.outline;
    local = data[key] || {};
    rules = local.rules || empty;
    enable(local.on ?? globalOn);
  }
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && [key,'globalOn','extra','outline'].some(k => k in changes)) settings();
  });
  window.addEventListener('pageshow', e => { if(e.persisted) settings(); });
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg.type === 'frameState') return void reply(!on ? 'off' : extra ? 'extra' : 'normal');
    if (msg.type === 'next') return void reply({ok:jump()});
    if (msg.type === 'status') reply({site,key,globalOn,extra,outline,on,count:latest.length,local,rules});
  });
  settings();
})();
