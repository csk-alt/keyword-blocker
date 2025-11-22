document.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  // 获取参数，如果没有则为空字符串
  const rawKw = params.get("kw") || "";
  
  const titleEl = document.querySelector("h1");
  const descEl = document.querySelector("#reason-container p");
  const kwEl = document.getElementById("reason-kw");

  // 识别是 "网址拦截" 还是 "内容拦截"
  // 我们约定：如果在 content.js 里传入的是 "URL拦截: xxx.com"
  if (rawKw.startsWith("URL:")) {
    titleEl.textContent = "网站黑名单拦截";
    descEl.textContent = "您试图访问的网站已被加入黑名单：";
    // 去掉前缀，只显示网址
    kwEl.textContent = rawKw.replace("URL:", "").trim();
  } 
  else if (rawKw) {
    titleEl.textContent = "内容合规拦截";
    descEl.textContent = "页面内容包含以下敏感关键词：";
    kwEl.textContent = rawKw;
  } 
  else {
    // 如果没有 kw 参数
    descEl.textContent = "检测到页面包含受限内容，已自动拦截。";
    kwEl.parentElement.style.display = "none"; // 隐藏关键词框
  }

  // 🔙 按钮逻辑：返回上一页
  document.getElementById('goBack').addEventListener('click', () => {
    // 如果有历史记录，就返回；否则尝试关闭
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.close();
    }
  });

  // ✖ 按钮逻辑：关闭标签页
  document.getElementById('closeTab').addEventListener('click', () => {
    window.close();
  });
});