chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
  chrome.tabs.sendMessage(tabs[0].id, { action: "getPrediction" }, function (response) {
    const box = document.getElementById("scoreBox");
    const msg = document.getElementById("scoreMessage");
    const list = document.getElementById("featureList");

    if (!response) {
      msg.textContent = "Analiz sonucu alınamadı.";
      msg.style.color = "gray";
      return;
    }

    const score = response.score ?? 50;
    const prediction = response.prediction;
    box.textContent = score + "%";

    if (prediction === 1) {
      box.classList.add("danger");
      msg.textContent = "❌ Phishing tehdidi algılandı!";
    } else {
      box.classList.add("safe");
      msg.textContent = "🔒 Bu site güvenli görünüyor.";
    }

    (response.features || []).forEach(feature => {
      const span = document.createElement("span");
      span.className = `feature ${feature.status}`;
      span.textContent = feature.name;
      list.appendChild(span);
    });
  });
});
