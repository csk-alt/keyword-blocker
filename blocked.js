const params = new URLSearchParams(window.location.search);
const kw = params.get("kw");
const el = document.getElementById("reason");
console.log("屏蔽关键词：", kw);
if (kw) {
el.innerHTML = `检测到屏蔽关键词：<span class="keyword">${kw}</span>`;
} else {
el.textContent = "检测到被屏蔽的内容。";
}

document.getElementById('goBack').addEventListener('click', () => history.back());