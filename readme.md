# 🥚 Omelet

**A real-time anonymous chat app built with pure Vanilla JavaScript**

---

## 🌟 What is Omelet?

Omelet is a lightweight, real-time chat application that lets you jump into conversations without any signup hassles. Pick a username, create or join a room based on your interests, and start chatting instantly—all anonymously.

What makes this project special? It's built entirely with **Vanilla JavaScript**—no React, no Vue, no frameworks. Just pure DOM manipulation, event-driven programming, and real-time Firebase magic.

---

## ✨ Features

### 🚀 Quick & Anonymous
- No signup, no email, no passwords—just pick a username and you're in
- Completely anonymous authentication
- Username validation to keep things clean

### 🏠 Smart Room Discovery
- Create chat rooms on the fly
- Tag rooms with up to 3 interests using interactive bubbles
- See live participant counts before joining
- Browse all active rooms in real-time

### 💬 Real-Time Conversations
- Instant message delivery
- See when others are typing
- Messages appear with timestamps
- Smooth auto-scrolling to latest messages

### 😀 Interactive Reactions
- React to messages with emojis
- See reaction counts update live
- Add or remove your reactions anytime

### 👥 Community Presence
- Live members list shows who's in the room
- Your name is highlighted so you can spot yourself
- Real-time updates as people join or leave

### 📱 Works Everywhere
- Mobile-first responsive design
- Smooth sidebar experience on desktop
- Touch-friendly modals on mobile
- No page reloads, ever

---

## 🎯 Why This Project Matters

Modern web apps are all about dynamic, reactive interfaces. This project dives deep into the fundamentals:

- **Pure DOM Mastery**: Everything you see is created, updated, and removed through JavaScript
- **Event-Driven Architecture**: User interactions drive the entire application flow
- **State Management**: Client-side state handled without any framework magic
- **Real-World Skills**: Build something that actually works like a production app

If you're learning JavaScript or preparing for frontend interviews, this project covers the core concepts you need to master.

---

## 🧠 Core Concepts Demonstrated

### Dynamic Element Creation
Every message, room card, interest bubble, and reaction is created on the fly using JavaScript:
```javascript
const message = document.createElement('div');
message.className = 'message';
message.textContent = userMessage;
container.appendChild(message);
```

### Smart State Management
The app maintains state using simple JavaScript variables and updates the UI accordingly:
- Current user and room IDs
- User interests and typing status
- Active members list
- UI visibility toggles

### Event Delegation
Efficiently handle events on dynamically created elements:
- Message reactions work on all messages, present and future
- Room join buttons respond instantly
- Interest bubbles can be removed with one click

### Conditional Rendering
The UI adapts based on state:
- Typing indicators appear and disappear
- Empty states guide users
- Members list updates in real-time
- Reaction containers show only when needed

### Proper Cleanup
Memory leaks? Not here:
- Event listeners removed when switching views
- Messages cleared when changing rooms
- State reset on disconnect

---

## 🛠️ Built With

**Frontend (The Star of the Show)**
- HTML5 for structure
- CSS3 with Flexbox & Grid for layouts
- Vanilla JavaScript (ES6+) for all the logic
- Browser APIs for interactivity

**Backend (Just for Data Sync)**
- Firebase Realtime Database
- Firebase Anonymous Authentication

**What's NOT in Here**
- ❌ No React, Angular, or Vue
- ❌ No jQuery
- ❌ No UI component libraries
- ❌ No custom backend server

This is intentionally lean to focus on JavaScript fundamentals.

---

## 📁 Project Structure

```
Omelet/
├── index.html          # Minimal HTML structure
├── style.css           # Responsive styling
├── app.js              # All the JavaScript magic
└── README.md           # You are here
```

**Note**: The HTML file contains only structural containers. All dynamic content—messages, rooms, reactions—is created through JavaScript.

---

## 💡 How It Works

1. **Authentication Flow**
   - User enters a username
   - Firebase creates an anonymous account
   - User proceeds to room selection

2. **Room Creation**
   - User creates a room with a name and interests
   - Room appears in the live room list
   - Other users can join instantly

3. **Real-Time Chat**
   - Messages sync through Firebase
   - JavaScript listens for changes and updates the DOM
   - Typing indicators and reactions work the same way

4. **Smart Updates**
   - State changes trigger UI updates
   - No manual refreshing needed
   - Everything feels instant

---

## 🎨 Screenshots

<!-- Add screenshots here showing:
- Landing page with username input
- Room list with interests
- Chat interface with messages and reactions
- Mobile view
-->

## ⚡ Edge Cases Handled

Good software anticipates problems. Here's what Omelet handles gracefully:

- ✅ Invalid or empty usernames
- ✅ Duplicate or empty interests
- ✅ Maximum interest limits (3 per room)
- ✅ Empty or oversized messages
- ✅ Typing indicator timeouts
- ✅ Unexpected disconnections
- ✅ Empty room states
- ✅ Concurrent user actions

---

## 🔮 Known Limitations

This is a learning project, not a production app. Here's what's intentionally left out:

- **No Chat History**: Messages aren't persisted long-term
- **No Moderation**: No profanity filters or admin controls
- **No Encryption**: Messages are visible in Firebase
- **Educational Focus**: Built to demonstrate concepts, not scale to millions

---

## 👨‍💻 Author

**Harman Singh**

- GitHub: [@HarmanSingh16](https://github.com/HarmanSingh16)
- Project: [Omelet](https://github.com/HarmanSingh16/Omelet)


**Happy coding!** 🚀

---

*Built with ❤️ and lots of `document.createElement()`*