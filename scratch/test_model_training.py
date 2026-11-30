import sys
sys.stdout.reconfigure(encoding='utf-8')
sys.path.insert(0, "D:/sriramajayam/newbeg/backend")

from app.database import SessionLocal
from app import models
import math

def test_model_training():
    db = SessionLocal()
    
    # 1. Check resolved vs pending applications
    resolved_apps = db.query(models.Application).filter(
        models.Application.status.in_(["Approved", "APPROVED", "Rejected", "REJECTED"])
    ).all()
    
    pending_apps = db.query(models.Application).filter(
        models.Application.status.in_(["Submitted", "SUBMITTED", "Pending", "Under Review", "In Review"])
    ).all()

    print(f"Total Applications in DB: {db.query(models.Application).count()}")
    print(f"Resolved Decisions (Approved/Rejected): {len(resolved_apps)}")
    print(f"Pending Applications (Excluded from Training Labels): {len(pending_apps)}")

    # 2. Extract features for training
    X = []
    y = []
    for a in resolved_apps:
        prof = db.query(models.UserProfile).filter(models.UserProfile.user_id == a.user_id).first()
        sch = db.query(models.Scholarship).filter(models.Scholarship.s_no == a.scholarship_id).first()
        docs = db.query(models.Document).filter(models.Document.user_id == a.user_id).all()
        
        # Academics
        cgpa = float(prof.cgpa) if prof and prof.cgpa else 7.0
        # Financial
        income = float(prof.annualIncome) if prof and prof.annualIncome else 250000.0
        # Docs
        verified = sum(1 for d in docs if d.status and d.status.upper() in ["VERIFIED", "APPROVED"])
        doc_ratio = min(1.0, verified / 5.0)

        # Features: [bias=1.0, cgpa_norm, income_need_norm, doc_ratio]
        f_academic = min(1.0, max(0.0, cgpa / 10.0))
        f_need = min(1.0, max(0.0, 1.0 - (income / 800000.0)))
        
        X.append([1.0, f_academic, f_need, doc_ratio])
        y.append(1.0 if a.status in ["Approved", "APPROVED"] else 0.0)

    # 3. Train Logistic Regression via Gradient Descent with L2 Regularization
    weights = [0.0, 0.0, 0.0, 0.0]
    lr = 0.1
    l2 = 0.01
    epochs = 300
    N = len(X)

    for epoch in range(epochs):
        grad = [0.0, 0.0, 0.0, 0.0]
        for i in range(N):
            # dot product
            z = sum(weights[j] * X[i][j] for j in range(4))
            p = 1.0 / (1.0 + math.exp(-max(-20.0, min(20.0, z))))
            err = p - y[i]
            for j in range(4):
                grad[j] += err * X[i][j]
        
        for j in range(4):
            reg = l2 * weights[j] if j > 0 else 0.0
            weights[j] -= lr * ((grad[j] / N) + reg)

    # 4. Validation metrics
    correct = 0
    total_loss = 0.0
    for i in range(N):
        z = sum(weights[j] * X[i][j] for j in range(4))
        p = 1.0 / (1.0 + math.exp(-max(-20.0, min(20.0, z))))
        pred = 1.0 if p >= 0.5 else 0.0
        if pred == y[i]:
            correct += 1
        eps = 1e-15
        p_c = max(eps, min(1.0 - eps, p))
        total_loss -= (y[i] * math.log(p_c) + (1.0 - y[i]) * math.log(1.0 - p_c))

    acc = (correct / N) * 100.0
    avg_loss = total_loss / N
    print(f"\nModel Training & Validation Results:")
    print(f"  Fitted Weights: {[round(w, 4) for w in weights]}")
    print(f"  Training Accuracy: {acc:.1f}% ({correct}/{N} correct)")
    print(f"  Log-Loss: {avg_loss:.4f}")

    db.close()

if __name__ == "__main__":
    test_model_training()
