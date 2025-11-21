// 🔐 安全相关变量
let ADMIN_PASSWORD_HASH = null; // 存储哈希值，而不是明文

// 🛠️ 工具函数：生成 SHA-256 哈希值
async function sha256(message) {
  // 1. 将字符串转为 Uint8Array
  const msgBuffer = new TextEncoder().encode(message);
  // 2. 计算哈希 (返回 Promise)
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  // 3. 将 ArrayBuffer 转为十六进制字符串
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  return hashHex;
}

// 🚀 初始化：加载或设置密码
chrome.storage.local.get({ adminPassHash: null }, async (data) => {
  if (!data.adminPassHash) {
    // 如果没有存过密码（首次使用）
    const newPass = prompt("首次使用，请设置管理密码：");
    if (newPass) {
      const hash = await sha256(newPass.trim()); // 计算哈希
      chrome.storage.local.set({ adminPassHash: hash });
      ADMIN_PASSWORD_HASH = hash;
      alert("密码已设置（已加密存储）！");
    }
  } else {
    // console.log("加载密码哈希：", data.adminPassHash);
    ADMIN_PASSWORD_HASH = data.adminPassHash;
  }
});

const input = document.getElementById("kwInput");
const addBtn = document.getElementById("addBtn");
const list = document.getElementById("list");

function render(keywords) {
  list.innerHTML = "";
  for (const kw of keywords) {
    const li = document.createElement("li");
    li.textContent = kw;
    const del = document.createElement("span");
    del.textContent = "✖";
    del.className = "del";
    del.addEventListener("click", () => {
      removeKeyword(kw);
    });
    li.appendChild(del);
    list.appendChild(li);
  }
}

function loadKeywords() {
  chrome.storage.local.get({ keywords: [] }, (data) => {
    render(data.keywords);
  });
}

function saveKeywords(keywords) {
  chrome.storage.local.set({ keywords });
}

function addKeyword(kw) {
  if (!kw.trim()) return;
  chrome.storage.local.get({ keywords: [] }, (data) => {
    const list = data.keywords;
    if (!list.includes(kw)) {
      list.push(kw);
      saveKeywords(list);
      render(list);
      input.value = "";
    }
  });
}

// 🔥 删除关键词（需验证哈希）
async function removeKeyword(kw) {
  const inputPass = document.getElementById("password").value.trim();
  
  // 计算输入密码的哈希
  const inputHash = await sha256(inputPass);

  // console.log("输入哈希:", inputHash, "存储哈希:", ADMIN_PASSWORD_HASH);

  if (inputHash !== ADMIN_PASSWORD_HASH) {
    alert("密码错误，无法删除关键词！");
    return;
  }

  // 密码验证通过，执行删除
  chrome.storage.local.get({ keywords: [] }, (data) => {
    const list = data.keywords.filter(k => k !== kw);
    saveKeywords(list);
    render(list);
  });
}

addBtn.addEventListener("click", () => {
  addKeyword(input.value);
});

input.addEventListener("keydown", (e) => {
  if (e.key === "Enter") addKeyword(input.value);
});

// 🔥 修改密码（全程使用哈希对比和存储）
document.getElementById("changePassBtn").addEventListener("click", () => {
  const oldPassInput = document.getElementById("oldPassword").value.trim();
  const newPassInput = document.getElementById("newPassword").value.trim();

  if (!oldPassInput || !newPassInput) {
    alert("请输入旧密码和新密码！");
    return;
  }

  // 校验旧密码
  chrome.storage.local.get({ adminPassHash: null }, async (data) => {
    const savedHash = data.adminPassHash;
    const oldInputHash = await sha256(oldPassInput); // 计算旧密码输入的哈希

    if (savedHash !== oldInputHash) {
      alert("旧密码错误，无法修改！");
      return;
    }

    // 旧密码正确，计算新密码的哈希并存储
    const newPassHash = await sha256(newPassInput);
    
    chrome.storage.local.set({ adminPassHash: newPassHash }, () => {
      ADMIN_PASSWORD_HASH = newPassHash;
      alert("密码修改成功！");
      // 清空输入框
      document.getElementById("oldPassword").value = "";
      document.getElementById("newPassword").value = "";
    });
  });
});

loadKeywords();