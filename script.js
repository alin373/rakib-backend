
// ===== Firebase Setup =====
import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, serverTimestamp } from "firebase/firestore";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } from "firebase/auth";

// Firebase config (paste your config)
const firebaseConfig = {
  apiKey: "AIzaSyBOhpKQf9AIMNvrxUfGPNENmtAIaKsBkrU",
  authDomain: "voxp-41e4b.firebaseapp.com",
  projectId: "voxp-41e4b",
  storageBucket: "voxp-41e4b.firebasestorage.app",
  messagingSenderId: "249754259839",
  appId: "1:249754259839:web:6e45412b12ab4891918a4a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// ===== Socket.IO Setup =====
const socket = io();

// ===== DOM Elements =====
const loginSection = document.getElementById("loginSection");
const mainSection = document.getElementById("mainSection");
const loginBtn = document.getElementById("loginBtn");
const startBtn = document.getElementById("startBtn");
const stopBtn = document.getElementById("stopBtn");
const listenBtn = document.getElementById("listenBtn");
const sendMsgBtn = document.getElementById("sendBtn");
const listenerCountEl = document.getElementById("listenerCount");
const messagesDiv = document.getElementById("messages");
const contactForm = document.getElementById("contactForm");
const formResult = document.getElementById("formResult");

let mediaRecorder;
let audioStream;
let audioElement;
let listening = false;
let currentUser = {};

// ===== Firebase Auth Login/Register =====
loginBtn.onclick = async () => {
  const email = document.getElementById("loginEmail").value;
  const password = document.getElementById("loginPassword").value;
  const name = document.getElementById("loginName").value;
  const job = document.getElementById("loginJob").value;
  const address = document.getElementById("loginAddress").value;

  if (!email || !password || !name) {
    alert("Please fill all login fields!");
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    currentUser = { uid: userCredential.user.uid, email, name, job, address };

    // Save user info in Firestore
    await addDoc(collection(db, "users"), {
      ...currentUser,
      timestamp: serverTimestamp()
    });

    loginSection.style.display = "none";
    mainSection.style.display = "block";
  } catch (err) {
    console.error(err);
    alert(err.message);
  }
};

// ===== Voice Broadcast =====
startBtn.onclick = async () => {
  try {
    audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    mediaRecorder = new MediaRecorder(audioStream, { mimeType: "audio/webm" });

    mediaRecorder.addEventListener("dataavailable", (event) => {
      if (event.data.size > 0) {
        socket.emit("voice", event.data);
      }
    });

    mediaRecorder.start(200);
    listenerCountEl.innerText = "🎤 Broadcasting...";
    
    // Save broadcast start
    await addDoc(collection(db, "broadcastStats"), {
      userId: currentUser.uid,
      action: "start",
      timestamp: serverTimestamp()
    });

  } catch (err) {
    alert("Microphone access denied!");
    console.error(err);
  }
};

stopBtn.onclick = async () => {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
    listenerCountEl.innerText = "🛑 Broadcast stopped";

    // Save broadcast stop
    await addDoc(collection(db, "broadcastStats"), {
      userId: currentUser.uid,
      action: "stop",
      timestamp: serverTimestamp()
    });
  }
  if (audioStream) {
    audioStream.getTracks().forEach(track => track.stop());
  }
};

// ===== Listening =====
listenBtn.onclick = () => {
  if (!listening) {
    audioElement = new Audio();
    listening = true;
    alert("You are now listening to the live stream!");
  }
};

// Receive voice chunks
socket.on("voice", (chunk) => {
  if (!listening) return;
  const blob = new Blob([chunk], { type: "audio/webm" });
  audioElement.src = URL.createObjectURL(blob);
  audioElement.play().catch(err => console.warn("Play blocked until interaction:", err));
});

// Update listener count
socket.on("listenerCount", (count) => {
  listenerCountEl.innerText = count;
});

// ===== Send Messages =====
sendMsgBtn.onclick = async () => {
  const name = document.getElementById("name").value;
  const message = document.getElementById("message").value;
  const section = document.getElementById("section").value; // corruption, news, protest, etc.

  if (!name || !message) {
    alert("Please fill name and message!");
    return;
  }

  const msgData = { name, message, section, timestamp: serverTimestamp() };

  socket.emit("userMessage", msgData); // broadcast
  await addDoc(collection(db, "messages"), msgData); // save to Firebase

  document.getElementById("message").value = "";
};

// Display messages
socket.on("newMessage", (data) =>{
  const msgEl = document.createElement("p");
  msgEl.innerText = `${data.name} (${data.section}): ${data.message}lo;
  messagesDiv.appendChild(msgEl);`
});

// ===== Contact Form =====
contactForm.onsubmit = async (e) => {
  e.preventDefault();
  const name = document.getElementById("contactName").value;
  const email = document.getElementById("contactEmail").value;
  const phone = document.getElementById("contactPhone").value;
  const subject = document.getElementById("contactSubject").value;
  const message = document.getElementById("contactMessage").value;
  const fileName = document.getElementById("contactFile").files[0]?.name || "";

  try {
    await addDoc(collection(db, "contactMessages"), {
      name, email, phone, subject, message, file: fileName, timestamp: serverTimestamp()
    });
    formResult.innerText = "✅ Message sent successfully!";
    contactForm.reset();
  } catch (err) {
    console.error(err);
    formResult.innerText = " Error sending message!";
  }
};