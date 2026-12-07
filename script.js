const MODEL_URL = "./model/";

const startBtn = document.getElementById("start-btn");
const webcam = document.getElementById("webcam");
const message = document.getElementById("message");
const fruitWord = document.getElementById("fruit-word");

let model = null;
let running = false;
let cameraStarted = false;
let detectedWord = null;
let stableCount = 0;
let lastClass = null;

const REQUIRED_CONFIDENCE = 0.75;
const REQUIRED_FRAMES = 5;

async function loadModel() {
  if (model) return model;

  const modelURL = MODEL_URL + "model.json";
  const metadataURL = MODEL_URL + "metadata.json";

  model = await tmImage.load(modelURL, metadataURL);
  return model;
}

async function startCamera() {
  if (cameraStarted) return;

  const stream = await navigator.mediaDevices.getUserMedia({
    video: {
      facingMode: "environment"
    }
  });

  webcam.srcObject = stream;
  await webcam.play();

  cameraStarted = true;
}

function resetDetection() {
  detectedWord = null;
  stableCount = 0;
  lastClass = null;

  fruitWord.textContent = "";
  message.textContent = "Enséñame una fruta";

  running = true;
  startBtn.disabled = true;
  startBtn.textContent = "";
}

async function predictLoop() {
  if (!running) return;

  try {
    const predictions = await model.predict(webcam);

    let bestPrediction = null;

    for (const prediction of predictions) {
      if (prediction.className === "Background") {
        continue;
      }

      if (
        !bestPrediction ||
        prediction.probability > bestPrediction.probability
      ) {
        bestPrediction = prediction;
      }
    }

    if (
      bestPrediction &&
      bestPrediction.probability >= REQUIRED_CONFIDENCE
    ) {
      if (bestPrediction.className === lastClass) {
        stableCount++;
      } else {
        lastClass = bestPrediction.className;
        stableCount = 1;
      }

      if (stableCount >= REQUIRED_FRAMES) {
        detectedWord = bestPrediction.className;

        fruitWord.textContent = detectedWord;
        message.textContent = "";

        running = false;
        startBtn.disabled = false;
        startBtn.textContent = "Otra fruta";

        return;
      }
    } else {
      stableCount = 0;
      lastClass = null;
    }
  } catch (error) {
    showCameraError();
    return;
  }

  requestAnimationFrame(predictLoop);
}

function showCameraError() {
  running = false;

  fruitWord.textContent = "";
  message.textContent = "La cámara no funciona. Pide ayuda a un adulto.";

  startBtn.disabled = true;
}

async function begin() {
  try {
    await loadModel();
    await startCamera();

    resetDetection();
    predictLoop();
  } catch (error) {
    showCameraError();
  }
}

startBtn.addEventListener("click", () => {
  if (!cameraStarted) {
    begin();
    return;
  }

  if (!running) {
    resetDetection();
    predictLoop();
  }
});
