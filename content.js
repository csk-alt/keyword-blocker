let KEYWORDS = [];
let BLOCKED_SITES = [];
let WHITELITST_SITES = [];

// 从 storage 加载配置
function loadData(callback) {
  chrome.storage.local.get({ keywords: [], blockedSites: [], whitelistSites: [] }, (data) => {
    // 1. 处理内容关键词
    KEYWORDS = data.keywords.map(k => k.trim()).filter(k => k);
    
    // 2. 🆕 处理网址黑名单
    BLOCKED_SITES = data.blockedSites.map(s => s.trim()).filter(s => s);
    
    // 3. 🆕 处理网址白名单
    WHITELIST_SITES = data.whitelistSites.map(s => s.trim()).filter(s => s);

    console.log("配置加载完毕");
    
    // 🚀 加载完配置立刻检查一次 URL (优先级最高)
    if (checkUrlAndAct()) return;

    if (callback) callback();
  });
}

function checkUrlAndAct() {
  // 获取当前完整 URL 并转小写
  const currentUrl = window.location.href.toLowerCase();
  
  for (const site of BLOCKED_SITES) {
    // 简单的包含匹配 (例如存 "youtube" 即可匹配 "www.youtube.com")
    if (currentUrl.includes(site.toLowerCase())) {
      console.log("URL 命中黑名单：", site);
      redirectToBlocked("URL: " + site);
      return true; // 返回 true 表示已拦截
    }
  }
  return false;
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

function isWhitelisted() {
  const currentUrl = window.location.href.toLowerCase();
  return WHITELIST_SITES.some(site => currentUrl.includes(site.toLowerCase()));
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

  // 每次扫描内容前，顺便检查一下 URL (防止单页应用 SPA 切换路由但不刷新页面)
  if (checkUrlAndAct()) return;

  // 如果当前 URL 在白名单中，跳过关键词扫描
  if (isWhitelisted()) return;

  const text = root.innerText || "";
  const hit = containsKeyword(text);
  console.log("扫描文本，命中关键词：", hit);
  if (hit) {
    redirectToBlocked("KW: " + hit);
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
  // DOM 发生变化时，也优先检查 URL
  if (checkUrlAndAct()) {
    observer.disconnect(); // 如果 URL 违规，直接断开观察，准备跳转
    return;
  }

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
  // 如果 URL 已经被 checkUrlAndAct 拦截了，就不需要启动 DOM 扫描了
  if (checkUrlAndAct()) return;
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
loadData(start);

// 监听配置变化
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local") {
    if (changes.whitelistSites) {
      WHITELIST_SITES = changes.whitelistSites.newValue.map(s => s.trim());
    }
    // 更新内容关键词
    if (changes.keywords) {
      KEYWORDS = changes.keywords.newValue.map(k => k.trim());
      // 重新扫描页面
      scanAndAct(document.body);
    }
    // 🆕 更新网址黑名单
    if (changes.blockedSites) {
      BLOCKED_SITES = changes.blockedSites.newValue.map(s => s.trim());
      // 立即检查 URL
      checkUrlAndAct();
    }
  }
});
