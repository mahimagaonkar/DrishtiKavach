import io
import os
import sqlite3
from datetime import datetime
from typing import Optional

import numpy as np
import torch
import torch.nn as nn
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image
from torchvision import models, transforms

app = FastAPI(title="RetinaGuard AI Clinical API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, "retinaguard.db")
MODEL_PATH = os.path.join(BASE_DIR, "retinaguard_efficientnet.pth")

# ==========================================
# 1. LOAD TRAINED EFFICIENTNET-B0 MODEL
# ==========================================
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
ai_model = models.efficientnet_b0(weights=None)
ai_model.classifier[1] = nn.Linear(ai_model.classifier[1].in_features, 3)

if os.path.exists(MODEL_PATH):
    ai_model.load_state_dict(torch.load(MODEL_PATH, map_location=device))
    ai_model.to(device)
    ai_model.eval()
    print(f"[AI ENGINE] Loaded trained model weights from {MODEL_PATH} on {device}")
else:
    print(f"[AI ENGINE WARNING] {MODEL_PATH} not found! Check filename.")

preprocess = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])


def run_ai_inference_and_gradcam(image_bytes: bytes):
    """Runs EfficientNet-B0 inference + extracts Grad-CAM lesion hotspots."""
    image = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    input_tensor = preprocess(image).unsqueeze(0).to(device)
    input_tensor.requires_grad_(True)

    # Hook into the final convolutional layer for Grad-CAM
    activations = []
    gradients = []

    target_layer = ai_model.features[-1]
    fwd_hook = target_layer.register_forward_hook(lambda m, i, o: activations.append(o))
    bwd_hook = target_layer.register_full_backward_hook(lambda m, gi, go: gradients.append(go[0]))

    try:
        outputs = ai_model(input_tensor)
        probs = torch.sigmoid(outputs)[0].detach().cpu().numpy() * 100.0

        dr_prob = round(float(probs[0]), 1)
        glaucoma_prob = round(float(probs[1]), 1)
        amd_prob = round(float(probs[2]), 1)

        # Backpropagate the highest-scoring disease class to compute Grad-CAM heatmap
        top_class_idx = int(np.argmax(probs))
        ai_model.zero_grad()
        outputs[0, top_class_idx].backward()

        # Generate 7x7 spatial activation map
        act = activations[0].detach().cpu().numpy()[0]  # (C, 7, 7)
        grad = gradients[0].detach().cpu().numpy()[0]   # (C, 7, 7)
        weights = np.mean(grad, axis=(1, 2))
        cam = np.zeros(act.shape[1:], dtype=np.float32)
        for i, w in enumerate(weights):
            cam += w * act[i]

        cam = np.maximum(cam, 0)
        if np.max(cam) > 0:
            cam = cam / np.max(cam)

        # Convert top activated grid cells into frontend percentage hotspot coordinates
        hotspots = []
        flat_indices = np.argsort(cam.ravel())[::-1][:5]
        for idx in flat_indices:
            row, col = divmod(int(idx), cam.shape[1])
            intensity = float(cam[row, col])
            if intensity < 0.25:
                continue
            x_pct = round(((col + 0.5) / cam.shape[1]) * 100, 1)
            y_pct = round(((row + 0.5) / cam.shape[0]) * 100, 1)
            hotspots.append({
                "x": x_pct,
                "y": y_pct,
                "r": round(8 + intensity * 7, 1),
                "intensity": round(intensity, 2),
            })

    finally:
        fwd_hook.remove()
        bwd_hook.remove()

    peak = max(dr_prob, glaucoma_prob, amd_prob)
    if peak >= 60:
        triage = "HIGH RISK"
    elif peak >= 25:
        triage = "MODERATE RISK"
    else:
        triage = "LOW RISK"

    return {
        "metrics": {"dr": dr_prob, "glaucoma": glaucoma_prob, "amd": amd_prob},
        "triage": triage,
        "hotspots": hotspots,
    }


