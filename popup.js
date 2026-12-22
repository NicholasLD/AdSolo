const $ = id => document.getElementById(id);
let tab, state, busy = false;
const toggles = ['on','extra','outline','globalOn'];
const ask = type => chrome.tabs.sendMessage(tab.id,{type},{frameId:0});
async function refresh(init = false) {
  if (busy) return;
  try {
    const info = await ask('status');
    if (!info || (state && info.key !== state.key)) throw Error();
    state = info;
    document.body.classList.toggle('active',info.on);
    $('mode').textContent = info.on ? '本站只看广告' : '本站显示原网页';
    $('domain').textContent = info.site === 'file:' ? '本地文件' : info.site;
    $('domain').title = $('domain').textContent;
    $('readout').replaceChildren();
    if (info.on) {
      const n = document.createElement('b');
      n.textContent = info.count;
      $('readout').append(n,'处广告位');
    } else $('readout').textContent = '保留广告原位';
    $('next').disabled = info.on && !info.count;
    $('next').textContent = info.on ? info.count ? '下一处 ↓' : '等待广告加载' : '开启只看广告';
    for (const k of toggles) {
      $(k).disabled = false;
      $(k).checked = info[k];
    }
    $('ruleCount').textContent = info.rules.keep.length + info.rules.hide.length || '';
    if (init) {
      $('keep').value = info.rules.keep.join('\n');
      $('hide').value = info.rules.hide.join('\n');
    }
  } catch {
    $('mode').textContent = '暂时无法使用';
    $('domain').textContent = '请打开普通网页并刷新';
    $('readout').textContent = '当前页面不可用';
    $('notice').textContent = '新安装后请刷新网页。浏览器内部页和扩展商店受保护，本地文件需单独允许访问。';
    for (const k of [...toggles,'next']) $(k).disabled = true;
    document.querySelector('details').hidden = true;
  }
}
async function save(data, init = false) {
  busy = true;
  try {
    await chrome.storage.local.set(data);
    $('notice').textContent = '';
  } catch {
    $('notice').textContent = '无法保存设置，请检查扩展存储空间。';
  } finally {
    busy = false;
    setTimeout(() => refresh(init),80);
  }
}
for (const k of toggles) $(k).onchange = () => {
  const value = $(k).checked;
  if (k === 'on') save({[state.key]:{...state.local,on:value}});
  else {
    const update = {[k]:value};
    if (k === 'globalOn' && state.local.on !== undefined) {
      $('feedback').textContent = '本站有独立开关。恢复默认值后将跟随全局设置。';
    }
    save(update);
  }
};
$('next').onclick = async () => {
  if (!state.on) return $('on').click();
  const result = await ask('next');
  $('notice').textContent = result.ok ? '' : '广告位尚无可见尺寸，请滚动网页或等待加载。';
};
$('reset').onclick = () => {
  $('feedback').textContent = '本站已恢复默认设置。';
  save({[state.key]:{}},true);
};
$('save').onclick = () => {
  const rules = {};
  for (const k of ['keep','hide']) {
    rules[k] = [...new Set($(k).value.split(/\n/).map(v => v.trim()).filter(Boolean))];
    for (const sel of rules[k]) {
      try { document.querySelector(sel); }
      catch {
        $('feedback').textContent = '选择器格式错误，未保存。请检查 ' + sel;
        return;
      }
    }
  }
  $('feedback').textContent = '规则已保存。';
  save({[state.key]:{...state.local,rules}});
};
(async () => {
  [tab] = await chrome.tabs.query({active:true,currentWindow:true});
  await refresh(true);
  setInterval(refresh,800);
})();
