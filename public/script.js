
const socket = io("https://voxp1.onrender.com"); // <- replace with your Render URL
let mediaRecorder;
let audioStream;
let audioElement;
let listening = false;

// Start Talking
document.getElementById("startBtn").onclick = async () => {
  try {
    audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(audioStream, { mimeType: "audio/webm" });
    mediaRecorder.addEventListener("dataavailable", (event) => {
      if(event.data.size > 0) socket.emit("voice", event.data);
    });
    mediaRecorder.start(200);
    document.getElementById("listenerCount").innerText = "🎤 Broadcasting...";
  } catch(err) {
    alert("Microphone access denied or error!");
    console.error(err);
  }
};

// Stop Talking
document.getElementById("stopBtn").onclick = () => {
  if(mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
  if(audioStream) audioStream.getTracks().forEach(track => track.stop());
  document.getElementById("listenerCount").innerText = "🛑 Broadcast stopped";
};

// Start Listening
document.getElementById("listenBtn").onclick = () => {
  if(!listening) {
    audioElement = new Audio();
    listening = true;
    alert("You are now listening to the live stream!");
  }
};

// Receive voice
socket.on("voice", (chunk) => {
  if(!listening) return;
  const blob = new Blob([chunk], { type: "audio/webm" });
  audioElement.src = URL.createObjectURL(blob);
  audioElement.play().catch(err => console.warn("Play blocked:", err));
});

// Listener count
socket.on("listenerCount", (count) => {
  document.getElementById("listenerCount").innerText = count;
});

// Send message
document.getElementById("sendBtn").onclick = () => {
  const name = document.getElementById("name").value;
  const message = document.getElementById("message").value;
  if(!name || !message) { alert("Fill all fields!"); return; }
  socket.emit("userMessage", { name, message });
  document.getElementById("message").value = "";
};

// Display messages
socket.on("newMessage", (data) => {
  const messagesDiv = document.getElementById("messages");
  const msgEl = document.createElement("p");
  msgEl.innerText = `${data.name}: ${data.message};
  messagesDiv.appendChild(msgEl)`;
});