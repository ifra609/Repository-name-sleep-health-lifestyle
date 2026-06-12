from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
import joblib
import os

app = Flask(__name__)
CORS(app)

# ─────────────────────────────────────────────
# Load Models — same folder mein hain
# ─────────────────────────────────────────────
ML_MODEL_PATH = "best_ml_model_logistic_regression.pkl"
DL_MODEL_PATH = "best_dl_model_lstm.h5"

# Load ML model (.pkl)
ml_model = None
if os.path.exists(ML_MODEL_PATH):
    ml_model = joblib.load(ML_MODEL_PATH)
    print(f"✅ ML Model loaded: {ML_MODEL_PATH}")
else:
    print(f"⚠️  ML Model not found: {ML_MODEL_PATH}")

# Load DL model (.h5)
dl_model = None
try:
    import tensorflow as tf
    if os.path.exists(DL_MODEL_PATH):
        dl_model = tf.keras.models.load_model(DL_MODEL_PATH)
        print(f"✅ DL Model loaded: {DL_MODEL_PATH}")
    else:
        print(f"⚠️  DL Model not found: {DL_MODEL_PATH}")
except ImportError:
    print("⚠️  TensorFlow not installed.")

# Sleep Disorder class labels
CLASS_LABELS = ["Insomnia", "None", "Sleep Apnea"]


# ─────────────────────────────────────────────
# Helper: Input Parse karo
# ─────────────────────────────────────────────
def parse_input(data):
    errors = []

    required = [
        "age", "sleep_duration", "quality_of_sleep",
        "physical_activity_level", "stress_level",
        "heart_rate", "daily_steps",
        "blood_pressure", "gender", "bmi_category", "occupation"
    ]
    for field in required:
        if field not in data:
            errors.append(f"Missing field: '{field}'")

    if errors:
        return None, errors

    try:
        age                     = float(data["age"])
        sleep_duration          = float(data["sleep_duration"])
        quality_of_sleep        = float(data["quality_of_sleep"])
        physical_activity_level = float(data["physical_activity_level"])
        stress_level            = float(data["stress_level"])
        heart_rate              = float(data["heart_rate"])
        daily_steps             = float(data["daily_steps"])

        # Blood Pressure split "120/80"
        bp_parts = str(data["blood_pressure"]).split("/")
        if len(bp_parts) != 2:
            errors.append("blood_pressure format '120/80' hona chahiye")
            return None, errors
        bp_systolic  = float(bp_parts[0])
        bp_diastolic = float(bp_parts[1])

        # One-Hot: Gender
        gender        = str(data["gender"]).strip().lower()
        gender_female = 1.0 if gender == "female" else 0.0
        gender_male   = 1.0 if gender == "male"   else 0.0

        # One-Hot: BMI Category
        bmi                = str(data["bmi_category"]).strip().lower()
        bmi_normal         = 1.0 if bmi == "normal"        else 0.0
        bmi_normal_weight  = 1.0 if bmi == "normal weight" else 0.0
        bmi_obese          = 1.0 if bmi == "obese"         else 0.0
        bmi_overweight     = 1.0 if bmi == "overweight"    else 0.0

        # Label Encoding: Occupation
        occ         = str(data["occupation"]).strip().lower()
        occupations = [
            "accountant", "doctor", "engineer", "lawyer", "manager",
            "nurse", "sales representative", "salesperson",
            "scientist", "software engineer", "teacher"
        ]
        occ_encoded = float(occupations.index(occ)) if occ in occupations else 0.0

        # Mean and Standard Deviation for Standardization (fitted on original dataset)
        MEANS = {
            'age': 42.18449197860963, 
            'sleep_duration': 7.132085561497325, 
            'quality_of_sleep': 7.31283422459893, 
            'physical_activity_level': 59.17112299465241, 
            'stress_level': 5.385026737967914, 
            'heart_rate': 70.16577540106952, 
            'daily_steps': 6816.844919786096, 
            'bp_systolic': 128.55347593582889, 
            'bp_diastolic': 84.64973262032086
        }
        STDS = {
            'age': 8.661530606217877, 
            'sleep_duration': 0.7945923066929989, 
            'quality_of_sleep': 1.1953546401942918, 
            'physical_activity_level': 20.802936349731223, 
            'stress_level': 1.772152494715317, 
            'heart_rate': 4.1301428563339595, 
            'daily_steps': 1615.7512424734216, 
            'bp_systolic': 7.737752178345149, 
            'bp_diastolic': 6.153368490410394
        }

        # Apply Scaling to Numerical Features
        age_scaled   = (age - MEANS['age']) / STDS['age']
        sd_scaled    = (sleep_duration - MEANS['sleep_duration']) / STDS['sleep_duration']
        qs_scaled    = (quality_of_sleep - MEANS['quality_of_sleep']) / STDS['quality_of_sleep']
        pa_scaled    = (physical_activity_level - MEANS['physical_activity_level']) / STDS['physical_activity_level']
        sl_scaled    = (stress_level - MEANS['stress_level']) / STDS['stress_level']
        hr_scaled    = (heart_rate - MEANS['heart_rate']) / STDS['heart_rate']
        steps_scaled = (daily_steps - MEANS['daily_steps']) / STDS['daily_steps']
        bps_scaled   = (bp_systolic - MEANS['bp_systolic']) / STDS['bp_systolic']
        bpd_scaled   = (bp_diastolic - MEANS['bp_diastolic']) / STDS['bp_diastolic']

        # Construct 16-feature vector
        features = np.array([[
            age_scaled,
            occ_encoded,
            sd_scaled,
            qs_scaled,
            pa_scaled,
            sl_scaled,
            hr_scaled,
            steps_scaled,
            bps_scaled,
            bpd_scaled,
            gender_female,
            gender_male,
            bmi_normal,
            bmi_normal_weight,
            bmi_obese,
            bmi_overweight
        ]], dtype=np.float32)

        return features, []

    except ValueError as e:
        errors.append(f"Invalid value: {str(e)}")
        return None, errors


