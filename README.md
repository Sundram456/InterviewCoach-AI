# InterviewCoach AI 🚀

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![Build Status](https://img.shields.io/badge/build-passing-brightgreen.svg)
![License](https://img.shields.io/badge/license-MIT-green.svg)

**InterviewCoach AI** is an advanced mock interview platform designed to help developers ace their technical interviews. It combines real-time AI conversation, computer vision for body language analysis, and detailed speech processing to provide holistic feedback.

---

## ✨ Features

### 🤖 Intelligent Interviewer
*   **Real-time Conversation**: Powered by **Groq Llama 3**, capable of holding context-aware technical discussions.
*   **Adaptive Questions**: Dynamically generates follow-up questions based on your previous answers.
*   **Role-Specific Context**: Customize the interview for specific roles (e.g., "Senior React Developer", "System Architect").

### 👁️ Behavioral Analysis
*   **Eye Tracking**: Real-time measurement of eye contact using **MediaPipe Face Mesh**.
*   **Live Feedback**: Immediate visual cues if you look away from the camera for too long.
*   **Multi-Face Detection**: Alerts you if multiple people are detected in the frame to ensure exam integrity.

### 📊 Performance Analytics
*   **Detailed Transcripts**: Review every answer with full text transcription.
*   **Scoring & Grading**: receive a 0-100 score for every response based on technical accuracy, clarity, and relevance.
*   **consistency Heatmap**: A GitHub-style activity graph to track your daily practice streaks.
*   **Skill Radar**: Visualize your strengths across "Technical", "Communication", "Confidence", and "Pacing".

### 🎨 Modern Experience
*   **Glassmorphism UI**: Beautiful, dark-themed interface built with Tailwind CSS.
*   **Interactive Demo**: A "Mac-Window" style hero section that simulates the experience.
*   **Voice Responsiveness**: Low-latency TTS (Text-to-Speech) for a natural conversational flow.

---

## 🛠️ Tech Stack

### Frontend (Client)
*   **Framework**: [Next.js 14](https://nextjs.org/) (App Router)
*   **Language**: TypeScript
*   **Styling**: Tailwind CSS, shadcn/ui, Lucide React
*   **Animation**: Framer Motion
*   **State Management**: Zustand
*   **Media**: React Webcam, @mediapipe/face_mesh

### Backend (Server)
*   **API Framework**: [FastAPI](https://fastapi.tiangolo.com/) (Python 3.10+)
*   **Database**: PostgreSQL (managed by Supabase)
*   **ORM**: SQLAlchemy + Pydantic
*   **AI Inference**: Groq Cloud (Llama 3 8b/70b)
*   **Audio Processing**: `shutil` stream handling

### Infrastructure & Auth
*   **Authentication**: [Clerk](https://clerk.com/)
*   **Storage/DB**: [Supabase](https://supabase.com/)

---

## 🚀 Getting Started

Follow these instructions to set up the project locally.

### Prerequisites
*   Node.js 18+
*   Python 3.10+
*   Git

### 1. Clone the Repository
```bash
git clone https://github.com/Sundram456/InterviewCoach-AI.git
cd InterviewCoach-AI
```

### 2. Backend Setup
1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Create and activate a virtual environment:
    ```powershell
    # Windows
    python -m venv .venv
    ./.venv/Scripts/Activate.ps1
    ```
    ```bash
    # Mac/Linux
    python3 -m venv .venv
    source .venv/bin/activate
    ```
3.  Install Python dependencies:
    ```bash
    pip install -r requirements.txt
    ```
4.  Configure Environment Variables:
    Create a `.env` file in `backend/` and add:
    ```ini
    GROQ_API_KEY=your_groq_api_key
    SUPABASE_URL=your_supabase_url
    SUPABASE_KEY=your_supabase_anon_key
    CLERK_SECRET_KEY=your_clerk_secret_key
    # Optional for local DB
    # DATABASE_URL=postgresql://user:pass@localhost:5432/db
    ```
5.  Start the API Server:
    ```bash
    uvicorn app.main:app --reload --port 8000
    ```
    *The API will run at `http://localhost:8000`*

### 3. Frontend Setup
1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```
2.  Install Node dependencies:
    ```bash
    npm install
    # or
    yarn install
    ```
3.  Configure Environment Variables:
    Create a `.env.local` file in `frontend/` and add:
    ```ini
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
    CLERK_SECRET_KEY=your_clerk_secret_key
    NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
    ```
4.  Start the Development Server:
    ```bash
    npm run dev
    ```
    *The app will run at `http://localhost:3000`*

---

## 📖 Usage Guide

1.  **Sign Up**: Create an account using Clerk (Email/Google).
2.  **Dashboard**: You'll land on the Dashboard. Click **"Start New Interview"**.
3.  **Setup**: Choose your **Target Role** (e.g., "Python Developer"), **Experience Level**, and **Duration**.
4.  **Interview Room**:
    *   Allow Camera/Microphone access.
    *   The AI will greet you.
    *   Listen to the question, then the app automatically listens for your answer.
    *   Speak clearly. When you stop speaking, the AI processes your answer.
5.  **Review**: After the session, check your **Dashboard** for updated stats and feedback.

---

## 📂 Project Structure

```text
├── backend/                # Python FastAPI Server
│   ├── app/
│   │   ├── routes/         # API Endpoints (Analysis, Stats)
│   │   ├── services/       # Business Logic (AI, Auth, DB)
│   │   └── models/         # Database Schemas
│   └── requirements.txt    # Python Deps
│
├── frontend/               # Next.js Application
│   ├── src/
│   │   ├── app/            # App Router (Pages & Layouts)
│   │   ├── components/     # UI Components
│   │   └── lib/            # Hooks (useEyeTracker, useTTS)
│   └── package.json        # Node Deps
```

## 🤝 Contributing
Contributions are welcome! Please fork the repository and submit a Pull Request.

## 📄 License
This project is licensed under the MIT License.

