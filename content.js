(async function () {
  const url = window.location.href;
  const hostname = window.location.hostname;

  const hasIPAddress = () => /^\d{1,3}(\.\d{1,3}){3}/.test(hostname) ? 1 : -1;
  const getUrlLength = () => url.length < 54 ? -1 : (url.length <= 75 ? 0 : 1);
  const isShortened = () => /(bit\.ly|goo\.gl|shorte\.st|tinyurl\.com|ow\.ly)/.test(url) ? 1 : -1;
  const hasAtSymbol = () => url.includes("@") ? 1 : -1;
  const hasDoubleSlashRedirect = () => url.indexOf("//", 7) !== -1 ? 1 : -1;
  const hasPrefixSuffix = () => hostname.includes("-") ? 1 : -1;
  const getSubdomainLevel = () => hostname.split(".").length - 2 <= 1 ? -1 : (hostname.split(".").length - 2 <= 3 ? 0 : 1);
  const hasIframe = () => document.querySelectorAll("iframe").length > 0 ? 1 : -1;
  const disablesRightClick = () => document.oncontextmenu != null ? 1 : -1;
  const hasPopup = () => window.alert.toString().includes("native code") ? -1 : 1;
  const hasHttpsProtocol = () => window.location.protocol === 'https:' ? -1 : 1;
  const httpsTokenInURL = () => hostname.includes("https") ? 1 : -1;
  const formHandler = () => {
    const forms = document.getElementsByTagName('form');
    const originHost = window.location.hostname.replace(/^www\./, "").toLowerCase();
  let requestUrlFlag = -1;

  for (let form of forms) {
    const action = form.getAttribute('action');

    if (!action || action.trim() === "") {
      requestUrlFlag = 1; 
      break;
    }

    try {
      const actionUrl = new URL(action, window.location.href);
      const actionHost = actionUrl.hostname.replace(/^www\./, "").toLowerCase();

      if (!actionHost.includes(originHost)) {
        requestUrlFlag = 1; 
        break;
      }
    } catch (e) {
      requestUrlFlag = 1; 
      break;
    }
  }
  return requestUrlFlag;
  };
  const submitToEmail = () => document.body.innerHTML.includes("mailto:") ? 1 : -1;
  const abnormalURL = () => {
    const forms = document.forms;
    if (forms.length === 0) return -1;
    const action = forms[0].action;
    return action.includes(hostname) ? -1 : 1;
  };
  const requestURL = () => {
  const forms = document.getElementsByTagName('form');
  const originHost = window.location.hostname.replace(/^www\./, "").toLowerCase();

  for (let form of forms) {
    const action = form.getAttribute('action');

    if (!action || action.trim() === "") {
      return 1;
    }

    try {
      const actionUrl = new URL(action, window.location.href);
      const actionHost = actionUrl.hostname.replace(/^www\./, "").toLowerCase();

      if (!actionHost.includes(originHost)) {
        return 1;
      }
    } catch (e) {
      return 1;
    }
  }

  return -1; 
  };
  const anchorsAnalysis = () => {
    const anchors = document.querySelectorAll("a[href]");
    let total = anchors.length;
    let external = 0;
    anchors.forEach(a => {
      if (!a.href.includes(hostname)) external++;
    });
    return total === 0 ? -1 : (external / total) > 0.5 ? 1 : -1;
  };
  const scriptLinks = () => {
    const scripts = [...document.querySelectorAll("script[src]"), ...document.querySelectorAll("link[href]")];
    let total = scripts.length;
    let external = 0;
    scripts.forEach(tag => {
      if (!tag.src?.includes(hostname) && !tag.href?.includes(hostname)) external++;
    });
    return total === 0 ? -1 : (external / total) > 0.5 ? 1 : -1;
  };

  const features = [
    hasIPAddress(), getUrlLength(), isShortened(), hasAtSymbol(), hasDoubleSlashRedirect(),
    hasPrefixSuffix(), getSubdomainLevel(), hasHttpsProtocol(), httpsTokenInURL(), requestURL(),
    anchorsAnalysis(), scriptLinks(), formHandler(), submitToEmail(), abnormalURL(),
    disablesRightClick(), hasPopup(), hasIframe()
  ];

  const rfModel = await fetch(chrome.runtime.getURL("rf_model.json")).then(r => r.json());
  const lrModel = await fetch(chrome.runtime.getURL("lr_model.json")).then(r => r.json());

  const rfResult = predictWithRandomForest(rfModel, features);
  const lrResult = predictWithLogisticRegression(lrModel, features);

  const combinedPrediction = (rfResult.prediction + lrResult.prediction) > 0 ? 1 : -1;
  const combinedScore = Math.round((rfResult.score + lrResult.score) / 2);

  const featureDisplayNames = [
    "@ IP adresi", "URL uzunluğu", "Kısaltılmış bağlantı", "@ sembolü", "Çift slash yönlendirme",
    "Prefix/Suffix", "Alt alan adı", "HTTPS protokolü", "HTTPS token", "Request URL",
    "Bağlantı etiketi (<a>)", "Script/Link kaynakları", "Form action (SFH)", "E-posta ile gönderim",
    "Anormal form URL", "Sağ tık engeli", "Popup", "Iframe"
  ];

  const phishingFeatures = features.map((val, i) => {
    let status = "unknown";
    if (val === 1) status = "suspicious";
    else if (val === -1) status = "safe";
    return { name: featureDisplayNames[i], status };
  });

  window.phishingPrediction = combinedPrediction;
  window.predictionScore = combinedScore;
  window.phishingFeatures = phishingFeatures;

  if (combinedPrediction === 1) {
    chrome.runtime.sendMessage({ action: "markPhishing" });
    chrome.runtime.sendMessage({
      action: "notify",
      title: "Phishing Tespiti",
      message: "Bu site şüpheli görünüyor. Dikkatli olun."
    });
  } else {
    chrome.runtime.sendMessage({ action: "markSafe" });
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === "getPrediction") {
      sendResponse({
        prediction: window.phishingPrediction,
        score: window.predictionScore,
        features: window.phishingFeatures
      });
    }
  });
})();
