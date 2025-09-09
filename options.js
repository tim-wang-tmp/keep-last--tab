// 保存选项
const saveOptions = async () => {
  const newTab = document.getElementById('newTab').checked;
  await chrome.storage.sync.set({ newTab });
  
  // 显示状态信息
  const status = document.getElementById('status');
  status.textContent = '选项已保存';
  setTimeout(() => status.textContent = '', 1500);
};

// 加载选项
const loadOptions = async () => {
  const { newTab } = await chrome.storage.sync.get({ newTab: false });
  document.getElementById('newTab').checked = newTab;
};

// 初始化
document.addEventListener('DOMContentLoaded', loadOptions);
document.getElementById('save').addEventListener('click', saveOptions);