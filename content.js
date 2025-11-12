let KEYWORDS = [];

// 从 storage 加载关键词
function loadKeywords(callback) {
  chrome.storage.local.get({ keywords: [] }, (data) => {
    KEYWORDS = data.keywords.map(k => k.trim()).filter(k => k);
    console.log("读取到关键词：", KEYWORDS);
    if (callback) callback();
  });
}

// 检查文本中是否包含关键词
function containsKeyword(text) {
  if (!text) return null;
  const lower = text.toLowerCase();
  for (const k of KEYWORDS) {
    if (lower.includes(k.toLowerCase())) return k;
  }
  return null;
}

// 重定向到屏蔽页
function redirectToBlocked(keyword) {
  if (window.top === window) {
    const blockedUrl = chrome.runtime.getURL(`blocked.html?kw=${encodeURIComponent(keyword)}`);
    console.log("跳转到屏蔽页：", blockedUrl);
    window.location.replace(blockedUrl);
  }
}

// 扫描页面文本
function scanAndAct(root = document.body) {
  const text = root.innerText || "";
  const hit = containsKeyword(text);
  console.log("扫描文本，命中关键词：", hit);
  if (hit) {
    redirectToBlocked(hit);
    return;
  }
  // // Only remove elements
  // const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null, false);
  // const nodesToRemove = [];
  // let n;
  // while (n = walker.nextNode()) {
  //   if (containsKeyword(n.nodeValue)) {
  //     nodesToRemove.push(n.parentNode.parentNode);
  //   }
  // }
  // nodesToRemove.forEach(el => {
  //   try { el.remove(); } catch (e) { /* 忽略 */ }
  // });
}

const observer = new MutationObserver((mutations) => {
  for (const m of mutations) {
    if (m.addedNodes && m.addedNodes.length) {
      // 扫描新增节点（避免每次都全量扫描）
      m.addedNodes.forEach(node => {
        if (node.nodeType === Node.ELEMENT_NODE) {
          scanAndAct(node);
        }
      });
    }
  }
});

// 页面加载逻辑
function start() {
  if (document.body) {
    scanAndAct(document.body);
    observer.observe(document.body, { childList: true, subtree: true });
  } else {
    new MutationObserver((mutations, obs) => {
      if (document.body) {
        scanAndAct(document.body);
        observer.observe(document.body, { childList: true, subtree: true });
        obs.disconnect();
      }
    }).observe(document.documentElement, { childList: true });
  }
}

// 初次加载关键词后执行
loadKeywords(start);

// 监听关键词变化（比如用户在 Options 页面修改了）
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.keywords) {
    KEYWORDS = changes.keywords.newValue.map(k => k.trim());
    console.log("关键词已更新：", KEYWORDS);
  }
});
