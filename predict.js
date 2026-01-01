const featureNames = [
  "having_IP_Address",
  "URL_Length",
  "Shortining_Service",
  "having_At_Symbol",
  "double_slash_redirecting",
  "Prefix_Suffix",
  "having_Sub_Domain",
  "SSLfinal_State",
  "HTTPS_token",
  "Request_URL",
  "URL_of_Anchor",
  "Links_in_tags",
  "SFH",
  "Submitting_to_email",
  "Abnormal_URL",
  "RightClick",
  "popUpWidnow",
  "Iframe"
];

const featureNameToIndex = featureNames.reduce((obj, key, i) => (obj[key] = i, obj), {});

function evaluateTree(tree, features) {
  const valueOrDecision = node => {
    if (node.value) return node.value[0] > node.value[1] ? -1 : 1;
    const featureIndex = featureNameToIndex[node.feature];
    if (features[featureIndex] <= node.threshold) {
      return valueOrDecision(node.left);
    } else {
      return valueOrDecision(node.right);
    }
  };
  return valueOrDecision(tree);
}

function predictWithRandomForest(model, features) {
  const results = model.map(tree => evaluateTree(tree, features));

  let phishingVotes = 0;
  let legitimateVotes = 0;

  for (const val of results) {
    if (val === 1) phishingVotes++;
    else if (val === -1) legitimateVotes++;
  }

  const total = phishingVotes + legitimateVotes;
  const rawScore = phishingVotes / total;
  const score = Math.round(rawScore * 100);

  let prediction = 0;
  if (phishingVotes > legitimateVotes) prediction = 1;
  else if (legitimateVotes > phishingVotes) prediction = -1;
  else prediction = 0;

  return { prediction, score };
}

function sigmoid(x) {
  return 1 / (1 + Math.exp(-x));
}

function predictWithLogisticRegression(model, features) {
  const score = model.weights.reduce((sum, w, i) => sum + w * features[i], 0) + model.bias;
  const prob = sigmoid(score);
  const prediction = prob > 0.4 ? 1 : -1;
  return { prediction, score: Math.round(prob * 100) };
}
