const {chromium} = require('playwright');
const path = require('node:path');
const ext = path.resolve(__dirname, '..');
const browsers = {
  chrome: process.env.CHROME_PATH || chromium.executablePath(),
  edge: process.env.EDGE_PATH || '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
};
const results = path.join(ext, 'test-results');
require('node:fs').mkdirSync(results, {recursive:true});
async function launch(name) {
const ctx=await chromium.launchPersistentContext('',{headless:true,executablePath:browsers[name],args:['--disable-extensions-except='+ext,'--load-extension='+ext,'--no-first-run','--disable-background-networking']});
console.log(name,ctx.browser()?.version());
try {
const sw=ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker',{timeout:4500});
console.log(sw.url());
const assert = require('node:assert/strict');
const fs=require('fs');
const extension=sw.url().replace('worker.js','');
const html=`<!doctype html><style>div,article,aside{padding:5px} iframe{height:60px}.own{visibility:visible!important}</style>
<body><h1>普通正文</h1><p class="own">普通内容</p>
<div class="ordinary">无关内容</div><div class="address">地址</div><div class="ad-free">免费阅读</div>
<div class="ad-banner" id="topslot"><b>广告素材</b></div>
<article id="news"><b>本周关注</b></article><article id="story"><span>Sponsored</span><strong>信息流</strong></article>
<div id="inline" data-ad-slot="1">广告位</div><div id="later">待更新</div>
<iframe title="Advertisement" id="direct" src="https://other.test/one"></iframe>
<iframe id="nested" src="https://other.test/two"></iframe><iframe id="nothing" src="https://other.test/three"></iframe>
<div id="shadow"></div><div id="video" class="html5-video-player"><video></video><p>普通视频</p></div>
<a id="adlink" href="https://googleads.g.doubleclick.net/pagead/aclk?id=4">广告点击链接</a>
<section class="has-ads"><h2>正常栏目</h2></section>
<article id="paid"><span>由品牌赞助</span><p>合作</p></article>
<div id="sound" data-ad-playing="true"><audio></audio></div>
<div id="shop" data-asin="ABC"><a href="/sspa/click">商品</a></div>
<div id="dimensions" style="width:300px;height:250px">标准广告位</div>
<aside class="interstitial-ad">全屏</aside><div id="manual">本站自定义</div><video muted id="mute"></video>
<div id="float" class="floatingAd">悬浮</div><div id="box" class="promo">增强识别</div>
<script>document.querySelector('#shadow').attachShadow({mode:'open'}).innerHTML='<b>普通文字</b><div class="ad-widget">Shadow 广告</div>'</script>`;
const demo=fs.readFileSync(path.join(ext,'功能验证.html'),'utf8');
await ctx.route('https://**/*',route=>{
  const u=new URL(route.request().url());
  const body=u.pathname==='/demo'?demo:u.pathname==='/two'?'<h1>inner</h1><div class="ad-slot">ad here</div>':u.pathname==='/'?html:'<h1>Hello</h1>';
  return route.fulfill({contentType:'text/html;charset=utf-8',headers:{'Content-Security-Policy':"default-src 'none'; frame-src https:; style-src 'unsafe-inline'; script-src 'unsafe-inline'"},body});
});
const p=await ctx.newPage();
const errors=[];
ctx.on('weberror',err=>errors.push(String(err.error())));
await p.goto('https://local.test/');await p.waitForTimeout(250);
const vis=async (s,wanted=true,page=p) => {
  const v=await page.locator(s).first().evaluate(e=>getComputedStyle(e).visibility);
  assert.equal(v,wanted?'visible':'hidden',s+' '+v);
};
const set=async (obj)=>{await sw.evaluate(data=>chrome.storage.local.set(data),obj);await p.waitForTimeout(650)};
await vis('h1');
console.log('off OK');
const popup=await ctx.newPage();
await popup.goto(extension+'popup.html');
await p.bringToFront();
await popup.reload();
await popup.waitForTimeout(350);
const click=async s=>popup.locator(s).evaluate(el=>el.click());
const shot=async (state)=>{
  await popup.setViewportSize({width:344,height:650});
  if (name==='chrome') await popup.locator('body').screenshot({path:results+'/'+name+'-'+state+'.png'});
}
console.log(errors);console.log(await popup.locator('body').innerText());
await shot('off');
await click('#on');
await p.waitForTimeout(1150);
console.log('storage',await sw.evaluate(()=>chrome.storage.local.get()));
console.log('kept',await p.locator('[data-adsolo-keep]').evaluateAll(els=>els.map(e=>e.id||e.className)));
await shot('on');
if(name==='chrome') await p.screenshot({path:results+'/'+name+'-test.png'});
await vis('h1',false);
for(const s of ['.own','.has-ads h2','.ordinary','.address','.ad-free','#news','#later','#nothing','#video','#manual','#shadow b'])await vis(s,false);
for(const s of ['#paid p','#sound','#shop','#dimensions','.interstitial-ad','#topslot b','#story strong','#inline','#direct','#nested','#shadow .ad-widget','#adlink','#float','#box'])await vis(s);
await vis('h1',true,p.frameLocator('#direct'));
await vis('h1',false,p.frameLocator('#nested'));
await vis('.ad-slot',true,p.frameLocator('#nested'));
assert(await p.locator('#video video').evaluate(e=>e.muted));
console.log('visibility, media mute, frame & shadow OK');
await p.evaluate(()=>{document.querySelector('#later').dataset.adSlot='x';document.querySelector('#video').classList.add('ad-showing')});
await p.waitForTimeout(650);await vis('#later');await vis('#video');assert(!await p.locator('#video video').evaluate(e=>e.muted));
await p.evaluate(()=>document.querySelector('#video').classList.remove('ad-showing'));
await p.waitForTimeout(700);await vis('#video',false);
console.log('dynamic + video transitions OK');
await click('#extra');await p.waitForTimeout(850);await vis('#box',false);await vis('#dimensions',false);
await popup.locator('#keep').evaluate(e=>e.value='#manual');
await popup.locator('#hide').evaluate(e=>e.value='#inline');
await click('#save');await p.waitForTimeout(850);await vis('#manual');await vis('#inline',false);
await click('#next');await p.waitForTimeout(250);
console.log('popup, extra and rules OK');
await click('#on');await p.waitForTimeout(850);
await vis('h1');await vis('#video');await vis('#shadow b');
await vis('h1',true,p.frameLocator('#nested'));
assert(!await p.locator('#video video').evaluate(e=>e.muted));
assert(await p.locator('#mute').evaluate(e=>e.muted));
assert.equal(await p.locator('[data-adsolo-keep],[data-adsolo-hide]').count(),0);
console.log('restore OK');
await set({globalOn:true});await vis('h1');
await p.goto('https://demo.test/demo');await p.waitForTimeout(2650);
console.log('demo',await p.locator('[data-adsolo-keep]').evaluateAll(els=>els.map(e=>e.id||e.className)));
if(name==='chrome') await p.screenshot({path:results+'/'+name+'-demo.png'});
await vis('header',false);
assert.equal(await p.locator('main [data-adsolo-keep]').count(),5);
await p.goto('https://demo.test/none');await p.waitForTimeout(500);await vis('h1',false);
await p.mouse.click(1224,678);
await p.waitForTimeout(500);await vis('h1');
assert.deepEqual(errors,[]);
console.log('global override, 5 demo slots, no-ad exit OK');
} finally {await ctx.close()}
}
launch(process.argv[2]||'chrome').catch(e=>{console.error(e);process.exitCode=1});
