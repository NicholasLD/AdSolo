chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg.type !== 'badge' || sender.frameId !== 0 || !sender.tab) return;
  const tabId = sender.tab.id;
  chrome.action.setBadgeBackgroundColor({tabId, color: '#2855eb'}).catch(() => {});
  const text = msg.on ? (msg.count > 99 ? '99+' : String(msg.count)) : '';
  chrome.action.setBadgeText({tabId, text}).catch(() => {});
});

// An embedded page cannot turn filtering on when the top-level tab has it off.
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type !== 'frameCheck' || !sender.frameId || !sender.tab) return;
  chrome.tabs.sendMessage(sender.tab.id, {type:'frameState'}, {frameId:0})
    .then(mode => reply(mode || 'off')).catch(() => reply('off'));
  return true;
});
