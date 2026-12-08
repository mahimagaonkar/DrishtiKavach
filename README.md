# 👁️ DrishtiKavach — Explainable AI Retinal Disease Triage System

> **Multi-label ophthalmic screening system built with PyTorch (EfficientNet-B0), Grad-CAM Explainable AI, FastAPI, SQLite, and React + TypeScript.**

🎥 **Full Project Walkthrough & Live Demo:** [Watch on YouTube](YOUR_YOUTUBE_LINK)

---

## 📌 Overview
RetinaGuard assists clinicians in screening retinal fundus photographs for **Diabetic Retinopathy (DR)**, **Glaucoma**, and **Age-Related Macular Degeneration (AMD)** simultaneously. Alongside calibrated risk probabilities, it generates **Grad-CAM visual attention heatmaps** and stores longitudinal patient visit histories in a local **SQLite** database.

---

## 🛠️ Tech Stack & Architecture
- **Deep Learning:** PyTorch, EfficientNet-B0 (Multi-label `BCEWithLogitsLoss`), Grad-CAM
- **Dataset:** ODIR-5K (Ocular Disease Intelligent Recognition) via Kaggle API
- **Backend API:** Python, FastAPI, Uvicorn
- **Database:** SQLite (`retinaguard.db` — auto-initialized on startup)
- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts

---

## 🧠 Model Training Pipeline (`notebooks/train_retinaguard_odir5k.ipynb`)
The model was trained on Google Colab (T4 GPU) using the **ODIR-5K** dataset:
1. **Dataset Download via Kaggle API:**
   - Generate an API token from [Kaggle Account Settings](https://kaggle.com) (`Create New Token` → downloads `kaggle.json`).
   - Upload `kaggle.json` in Colab and run:
     ```bash
     mkdir -p ~/.kaggle && cp kaggle.json ~/.kaggle/ && chmod 600 ~/.kaggle/kaggle.json
     kaggle datasets download -d andrewmvd/ocular-disease-recognition-odir5k
     unzip -q ocular-disease-recognition-odir5k.zip -d odir5k
     ```
2. **Preprocessing & Augmentation:** Resized fundus scans to `224×224`, normalized using ImageNet statistics, and applied random horizontal flips/rotations.
3. **Multi-Label Training:** Fine-tuned `EfficientNet-B0` with independent sigmoid outputs to handle comorbid retinal conditions (`DR`, `Glaucoma`, `AMD`), exporting the weights to `backend/retinaguard_model.pth`.

---

## 🚀 How to Clone & Run Locally

### Prerequisites
- **Node.js** (v18 or higher)
- **Python** (v3.10 or higher)
- **Git**

### Step 1: Clone the Repository
```bash
git clone https://github.com
cd RetinaGuard
```

### Step 2: Start the FastAPI Backend
```bash
cd backend
python -m venv venv

# Activate virtual environment:
# Windows:
venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate

pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
*(Note: `retinaguard.db` is created automatically in `backend/` when the server starts.)*

### Step 3: Start the React Frontend
Open a second terminal in the root `RetinaGuard/` folder:
```bash
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.
