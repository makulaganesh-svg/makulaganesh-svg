const micBtn = document.getElementById("mic-btn");
const statusEl = document.getElementById("status");
const transcriptEl = document.getElementById("transcript");
const textForm = document.getElementById("text-form");
const textInput = document.getElementById("text-input");

const history = [];
let isBusy = false;

const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;

if (SpeechRecognitionCtor) {
  recognition = new SpeechRecognitionCtor();
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    micBtn.classList.add("listening");
    statusEl.textContent = "Listening...";
  };

  recognition.onerror = (event) => {
    micBtn.classList.remove("listening");
    statusEl.textContent = `Mic error: ${event.error}. Try again or type below.`;
  };

  recognition.onend = () => {
    micBtn.classList.remove("listening");
  };

  recognition.onresult = (event) => {
    const said = event.results[0][0].transcript;
    handleUserInput(said);
  };
} else {
  statusEl.textContent = "Voice input isn't supported in this browser — please type your question.";
  micBtn.disabled = true;
}

micBtn.addEventListener("click", () => {
  if (isBusy || !recognition) return;
  window.speechSynthesis.cancel();
  try {
    recognition.start();
  } catch {
    // already listening; ignore
  }
});

textForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = textInput.value.trim();
  if (!text || isBusy) return;
  textInput.value = "";
  handleUserInput(text);
});

function addBubble(role, text) {
  const bubble = document.createElement("div");
  bubble.className = `bubble ${role}`;
  const label = document.createElement("span");
  label.className = "label";
  label.textContent = role === "user" ? "You" : role === "bot" ? "Pro Advocate" : "Notice";
  const body = document.createElement("span");
  body.textContent = text;
  bubble.appendChild(label);
  bubble.appendChild(body);
  transcriptEl.appendChild(bubble);
  bubble.scrollIntoView({ behavior: "smooth", block: "end" });
  return bubble;
}

async function handleUserInput(text) {
  addBubble("user", text);
  setBusy(true, "Thinking...");

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, history }),
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Request failed");
    }

    history.push({ role: "user", content: text });
    history.push({ role: "assistant", content: data.reply });

    addBubble("bot", data.reply);
    speak(data.reply);
  } catch (err) {
    addBubble("error", err.message || "Something went wrong.");
    setBusy(false, "Tap the mic and ask a question");
  }
}

function speak(text) {
  if (!("speechSynthesis" in window)) {
    setBusy(false, "Tap the mic and ask a question");
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.0;
  utterance.pitch = 1.0;
  utterance.onend = () => setBusy(false, "Tap the mic and ask a question");
  utterance.onerror = () => setBusy(false, "Tap the mic and ask a question");
  window.speechSynthesis.speak(utterance);
}

function setBusy(busy, message) {
  isBusy = busy;
  micBtn.classList.toggle("thinking", busy);
  statusEl.textContent = message;
}
