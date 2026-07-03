# 🚀 AI Resume Analyzer - Premium ATS Optimizer

An intelligent, state-of-the-art full-stack application built using **React + Express + MySQL + Google Gemini AI** to parser resume PDFs, evaluate them against a target job description, and output comprehensive ATS scores, missing skills, keyword suggestions, and actionable formatting tips!

---

## 🏗️ Project Architecture

```
├── artifacts/              # Setup guides & implementation details
├── backend/                # Express.js API Server
│   ├── config/             # DB connection configuration
│   ├── middleware/         # Auth guarding (JWT)
│   ├── routes/             # Authentication & AI Analysis endpoints
│   ├── utils/              # Gemini AI prompt engine & mock service
│   ├── server.js           # Server entry point
│   └── .env                # Server credentials (DB & API Keys)
│
└── frontend/               # React + Vite Client
    ├── src/
    │   ├── assets/         # App asset files
    │   ├── App.jsx         # Master dashboard container
    │   ├── App.css         # Styling helper classes
    │   └── index.css       # Core HSL Cosmic Dark design system
    ├── index.html          # Main HTML structure
    └── package.json        # Frontend configuration
```

---

## ⚡ Quick Start Guide

Follow these steps to spin up the application:

### Step 1: Initialize Database in MySQL Workbench
1. Open **MySQL Workbench** and connect to your local MySQL instance.
2. Open a **New SQL Tab** and execute the script inside the setup guide:
   [Database Setup & Schema Guide](file:///C:/Users/avina/.gemini/antigravity/brain/955b55fc-308b-4cb6-82d3-476a6a6adbc1/artifacts/implementation_plan.md) (Double-click or open it to copy the SQL).
3. Confirm that `resume_analyzer_db` with `users`, `resumes`, and `analyses` tables is visible.

### Step 2: Configure Server Credentials (`backend/.env`)
1. Open [backend/.env](file:///d:/Coding/Project/backend/.env).
2. Set your **MySQL Database password**:
   ```env
   DB_PASSWORD=YOUR_PASSWORD_HERE
   ```
3. (Optional but Recommended) Put in your **Google Gemini API Key**:
   ```env
   GEMINI_API_KEY=YOUR_GEMINI_KEY_HERE
   ```
   *Note: If you don't have a Gemini API key yet, the application contains a fully dynamic mockup generator that analyzes matching skills in real-time, allowing you to try the full application immediately!*

### Step 3: Run the Backend API Server
Open a terminal in the `backend` folder and run:
```powershell
cd backend
npm run dev
```
The server will boot up at `http://localhost:5000`. You will see connection feedback:
`✅ Successfully connected to the MySQL Database!` (or diagnostic hints if the password/database is missing).

### Step 4: Run the React Frontend Client
Open a second terminal in the `frontend` folder and run:
```powershell
cd frontend
npm run dev
```
The React development server will start up at `http://localhost:5173`. Open it in your browser, register an account, and experience the application!

---

## 🛠️ Stack & Modules Installed
- **Frontend Core**: React, Vite JS
- **Frontend Polish**: Lucide-React (Icons), Canvas-Confetti (Explosive high-score celebration)
- **Backend API**: Express, CORS
- **Database Interactivity**: mysql2 (Promise-based connection pooling)
- **Security & Authorization**: bcryptjs (Password hashing), jsonwebtoken (JWT authentication)
- **File Handling & PDF Parser**: multer (In-memory file uploads), pdf-parse (Text extraction from raw PDF buffers)
- **AI Core**: @google/generative-ai (Google Gemini prompt execution)
