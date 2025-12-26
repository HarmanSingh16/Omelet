import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import {
  getDatabase,
  ref,
  set,
  push,
  onValue,
  onDisconnect,
  get,
  onChildAdded
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";
import {
  getAuth,
  signInAnonymously,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

/* ================= FIREBASE INIT ================= */

const firebaseConfig = {
  apiKey: "AIzaSyAeNtArqi7wOavhh7M8aVhoorE0Mm_AuVc",
  authDomain: "omelet-8d9eb.firebaseapp.com",
  databaseURL: "https://omelet-8d9eb-default-rtdb.firebaseio.com",
  projectId: "omelet-8d9eb",
  storageBucket: "omelet-8d9eb.firebasestorage.app",
  messagingSenderId: "560472550976",
  appId: "1:560472550976:web:3ddd392fa3dd2eb9c6b9a5"
};

const app = initializeApp(firebaseConfig);
const rtdb = getDatabase(app);
const auth = getAuth(app);

/* ================= AUTH ================= */

let uid = null;
let username = null;
let currentRoomId = null;
let unsubscribeMessages = null;
let roomsListenerActive = false;

// Wait for auth state to be ready
let authReady = false;

onAuthStateChanged(auth, (user) => {
  if (user) {
    uid = user.uid;
    authReady = true;
    console.log("Auth ready, uid:", uid);
  }
});

// Sign in anonymously on load
try {
  const userCredential = await signInAnonymously(auth);
  uid = userCredential.user.uid;
  authReady = true;
  console.log("Signed in anonymously:", uid);
} catch (error) {
  console.error("Auth error:", error);
  document.getElementById("error").textContent = "Authentication failed. Please refresh.";
}

/* ================= DOM ================= */

const sendBtn = document.getElementById("send");
const usernameInput = document.getElementById("username");
const errorEl = document.getElementById("error");

const createBtn = document.getElementById("createRoom");
const roomErrorEl = document.getElementById("roomError");
const roomsContainer = document.getElementById("rooms");

// Interest bubbles
const interestInput = document.getElementById("interestInput");
const interestBubblesContainer = document.getElementById("interestBubbles");
let interestsArray = [];

// Members
const membersListDesktop = document.getElementById("membersList");
const membersListMobile = document.getElementById("membersListMobile");
const showMembersBtn = document.getElementById("showMembersBtn");
const closeMembersBtn = document.getElementById("closeMembersBtn");
const mobileMembersModal = document.getElementById("mobileMembersModal");

const messageInput = document.getElementById("messageInput");
const sendMessageBtn = document.getElementById("sendMessage");
const leaveBtn = document.getElementById("leaveRoom");
const leaveBtnMobile = document.getElementById("leaveRoomMobile");

// Typing indicator
const typingIndicator = document.getElementById("typingIndicator");
const typingText = document.getElementById("typingText");
let typingTimeout = null;
let currentlyTyping = new Set();

// Message reactions
const EMOJI_OPTIONS = ['👍', '❤️', '😂', '😮', '😢', '🎉'];

/* ================= HELPERS ================= */

function showScreen(id) {
  document.querySelectorAll(".screen")
    .forEach(s => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

function escapeHTML(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function interestsArrayToObject(arr) {
  const obj = {};
  arr.forEach((v, i) => obj[i] = v);
  return obj;
}

function formatTimestamp(timestamp) {
  const now = Date.now();
  const diff = now - timestamp;
  
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (seconds < 60) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  // Format as date for older messages
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

/* ================= INTEREST BUBBLES ================= */

function renderInterestBubbles() {
  interestBubblesContainer.innerHTML = "";
  interestsArray.forEach((interest, index) => {
    const bubble = document.createElement("div");
    bubble.className = "interest-bubble";
    bubble.innerHTML = `
      <span>#${escapeHTML(interest)}</span>
      <button type="button" data-index="${index}">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <line x1="18" y1="6" x2="6" y2="18"></line>
          <line x1="6" y1="6" x2="18" y2="18"></line>
        </svg>
      </button>
    `;
    interestBubblesContainer.appendChild(bubble);
  });
}

function addInterest(interest) {
  const cleaned = interest.trim().toLowerCase();
  
  if (!cleaned) return;
  
  if (!/^[a-z]+$/.test(cleaned)) {
    roomErrorEl.textContent = "Interests must contain only lowercase letters";
    return;
  }
  
  if (interestsArray.includes(cleaned)) {
    roomErrorEl.textContent = "Interest already added";
    return;
  }
  
  if (interestsArray.length >= 3) {
    roomErrorEl.textContent = "Maximum 3 interests allowed";
    return;
  }
  
  interestsArray.push(cleaned);
  renderInterestBubbles();
  interestInput.value = "";
  roomErrorEl.textContent = "";
}

function removeInterest(index) {
  interestsArray.splice(index, 1);
  renderInterestBubbles();
  roomErrorEl.textContent = "";
}

// Interest input handler
interestInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    addInterest(interestInput.value);
  }
});

// Interest bubble click handler (for remove button)
interestBubblesContainer.addEventListener("click", (e) => {
  const button = e.target.closest("button");
  if (button) {
    const index = parseInt(button.dataset.index);
    removeInterest(index);
  }
});

/* ================= USER JOIN ================= */

sendBtn.addEventListener("click", async () => {
  const name = usernameInput.value.trim();
  errorEl.textContent = "";

  if (!name || name.length < 3 || name.length > 16) {
    errorEl.textContent = "Invalid username (3-16 characters)";
    return;
  }

  if (!authReady || !uid) {
    errorEl.textContent = "Please wait, authentication loading...";
    return;
  }

  username = name;

  try {
    const userRef = ref(rtdb, `users/${uid}`);
    await set(userRef, {
      username,
      roomID: null,
      joinedAt: Date.now()
    });

    onDisconnect(userRef).remove();

    showScreen("screen-pairing");
    
    // Start listeners after ensuring auth is complete
    if (!roomsListenerActive) {
      startRoomListeners();
    }
  } catch (error) {
    console.error("Error setting username:", error);
    errorEl.textContent = "Failed to set username: " + error.message;
  }
});

/* ================= ROOMS LIST ================= */

const roomsRef = ref(rtdb, "rooms");
const membersRef = ref(rtdb, "roomMembers");

let liveMembers = {};

function startRoomListeners() {
  console.log("Starting room listeners...");
  roomsListenerActive = true;

  // Listen to room members
  onValue(membersRef, (snap) => {
    liveMembers = snap.val() || {};
    console.log("Members updated:", liveMembers);
  }, (error) => {
    console.error("Error listening to members:", error);
    roomErrorEl.textContent = "Error loading room data: " + error.message;
  });

  // Listen to rooms
  onValue(roomsRef, (snap) => {
    const rooms = snap.val() || {};
    console.log("Rooms updated:", rooms);
    renderRooms(rooms);
  }, (error) => {
    console.error("Error listening to rooms:", error);
    roomErrorEl.textContent = "Error loading rooms: " + error.message;
  });
}

function renderRooms(rooms) {
  console.log("Rendering rooms:", rooms);
  roomsContainer.innerHTML = "";

  const activeRooms = Object.entries(rooms).filter(([_, room]) => room.active);

  if (activeRooms.length === 0) {
    roomsContainer.innerHTML = `
      <p style="text-align: center; color: #666; padding: 20px;">
        No active rooms yet. Create the first one!
      </p>
    `;
    return;
  }

  for (const [roomId, room] of activeRooms) {
    const count = liveMembers[roomId]
      ? Object.keys(liveMembers[roomId]).length
      : 0;

    const interests = Object.values(room.interests || {})
      .map(i => `#${i}`)
      .join(" ");

    const div = document.createElement("div");
    div.className = "room-card";
    div.innerHTML = `
      <h3>${escapeHTML(room.name)}</h3>
      <p>${escapeHTML(interests)}</p>
      <p>👥 ${count} online</p>
      <button class="join-btn" data-room="${roomId}">Join</button>
    `;

    roomsContainer.appendChild(div);
  }
}

/* ================= JOIN ROOM ================= */

roomsContainer.addEventListener("click", async (e) => {
  if (!e.target.classList.contains("join-btn")) return;
  await joinRoom(e.target.dataset.room);
});

async function joinRoom(roomId) {
  try {
    if (unsubscribeMessages) {
      unsubscribeMessages();
      unsubscribeMessages = null;
    }

    document.getElementById("messages").innerHTML = "";
    currentRoomId = roomId;

    await set(ref(rtdb, `roomMembers/${roomId}/${uid}`), {
      username,
      joinedAt: Date.now()
    });

    await set(ref(rtdb, `users/${uid}/roomID`), roomId);

    onDisconnect(ref(rtdb, `roomMembers/${roomId}/${uid}`)).remove();
    onDisconnect(ref(rtdb, `users/${uid}/roomID`)).set(null);
    onDisconnect(ref(rtdb, `typing/${roomId}/${uid}`)).remove();

    await loadRoomMeta(roomId);
    listenToMessages(roomId);
    listenToMembers(roomId);
    listenToTyping(roomId);

    showScreen("screen-chat");
  } catch (error) {
    console.error("Error joining room:", error);
    alert("Failed to join room: " + error.message);
  }
}

/* ================= TYPING INDICATOR ================= */

function listenToTyping(roomId) {
  const typingRef = ref(rtdb, `typing/${roomId}`);
  
  onValue(typingRef, (snap) => {
    const typing = snap.val() || {};
    currentlyTyping.clear();
    
    Object.entries(typing).forEach(([userId, data]) => {
      if (userId !== uid && data.isTyping) {
        currentlyTyping.add(data.username);
      }
    });
    
    updateTypingIndicator();
  });
}

function updateTypingIndicator() {
  if (currentlyTyping.size === 0) {
    typingIndicator.classList.remove("active");
    return;
  }
  
  const names = Array.from(currentlyTyping);
  let text;
  
  if (names.length === 1) {
    text = `${names[0]} is typing...`;
  } else if (names.length === 2) {
    text = `${names[0]} and ${names[1]} are typing...`;
  } else {
    text = `${names[0]}, ${names[1]} and ${names.length - 2} others are typing...`;
  }
  
  typingText.textContent = text;
  typingIndicator.classList.add("active");
}

async function setTyping(isTyping) {
  if (!currentRoomId) return;
  
  const typingRef = ref(rtdb, `typing/${currentRoomId}/${uid}`);
  
  if (isTyping) {
    await set(typingRef, {
      username,
      isTyping: true,
      timestamp: Date.now()
    });
  } else {
    await set(typingRef, null);
  }
}

// Typing indicator on input
messageInput.addEventListener("input", () => {
  if (!messageInput.value.trim()) {
    setTyping(false);
    return;
  }
  
  setTyping(true);
  
  // Clear existing timeout
  clearTimeout(typingTimeout);
  
  // Set timeout to clear typing status after 3 seconds of inactivity
  typingTimeout = setTimeout(() => {
    setTyping(false);
  }, 3000);
});

/* ================= MEMBERS LIST ================= */

function listenToMembers(roomId) {
  const membersRef = ref(rtdb, `roomMembers/${roomId}`);
  
  onValue(membersRef, (snap) => {
    const members = snap.val() || {};
    renderMembers(members);
  });
}

function renderMembers(members) {
  const membersList = Object.entries(members).map(([memberId, memberData]) => {
    const isCurrentUser = memberId === uid;
    const initial = memberData.username.charAt(0).toUpperCase();
    
    return {
      id: memberId,
      username: memberData.username,
      initial,
      isSelf: isCurrentUser
    };
  });

  // Sort: current user first, then alphabetically
  membersList.sort((a, b) => {
    if (a.isSelf) return -1;
    if (b.isSelf) return 1;
    return a.username.localeCompare(b.username);
  });

  // Render to both desktop and mobile
  renderMembersToContainer(membersList, membersListDesktop);
  renderMembersToContainer(membersList, membersListMobile);
}

function renderMembersToContainer(membersList, container) {
  container.innerHTML = "";
  
  if (membersList.length === 0) {
    container.innerHTML = '<p style="color: #72767d; text-align: center; padding: 20px;">No members</p>';
    return;
  }

  membersList.forEach(member => {
    const div = document.createElement("div");
    div.className = "member-item";
    div.innerHTML = `
      <div class="member-avatar ${member.isSelf ? 'self' : ''}">
        ${escapeHTML(member.initial)}
      </div>
      <div class="member-info">
        <div class="member-name ${member.isSelf ? 'self' : ''}">
          ${escapeHTML(member.username)}${member.isSelf ? ' (You)' : ''}
        </div>
      </div>
      <div class="member-status"></div>
    `;
    container.appendChild(div);
  });
}

// Mobile members modal handlers
if (showMembersBtn) {
  showMembersBtn.addEventListener("click", () => {
    mobileMembersModal.classList.add("active");
  });
}

if (closeMembersBtn) {
  closeMembersBtn.addEventListener("click", () => {
    mobileMembersModal.classList.remove("active");
  });
}

// Close modal when clicking outside
if (mobileMembersModal) {
  mobileMembersModal.addEventListener("click", (e) => {
    if (e.target === mobileMembersModal) {
      mobileMembersModal.classList.remove("active");
    }
  });
}

/* ================= CREATE ROOM ================= */

createBtn.addEventListener("click", async () => {
  const name = document.getElementById("roomName").value.trim();

  roomErrorEl.textContent = "";

  if (name.length < 3 || name.length > 30) {
    roomErrorEl.textContent = "Room name must be 3-30 characters";
    return;
  }

  if (interestsArray.length === 0 || interestsArray.length > 3) {
    roomErrorEl.textContent = "Enter 1-3 interests";
    return;
  }

  try {
    const roomRef = push(ref(rtdb, "rooms"));
    const roomId = roomRef.key;

    await set(roomRef, {
      name,
      interests: interestsArrayToObject(interestsArray),
      createdBy: uid,
      createdAt: Date.now(),
      active: true
    });

    // Clear form
    document.getElementById("roomName").value = "";
    interestsArray = [];
    renderInterestBubbles();

    await joinRoom(roomId);
  } catch (error) {
    console.error("Error creating room:", error);
    roomErrorEl.textContent = "Failed to create room: " + error.message;
  }
});

/* ================= LEAVE ROOM ================= */

leaveBtn.addEventListener("click", leaveRoom);
leaveBtnMobile.addEventListener("click", leaveRoom);

async function leaveRoom() {
  if (!currentRoomId) return;

  try {
    await set(ref(rtdb, `roomMembers/${currentRoomId}/${uid}`), null);
    await set(ref(rtdb, `users/${uid}/roomID`), null);
    await set(ref(rtdb, `typing/${currentRoomId}/${uid}`), null);

    if (unsubscribeMessages) {
      unsubscribeMessages();
      unsubscribeMessages = null;
    }
    
    clearTimeout(typingTimeout);
    currentlyTyping.clear();
    typingIndicator.classList.remove("active");

    document.getElementById("messages").innerHTML = "";
    membersListDesktop.innerHTML = "";
    membersListMobile.innerHTML = "";
    mobileMembersModal.classList.remove("active");
    currentRoomId = null;

    showScreen("screen-pairing");
  } catch (error) {
    console.error("Error leaving room:", error);
    alert("Failed to leave room: " + error.message);
  }
}

/* ================= ROOM META ================= */

async function loadRoomMeta(roomId) {
  const snap = await get(ref(rtdb, `rooms/${roomId}`));
  if (!snap.exists()) return;

  const room = snap.val();
  const interests = Object.values(room.interests).map(i => `#${i}`).join(" ");

  // Mobile header
  document.getElementById("chat-room-name").textContent = room.name;
  document.getElementById("chat-room-interests").textContent = interests;

  // Desktop sidebar
  document.getElementById("sidebar-room-name").textContent = room.name;
  document.getElementById("sidebar-room-interests").textContent = interests;
}

/* ================= MESSAGES ================= */

sendMessageBtn.addEventListener("click", sendMessage);
messageInput.addEventListener("keydown", e => {
  if (e.key === "Enter") sendMessage();
});

async function sendMessage() {
  const text = messageInput.value.trim();
  if (!text || text.length > 500 || !currentRoomId) return;

  try {
    await push(ref(rtdb, `messages/${currentRoomId}`), {
      uid,
      username,
      text,
      timestamp: Date.now(),
      reactions: {}
    });

    messageInput.value = "";
    
    // Clear typing indicator
    clearTimeout(typingTimeout);
    await setTyping(false);
  } catch (error) {
    console.error("Error sending message:", error);
    alert("Failed to send message: " + error.message);
  }
}

function listenToMessages(roomId) {
  const messagesRef = ref(rtdb, `messages/${roomId}`);

  // Listen for new messages
  unsubscribeMessages = onChildAdded(messagesRef, snap => {
    if (roomId !== currentRoomId) return;
    renderMessage(snap.val(), snap.key);
  });
  
  // Listen for message updates (reactions)
  onValue(messagesRef, snap => {
    if (roomId !== currentRoomId) return;
    
    const messages = snap.val() || {};
    
    // Update reactions for existing messages
    Object.entries(messages).forEach(([msgId, msgData]) => {
      const msgElement = document.querySelector(`[data-message-id="${msgId}"]`);
      if (msgElement) {
        let reactionsContainer = msgElement.querySelector(".message-reactions");
        
        if (!reactionsContainer) {
          reactionsContainer = document.createElement("div");
          reactionsContainer.className = "message-reactions";
          msgElement.appendChild(reactionsContainer);
        }
        
        renderReactions(msgData.reactions || {}, reactionsContainer, msgId);
        
        // Hide container if no reactions
        if (Object.keys(msgData.reactions || {}).length === 0) {
          reactionsContainer.remove();
        }
      }
    });
  });
}

function renderMessage(msgData, msgId) {
  const messagesDiv = document.getElementById("messages");

  const div = document.createElement("div");
  div.className = "message " + (msgData.uid === uid ? "self" : "other");
  div.dataset.messageId = msgId;
  
  // Message header (username + timestamp)
  const headerDiv = document.createElement("div");
  headerDiv.className = "message-header";
  headerDiv.innerHTML = `
    <span class="user">${escapeHTML(msgData.username)}</span>
    <span class="message-timestamp">${formatTimestamp(msgData.timestamp)}</span>
  `;
  
  // Message text
  const textP = document.createElement("p");
  textP.textContent = msgData.text;
  
  // Message actions (emoji reaction button)
  const actionsDiv = document.createElement("div");
  actionsDiv.className = "message-actions";
  actionsDiv.innerHTML = `
    <button class="action-btn add-reaction" data-message-id="${msgId}">
      😊
    </button>
    <div class="emoji-picker" data-message-id="${msgId}">
      <div class="emoji-picker-grid">
        ${EMOJI_OPTIONS.map(emoji => 
          `<button class="emoji-option" data-emoji="${emoji}">${emoji}</button>`
        ).join('')}
      </div>
    </div>
  `;
  
  // Reactions display
  const reactionsDiv = document.createElement("div");
  reactionsDiv.className = "message-reactions";
  renderReactions(msgData.reactions || {}, reactionsDiv, msgId);
  
  div.appendChild(headerDiv);
  div.appendChild(textP);
  div.appendChild(actionsDiv);
  if (Object.keys(msgData.reactions || {}).length > 0) {
    div.appendChild(reactionsDiv);
  }

  messagesDiv.appendChild(div);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

/* ================= EMOJI REACTIONS ================= */

function renderReactions(reactions, container, msgId) {
  container.innerHTML = "";
  
  // Group reactions by emoji
  const grouped = {};
  Object.entries(reactions || {}).forEach(([userId, emoji]) => {
    if (!grouped[emoji]) grouped[emoji] = [];
    grouped[emoji].push(userId);
  });
  
  // Render each reaction group
  Object.entries(grouped).forEach(([emoji, users]) => {
    const reactionDiv = document.createElement("div");
    reactionDiv.className = "reaction";
    if (users.includes(uid)) {
      reactionDiv.classList.add("reacted");
    }
    reactionDiv.dataset.emoji = emoji;
    reactionDiv.dataset.messageId = msgId;
    reactionDiv.innerHTML = `
      <span class="reaction-emoji">${emoji}</span>
      <span class="reaction-count">${users.length}</span>
    `;
    container.appendChild(reactionDiv);
  });
}

async function addReaction(msgId, emoji) {
  if (!currentRoomId) return;
  
  try {
    const reactionRef = ref(rtdb, `messages/${currentRoomId}/${msgId}/reactions/${uid}`);
    
    // Check if already reacted with this emoji
    const snap = await get(reactionRef);
    if (snap.exists() && snap.val() === emoji) {
      // Remove reaction
      await set(reactionRef, null);
    } else {
      // Add/change reaction
      await set(reactionRef, emoji);
    }
  } catch (error) {
    console.error("Error adding reaction:", error);
  }
}

// Event delegation for reaction buttons
document.getElementById("messages").addEventListener("click", async (e) => {
  // Toggle emoji picker
  if (e.target.closest(".add-reaction")) {
    const btn = e.target.closest(".add-reaction");
    const msgId = btn.dataset.messageId;
    const picker = document.querySelector(`.emoji-picker[data-message-id="${msgId}"]`);
    
    // Close all other pickers
    document.querySelectorAll(".emoji-picker").forEach(p => {
      if (p !== picker) p.classList.remove("active");
    });
    
    const isOpening = !picker.classList.contains("active");
    picker.classList.toggle("active");
    
    // Toggle body class for backdrop on mobile
    if (isOpening && window.innerWidth < 768) {
      document.body.classList.add("emoji-picker-open");
    } else {
      document.body.classList.remove("emoji-picker-open");
    }
    return;
  }
  
  // Select emoji
  if (e.target.closest(".emoji-option")) {
    const btn = e.target.closest(".emoji-option");
    const emoji = btn.dataset.emoji;
    const picker = btn.closest(".emoji-picker");
    const msgId = picker.dataset.messageId;
    
    await addReaction(msgId, emoji);
    picker.classList.remove("active");
    document.body.classList.remove("emoji-picker-open");
    return;
  }
  
  // Click on existing reaction
  if (e.target.closest(".reaction")) {
    const reactionDiv = e.target.closest(".reaction");
    const emoji = reactionDiv.dataset.emoji;
    const msgId = reactionDiv.dataset.messageId;
    
    await addReaction(msgId, emoji);
    return;
  }
  
  // Close pickers when clicking elsewhere
  const isPickerClick = e.target.closest(".emoji-picker") || e.target.closest(".add-reaction");
  if (!isPickerClick) {
    document.querySelectorAll(".emoji-picker").forEach(p => p.classList.remove("active"));
    document.body.classList.remove("emoji-picker-open");
  }
});