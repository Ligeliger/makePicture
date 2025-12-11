//用户点击插件图标的时候执行popup.js代码
//显示自定义弹窗
chrome.action.onClicked.addListener((tab) => {
//manifest 里必须声明 "host_permissions"，否则chrome.action.onClicked不允许直接向任意页面注入脚本
    chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['/content.js']
    //不能用__dirname，background.js 是 service worker，不存在 __dirname这个 Node 环境变量
  });
});