# ─────────────────────────────────────────────
# ROUTES
# ─────────────────────────────────────────────

@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "Sleep Health Prediction API 😴",
        "status":  "running",
        "endpoints": {
            "GET  /health":       "Server + model status",
            "GET  /features":     "Input fields guide",
            "POST /predict/ml":   "ML model prediction",
            "POST /predict/dl":   "DL model prediction",
            "POST /predict/both": "Dono models prediction"
        }
    }), 200


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status":          "ok",
        "ml_model_loaded": ml_model is not None,
        "dl_model_loaded": dl_model is not None,
    }), 200


@app.route("/features", methods=["GET"])
def features():
    return jsonify({
        "fields": {
            "age":                     "number  (e.g. 28)",
            "sleep_duration":          "number  (e.g. 7.5)",
            "quality_of_sleep":        "number  1-10",
            "physical_activity_level": "number  (e.g. 60)",
            "stress_level":            "number  1-10",
            "heart_rate":              "number  (e.g. 72)",
            "daily_steps":             "number  (e.g. 8000)",
            "blood_pressure":          "string  '120/80'",
            "gender":                  "Male or Female",
            "bmi_category":            "Normal | Normal Weight | Overweight | Obese",
            "occupation":              "Doctor | Engineer | Nurse | Teacher | ..."
        },
        "example": {
            "age": 30, "sleep_duration": 7.0, "quality_of_sleep": 7,
            "physical_activity_level": 50, "stress_level": 4,
            "heart_rate": 70, "daily_steps": 7500,
            "blood_pressure": "120/80", "gender": "Male",
            "bmi_category": "Normal", "occupation": "Engineer"
        }
    }), 200


@app.route("/predict/ml", methods=["POST"])
def predict_ml():
    if ml_model is None:
        return jsonify({"error": "ML model load nahi hua. .pkl file folder mein rakho."}), 503

    data = request.get_json(force=True)
    if not data:
        return jsonify({"error": "JSON body nahi mila"}), 400

    features, errors = parse_input(data)
    if errors:
        return jsonify({"errors": errors}), 422

    pred  = ml_model.predict(features)[0]
    probs = ml_model.predict_proba(features)[0]
    label = CLASS_LABELS[pred] if pred < len(CLASS_LABELS) else str(pred)

    return jsonify({
        "model":      "ML — Logistic Regression",
        "prediction": int(pred),
        "label":      label,
        "probabilities": {
            CLASS_LABELS[i]: round(float(p), 4)
            for i, p in enumerate(probs)
        }
    }), 200


@app.route("/predict/dl", methods=["POST"])
def predict_dl():
    if dl_model is None:
        return jsonify({"error": "DL model load nahi hua. .h5 file folder mein rakho."}), 503

    data = request.get_json(force=True)
    if not data:
        return jsonify({"error": "JSON body nahi mila"}), 400

    features, errors = parse_input(data)
    if errors:
        return jsonify({"errors": errors}), 422

    features_dl = features.reshape(1, 1, features.shape[1])
    probs       = dl_model.predict(features_dl, verbose=0)[0]
    pred        = int(np.argmax(probs))
    label       = CLASS_LABELS[pred] if pred < len(CLASS_LABELS) else str(pred)

    return jsonify({
        "model":      "DL — LSTM",
        "prediction": pred,
        "label":      label,
        "probabilities": {
            CLASS_LABELS[i]: round(float(p), 4)
            for i, p in enumerate(probs)
        }
    }), 200


@app.route("/predict/both", methods=["POST"])
def predict_both():
    data = request.get_json(force=True)
    if not data:
        return jsonify({"error": "JSON body nahi mila"}), 400

    features, errors = parse_input(data)
    if errors:
        return jsonify({"errors": errors}), 422

    result = {}

    if ml_model:
        pred  = ml_model.predict(features)[0]
        probs = ml_model.predict_proba(features)[0]
        result["ml"] = {
            "model":      "ML — Logistic Regression",
            "prediction": int(pred),
            "label":      CLASS_LABELS[pred] if pred < len(CLASS_LABELS) else str(pred),
            "probabilities": {
                CLASS_LABELS[i]: round(float(p), 4)
                for i, p in enumerate(probs)
            }
        }
    else:
        result["ml"] = {"error": "ML model load nahi hua"}

    if dl_model:
        features_dl = features.reshape(1, 1, features.shape[1])
        probs       = dl_model.predict(features_dl, verbose=0)[0]
        pred        = int(np.argmax(probs))
        result["dl"] = {
            "model":      "DL — LSTM",
            "prediction": pred,
            "label":      CLASS_LABELS[pred] if pred < len(CLASS_LABELS) else str(pred),
            "probabilities": {
                CLASS_LABELS[i]: round(float(p), 4)
                for i, p in enumerate(probs)
            }
        }
    else:
        result["dl"] = {"error": "DL model load nahi hua"}

    return jsonify(result), 200


# ─────────────────────────────────────────────
if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=7860)