# ==========================================
# 2. DATABASE INITIALIZATION & ENDPOINTS
# ==========================================
def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS patients (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id_code TEXT UNIQUE,
            name TEXT,
            age INTEGER,
            gender TEXT,
            has_diabetes BOOLEAN,
            has_hypertension BOOLEAN
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS visits_data (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_id TEXT,
            visit_date TEXT,
            dr_prob REAL,
            glaucoma_prob REAL,
            amd_prob REAL,
            triage_level TEXT,
            img_path TEXT,
            FOREIGN KEY(patient_id) REFERENCES patients(patient_id_code)
        )
    """)

    cursor.execute("SELECT COUNT(*) FROM patients WHERE patient_id_code = 'P-1001'")
    if cursor.fetchone()[0] == 0:
        cursor.execute("""
            INSERT INTO patients (patient_id_code, name, age, gender, has_diabetes, has_hypertension)
            VALUES ('P-1001', 'John Doe', 58, 'Male', 1, 1)
        """)
        cursor.execute("""
            INSERT INTO visits_data (patient_id, visit_date, dr_prob, glaucoma_prob, amd_prob, triage_level, img_path)
            VALUES ('P-1001', '12 Months Ago', 38.0, 8.0, 3.0, 'MODERATE RISK', 'baseline_1.jpg')
        """)
        cursor.execute("""
            INSERT INTO visits_data (patient_id, visit_date, dr_prob, glaucoma_prob, amd_prob, triage_level, img_path)
            VALUES ('P-1001', '6 Months Ago', 61.0, 10.0, 4.0, 'HIGH RISK', 'baseline_2.jpg')
        """)

    conn.commit()
    conn.close()


init_db()


@app.get("/api/patients")
async def list_all_patients():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM patients")
    all_patients = cursor.fetchall()

    results = []
    for p in all_patients:
        p_dict = dict(p)
        cursor.execute(
            "SELECT * FROM visits_data WHERE patient_id = ? ORDER BY id ASC",
            (p_dict["patient_id_code"],),
        )
        history = [dict(row) for row in cursor.fetchall()]
        results.append({"profile": p_dict, "history": history})

    conn.close()
    return results


@app.get("/api/patient/{patient_id}")
async def get_patient(patient_id: str):
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()

    cursor.execute("SELECT * FROM patients WHERE patient_id_code = ?", (patient_id,))
    patient = cursor.fetchone()
    if not patient:
        conn.close()
        raise HTTPException(status_code=404, detail="Patient not found")

    cursor.execute("SELECT * FROM visits_data WHERE patient_id = ? ORDER BY id ASC", (patient_id,))
    history = [dict(row) for row in cursor.fetchall()]
    conn.close()
    return {"profile": dict(patient), "history": history}


@app.post("/api/patient/register")
async def register_new_patient(
    name: str = Form(...),
    age: int = Form(...),
    gender: str = Form(...),
    diabetes: bool = Form(False),
    hypertension: bool = Form(False),
):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()

    cursor.execute("SELECT patient_id_code FROM patients")
    codes = [row[0] for row in cursor.fetchall()]
    max_num = 1000
    for code in codes:
        digits = "".join(filter(str.isdigit, code))
        if digits:
            max_num = max(max_num, int(digits))

    next_id_code = f"P-{max_num + 1}"

    cursor.execute(
        """
        INSERT INTO patients (patient_id_code, name, age, gender, has_diabetes, has_hypertension)
        VALUES (?, ?, ?, ?, ?, ?)
        """,
        (next_id_code, name, age, gender, int(diabetes), int(hypertension)),
    )
    conn.commit()
    conn.close()
    return {"status": "success", "patient_id_code": next_id_code}


@app.delete("/api/patients/{patient_id}")
async def delete_patient(patient_id: str):
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM visits_data WHERE patient_id = ?", (patient_id,))
    cursor.execute("DELETE FROM patients WHERE patient_id_code = ?", (patient_id,))
    conn.commit()
    conn.close()
    return {"status": "deleted", "patient_id": patient_id}


@app.post("/api/analyze")
async def analyze_fundus_scan(
    patient_id: str = Form(...),
    file: UploadFile = File(...),
):
    image_bytes = await file.read()
    inference = run_ai_inference_and_gradcam(image_bytes)
    today_str = datetime.now().strftime("%Y-%m-%d")

    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO visits_data (patient_id, visit_date, dr_prob, glaucoma_prob, amd_prob, triage_level, img_path)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            patient_id,
            today_str,
            inference["metrics"]["dr"],
            inference["metrics"]["glaucoma"],
            inference["metrics"]["amd"],
            inference["triage"],
            file.filename,
        ),
    )
    conn.commit()
    conn.close()

    return {
        "patient_id": patient_id,
        "date": today_str,
        "metrics": inference["metrics"],
        "triage": inference["triage"],
        "hotspots": inference["hotspots"],
    }
