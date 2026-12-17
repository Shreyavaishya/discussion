# 💌 Discussion — Your Little Internet Corner

A playful, cozy community forum for random thoughts, silly questions, meaningful conversations, and everything in between.

Discussion brings a little personality back to the internet through colorful themes, threaded conversations, and a community-driven credit system.

🌐 **Live Demo:** [Discussion](https://discussioncorner.vercel.app/)

## ✨ Features

### 💬 Community Discussions
- Create and explore discussion threads.
- Participate in conversations with nested replies.
- Delete your own comments without disrupting existing replies.
- Browse a clean, responsive discussion feed.

### 🎨 Make It Yours

Choose from four handcrafted themes:

| Theme | Aesthetic |
|---|---|
| 💜 Internet Club | Playful lavender and warm pastels |
| 🎀 Bubblegum | Soft pink and dreamy purple |
| 🦋 Blue Nostalgia | Retro-inspired pastel blue |
| 🍋 Lemon Pop | Sunny yellow and peach |

All themes are free, and your selected theme is saved automatically.

### ⭐ Community Credit System

Earn credits when other members participate in your discussions.

- Direct comments award 1 credit.
- Nested replies award progressively higher credits.
- Self-comments do not generate credits.
- Deleted comments deduct their originally awarded credits.
- Credit balances synchronize automatically.

### 🔐 Authentication & Security

- Secure user registration and login.
- JWT-based authentication.
- Password hashing with bcrypt.
- Protected API endpoints.
- Request validation and rate limiting.
- Restricted CORS configuration.
- Transaction-based credit updates.

### 📱 User Experience

- Responsive desktop and mobile layouts.
- Playful, retro-inspired interface.
- Smooth animations and transitions.
- Loading skeletons and inline error messages.
- Persistent login sessions and theme preferences.
- Reduced-motion accessibility support.

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | CSS, Tailwind CSS |
| Backend | Node.js, Express.js, TypeScript |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcrypt |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git & GitHub |

## 🏗️ Architecture

```text
React + TypeScript Frontend
         │
         ▼
    REST API
  Node.js + Express
         │
         ▼
   MongoDB Atlas
```

## 📂 Project Structure

```text
discussion/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Auth.tsx
│   │   │   ├── Dashboard.tsx
│   │   │   ├── PostDetails.tsx
│   │   │   ├── ProfileMenu.tsx
│   │   │   └── ThemePicker.tsx
│   │   ├── config/
│   │   ├── types/
│   │   ├── utils/
│   │   ├── App.tsx
│   │   ├── index.css
│   │   └── themes.css
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   └── server.ts
│   └── package.json
│
├──
