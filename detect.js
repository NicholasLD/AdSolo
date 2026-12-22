// Local heuristics only. Never fetch, duplicate or click an ad.
const AdSoloDetect = (() => {
  const slots = [
    'ins.adsbygoogle','[data-ad-slot]','[data-ad-client]','[data-ad-unit]','[data-ad-unit-id]',
    '[data-advertisement]','[data-advertiser-id]','[data-google-query-id]','[data-ad-format]',
    '[data-ad-id]','[data-ad-placement]','[data-ad-preview="message"]','[data-ad-container]',
    '[data-advertising]','[data-ad-name]','[data-ad="true"]','[data-sponsored="true"]',
    '[data-advertisement-id]','[data-ad-unit-path]','[data-ad-placement-id]',
    '[data-advertiser]','[data-ad-status="filled"]','[data-ad-type]','[data-sponsor]',
    '[data-ad-slot-id]','[data-advert]','[data-advertising-id]','[data-testid="ad"]','[data-text-ad]',
    '[id^="div-gpt-ad"]','[id^="google_ads_"]','[id^="aswift_"]','[id^="google_ads_iframe"]',
    '#tads','#tadsb','#tads_top','#tads_bottom','#bottomads','#b_results .b_ad','.b_ad','.ec-tuiguang','.ec_wise_ad',
    '[data-tuiguang]','[tpl*="commercial"]','.s-result-item.AdHolder','.s-sponsored-list-header',
    'ytd-ad-slot-renderer','ytd-promoted-sparkles-web-renderer','ytd-in-feed-ad-layout-renderer',
    'ytd-display-ad-renderer','ytd-action-companion-ad-renderer','ytd-promoted-video-renderer',
    '.html5-video-player.ad-showing','.video-ads.ytp-ad-module:not(:empty)',
    '[data-ad-playing="true"]','[data-ad-state="playing"]','[data-is-ad="true"]',
    '.ima-ad-container','.vjs-ad-playing','.vjs-ad-loading','.jw-flag-ads',
    '.OUTBRAIN','[data-widget-id][data-ob-template]','[id^="taboola-"]','.trc_rbox',
    '[itemtype$="/WPAdBlock"]','[aria-roledescription="advertisement" i]',
    '[rel~="sponsored" i]','[data-advertorial]','[data-native-ad]',
    'amp-ad','amp-embed[type="taboola"]','gpt-ad','ad-slot','ad-banner','ad-unit',
    'ad-container','ad-placement','dfp-ad','google-ad','adsense-ad'
  ].join(',');
  const networks = new Set((
    'doubleclick.net doubleclick.com googlesyndication.com googleadservices.com googletagservices.com ' +
    'adservice.google.com ads.google.com amazon-adsystem.com adsystem.amazon.com media.net ' +
    'adnxs.com adform.net criteo.com criteo.net pubmatic.com rubiconproject.com casalemedia.com ' +
    'adsrvr.org adroll.com openx.net taboola.com outbrain.com mgid.com revcontent.com ' +
    'teads.tv smartadserver.com serving-sys.com yieldmo.com quantserve.com adzerk.net ' +
    'ad-delivery.net popads.net propellerads.com adsterra.com exoclick.com ad.doubleclick.net ' +
    'ads.yahoo.com ads.twitter.com ads.linkedin.com ad.atdmt.com bat.bing.com ads.msn.com ' +
    'adsystem.com yandexadexchange.net adfox.ru ad.mail.ru ads.reddit.com ' +
    'cpro.baidu.com pos.baidu.com eclick.baidu.com cb.baidu.com union.baidu.com ' +
    'cpro.baidustatic.com hmcdn.baidu.com fpb.sohu.com ad.sina.com.cn sax.sina.com.cn ' +
    'alimama.com tanx.com click.taobao.com s.click.taobao.com ' +
    'gdt.qq.com l.qq.com e.qq.com ad.qq.com tangram.e.qq.com ad.tencent.com ' +
    'pangle.io pangolin-sdk-toutiao.com bytedance-ads.com oceanengine.com ad.toutiao.com ' +
    'ad.163.com ad.360.cn ad.sogou.com ad.xiaomi.com ad.youku.com ad.iqiyi.com ad.funshion.com ad.cmvideo.cn ad.bilibili.com ads.youtube.com ads-api.twitter.com ads.tiktok.com ads.pinterest.com ' +
    'union.jd.com jzt.jd.com x.jd.com u.jd.com click.union.jd.com clk.vip.com'
  ).split(/\s+/));
  const names = /(?:^|[\s_:.\-/])(?:ads?|adverts?|advertisements?|advertising|advertorial|sponsored|sponsorship|sponsor(?:ed)?[-_]?(?:content|story|card)|paid[-_]?post|promoted[-_]?(?:post|tweet|listing|content)|adsense|adchoices|adserver|advertslot|doubleclick|dfp|gptad|guanggao|tuiguang|ggslot|廣告|广告)(?:$|[\s_:.\-/]|\d)/i;
  const joined = /(?:^|[\s_-])(?:(?:google|sticky|native|float|floating|banner|display|video|infeed|sidebar|popup|overlay|top|bottom|header|footer|text|inline|mobile|feed|pre|mid|post|player|audio|search|right|left|interstitial|rewarded|splash|inpage|preroll|midroll|postroll)ads?|ads?(?:container|unit|wrapper|space|slot|box|side|area|banner|block|frame|zone|vert|layer|panel|wrap|vertisement|content|holder|label|tile|card|module|section|widget|display|placement|break|player|video|overlay|roll|image|view|link|item|list|popup|float|service|tag|code|rotation|position|skin|manager|rail))(?:$|[\s_-]|\d)/i;
  const excludeName = /(?:has|contains|with|enable|supports)[-_]ads?\b|ad[-_]?(?:block(?:er|ing|ed|plus|detect)|free|settings|preferences|disabled|consent)|(?:no|disable|without|remove|hide)[-_]?ads?\b/i;
  const label = /^(?:广告(?:位|推广)?|廣告|赞助(?:内容|商提供)?|贊助|赞助商广告|推广(?:链接|内容)?|推廣|商业推广|商业合作|付费推广|品牌合作|广告赞助|广告主|赞助商|品牌赞助|特约赞助|付费内容|付費推廣|商业广告|竞价推广|ad(?:s|vert|vertisement|vertising)?|sponsored(?: content| post| link| products?)?|promoted(?: content| post)?|paid (?:partnership|promotion|content)|reklame|anúncio|promocionado|gesponsert|sponsorisé|publicité|anzeige|publicidad|광고|スポンサー|広告|реклама)[·:：]?$/iu;
  const loose = /(?:^|[\s_-])(?:promo(?:tion|ted)?|commercial|affiliate|sponsor|preroll|midroll|postroll|interstitial|rewarded|billboard|leaderboard|skyscraper|mrec|takeover|masthead[-_]banner|软广|推广位)(?:[\s_-]|$)/i;
  const sizes = new Set('970x250 970x90 728x90 468x60 320x50 320x100 300x250 336x280 300x600 160x600 120x600 300x50 250x250 300x1050'.split(' '));
  const card = 'article,li,tr,figure,[role="article"],[role="listitem"],[data-asin],.result,.b_algo,.c-container,.feed-item,.card,.post,.item,[data-testid="tweet"],[data-testid="cellInnerDiv"],ytd-rich-item-renderer';
  const unsafe = 'html,body,head,script,style,template,svg script,meta,link,noscript,title,base';
  function container(el) {
    let p = el, fallback = el;
    for (let i = 0; p && i < 7 && !p.matches('html,body,main,nav,header,footer,section[role="feed"],[role="main"],[role="feed"]'); i++, p = p.parentElement) {
      if (p.matches(card)) return p;
      if (p.matches('#app,#root,[role="application"],[role="region"],.container,.page,.layout') ||
          (p !== el && p.querySelector('main,nav,[role="main"],[role="feed"],article + article'))) break;
      if (fallback === el && p !== el && p.childElementCount <= 10 &&
          p.matches('div,aside,section,a,figure') && p.querySelector('img,iframe,video,a[href],button,h2,h3')) fallback = p;
      if (p.matches('ul,ol,table') || p.childElementCount > 16) break;
    }
    return fallback;
  }
  function adURL(el, extra) {
    let raw = el.getAttribute('href') || el.getAttribute('data-src') || el.getAttribute('src') || el.getAttribute('data');
    if (!raw || /^(?:data|javascript|blob):|^#/i.test(raw)) return false;
    try {
      const url = new URL(raw, document.baseURI);
      if (!/^https?:$/.test(url.protocol)) return false;
      let domain = url.hostname;
      while (domain.includes('.')) {
        if (networks.has(domain)) return true;
        domain = domain.slice(domain.indexOf('.') + 1);
      }
      return /^(?:ads?|adserver|adservice|adclick|adverts)\./i.test(url.hostname) ||
        /\/(?:aclk|pagead|ads?|adclick|adserver|adsystem|adserve|adframe|advertisements?|adimages|adverts|sponsored|sponsored-products|gp\/slredirect|sspa\/click|baidu\.php)(?:[._/-]|$)/i.test(url.pathname) ||
        (extra && /[?&](?:gclid|msclkid|ad_id|affiliate_id|aff_id|utm_medium=(?:cpc|cpm|paid|display)\b)/i.test(url.search));
    } catch { return false; }
  }
  function find(root, extra, rules) {
    const found = new Set();
    const add = el => {
      if (el && !el.matches(unsafe) && !el.closest('head,template,noscript')) found.add(el);
    };
    for (const el of root.querySelectorAll(slots)) add(el);
    for (const sel of rules.keep) {
      try { for (const el of root.querySelectorAll(sel)) add(el); } catch {}
    }
    for (const el of root.querySelectorAll('[class],[id]')) {
      if (el.matches(unsafe)) continue;
      const name = ((el.id || '') + ' ' + (el.getAttribute('class') || ''))
        .replace(/([a-z])([A-Z])/g, '$1-$2');
      if (excludeName.test(name)) continue;
      if (names.test(name) || joined.test(name) || (extra && loose.test(name))) {
        add(/(?:badge|label|disclaimer|sponsor-tag|disclosure)/i.test(name) ? container(el) : el);
      }
    }
    for (const el of root.querySelectorAll('a[href],iframe,img,embed,object,video,audio,source,canvas,ins,[aria-label],[title],[alt],span,small,em,b,strong,i,div,aside,p,button,mark,label')) {
      if (found.has(el)) continue;
      if (el.matches('a[href],img,iframe,video,audio,source,embed,object') && adURL(el,extra)) {
        const target = el.closest('a[href],audio,video,picture') || el;
        add(target.matches('a[href]') ? target.closest('li,[data-asin],.result,.b_algo') || target : target);
        continue;
      }
      if (extra && el.matches('iframe,img,embed,object,video,canvas,ins,[style*="width"]')) {
        const w = parseInt(el.getAttribute('width') || el.style.width);
        const h = parseInt(el.getAttribute('height') || el.style.height);
        if (sizes.has(w+'x'+h)) { add(el.closest('a') || el); continue; }
      }
      if (!el.hasAttribute('aria-label') && !el.hasAttribute('title') && !el.hasAttribute('alt') &&
          (el.childElementCount || el.firstChild?.nodeType !== 3)) continue;
      const texts = [el.getAttribute('aria-label'),el.getAttribute('title'),el.getAttribute('alt')];
      if (!el.childElementCount && el.firstChild?.nodeType === 3) texts.push(el.firstChild.data);
      if (texts.some(t => t && t.length < 64 && (label.test(t.trim().replace(/\s+/g,' ')) ||
          /^(?:sponsored by |paid partnership with |promoted by |由.{1,24}赞助|广\s+告$|广告[·丨|｜])/iu.test(t.trim())))) {
        add(el.matches('iframe,video,audio,img,embed,object,aside,article') ? el : container(el));
      }
    }
    return found;
  }
  return find;
})();
