// 状态管理
let config = {
  newTabMode: false,
  initialized: false
};

// 初始化扩展
const initExtension = async () => {
  try {
    const data = await chrome.storage.sync.get({ newTab: false });
    config.newTabMode = data.newTab;
    
    const windows = await chrome.windows.getAll({ populate: true });
    await processWindows(windows, true);
    
    config.initialized = true;
  } catch (error) {
    console.error('初始化失败:', error);
  }
};

// 窗口处理
const processWindows = async (windows, isInitial = false) => {
  for (const window of windows) {
    if (window.type !== "normal") continue;
    
    if (!(await hasPinnedTab(window))) {
      await createPinnedTab(window);
    }
    
    if (!isInitial && window.tabs.length === 1 && !config.newTabMode) {
      await chrome.tabs.create({
        windowId: window.id,
        url: "chrome://newtab",
        active: true
      });
    }
  }
};

// 创建固定标签页
const createPinnedTab = async (window) => {
  const tabUrl = config.newTabMode ? 
    chrome.runtime.getURL('newTab.html') : 
    chrome.runtime.getURL('blank.html');
  
  await chrome.tabs.create({
    windowId: window.id,
    url: tabUrl,
    active: false,
    pinned: true
  });
};

// 检查固定标签页是否存在
const hasPinnedTab = async (window) => {
  if (!window.tabs?.[0]) return false;
  
  const expectedUrl = config.newTabMode ?
    chrome.runtime.getURL('newTab.html') :
    chrome.runtime.getURL('blank.html');
  
  return window.tabs[0].pinned && window.tabs[0].url === expectedUrl;
};

// 标签页激活处理
const handleTabActivated = async (activeInfo) => {
  if (!activeInfo.windowId) return;
  
  const window = await chrome.windows.get(activeInfo.windowId, { populate: true });
  if (!window.tabs?.[0]?.active) return;
  
  if (config.newTabMode) {
    await chrome.tabs.create({
      windowId: window.id,
      url: "chrome://newtab",
      active: true
    });
  } else if (window.tabs[1]) {
    await chrome.tabs.update(window.tabs[1].id, { active: true });
  }
};

// 存储更新处理
const updateConfig = async () => {
  const data = await chrome.storage.sync.get({ newTab: false });
  if (config.newTabMode === data.newTab) return;
  
  config.newTabMode = data.newTab;
  const windows = await chrome.windows.getAll({ populate: true });
  
  for (const window of windows) {
    if (window.type === "normal" && window.tabs?.[0]?.pinned) {
      const newUrl = config.newTabMode ? 
        chrome.runtime.getURL('newTab.html') : 
        chrome.runtime.getURL('blank.html');
      
      await chrome.tabs.update(window.tabs[0].id, { url: newUrl });
    }
  }
};

// 事件监听器设置
const setupListeners = () => {
  chrome.windows.onCreated.addListener(win => {
    if (win.type === "normal") createPinnedTab(win);
  });

  chrome.tabs.onRemoved.addListener(async (tabId, removeInfo) => {
    if (!removeInfo.isWindowClosing) {
      const windows = await chrome.windows.getAll({ populate: true });
      processWindows(windows);
    }
  });

  chrome.tabs.onDetached.addListener(async () => {
    const windows = await chrome.windows.getAll({ populate: true });
    processWindows(windows);
  });

  chrome.storage.onChanged.addListener(updateConfig);
  chrome.tabs.onActivated.addListener(handleTabActivated);
};

// 启动扩展
(async () => {
  await initExtension();
  setupListeners();
})();