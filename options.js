// 🔐 简单密码设置（可换成你自己的）
let ADMIN_PASSWORD = null;  // TODO: 可从 storage 加载或加密保存
chrome.storage.local.get({ adminPass: null }, (data) => {
  if (!data.adminPass) {
    const newPass = prompt("首次使用，请设置管理密码：");
    if (newPass) {
      chrome.storage.local.set({ adminPass: newPass.trim() });
      ADMIN_PASSWORD = newPass.trim();
      alert("密码已设置！");
    }
  } else {
    // console.log("加载管理密码：", data.adminPass);
    ADMIN_PASSWORD = data.adminPass;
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

function removeKeyword(kw) {
  const inputPass = document.getElementById("password").value.trim();
//   console.log("输入的密码：", inputPass, "正确密码：", ADMIN_PASSWORD);
  if (inputPass !== ADMIN_PASSWORD) {
    alert("密码错误，无法删除关键词！", ADMIN_PASSWORD);
    return;
  }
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


document.getElementById("changePassBtn").addEventListener("click", () => {
  const oldPassInput = document.getElementById("oldPassword").value.trim();
  const newPassInput = document.getElementById("newPassword").value.trim();

  if (!oldPassInput || !newPassInput) {
    alert("请输入旧密码和新密码！");
    return;
  }

  // 校验旧密码
  chrome.storage.local.get({ adminPass: null }, (data) => {
    const savedPass = data.adminPass;
    if (savedPass !== oldPassInput) {
      alert("旧密码错误，无法修改！");
      return;
    }

    // 更新密码
    chrome.storage.local.set({ adminPass: newPassInput }, () => {
      ADMIN_PASSWORD = newPassInput;
      alert("密码修改成功！");
      // 清空输入框
      document.getElementById("oldPassword").value = "";
      document.getElementById("newPassword").value = "";
    });
  });
});


loadKeywords();
