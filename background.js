chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "markPhishing") {
    chrome.action.setBadgeText({ text: "!", tabId: sender.tab.id });
    chrome.action.setBadgeBackgroundColor({ color: "red", tabId: sender.tab.id });
    chrome.action.setIcon({ path: "icon_red.png", tabId: sender.tab.id });
  } else if (message.action === "markSafe") {
    chrome.action.setBadgeText({ text: "", tabId: sender.tab.id });
    chrome.action.setIcon({ path: "icon.png", tabId: sender.tab.id });
  } else if (message.action === "notify") {
    chrome.notifications.create({
      type: "basic",
      iconUrl: "icon_red.png",
      title: message.title,
      message: message.message
    });
  }
});