/* ==========================================================================
   SLEEP HEALTH & LIFESTYLE ANALYZER - JS
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // --- API Configuration & State ---
    const DEFAULT_API_URL = "https://ifra609-sleep-health-backend.hf.space";
    let apiBaseUrl = localStorage.getItem("sleep_analyzer_api_url") || DEFAULT_API_URL;
    let isServerOnline = false;

    // --- DOM Elements ---
    const serverStatusDot = document.getElementById("server-status-dot");
    const serverStatusText = document.getElementById("server-status-text");
    const settingsToggleBtn = document.getElementById("settings-toggle-btn");
    const settingsPanel = document.getElementById("settings-panel");
    const apiUrlInput = document.getElementById("api-url-input");
    const saveSettingsBtn = document.getElementById("save-settings-btn");
    const retryStatusBtn = document.getElementById("retry-status-btn");

    // Slider inputs & displays
    const sleepDurationInput = document.getElementById("sleep_duration");
    const sleepDurationVal = document.getElementById("sleep_duration_val");
    const qualityOfSleepInput = document.getElementById("quality_of_sleep");
    const qualityOfSleepVal = document.getElementById("quality_of_sleep_val");
    const stressLevelInput = document.getElementById("stress_level");
    const stressLevelVal = document.getElementById("stress_level_val");

    // Form and presets
    const analyzerForm = document.getElementById("analyzer-form");
    const presetButtons = document.querySelectorAll(".preset-btn");

    // Result States
    const resultIdle = document.getElementById("result-idle");
    const resultLoading = document.getElementById("result-loading");
    const resultError = document.getElementById("result-error");
    const resultSuccess = document.getElementById("result-success");
    const errorTitle = document.getElementById("error-title");
    const errorMessage = document.getElementById("error-message");

    // Success Display Panels
    const consensusStatus = document.getElementById("consensus-status");
    const mlPredictionLabel = document.getElementById("ml-prediction-label");
    const dlPredictionLabel = document.getElementById("dl-prediction-label");

    // Probability Bars & Text (ML)
    const mlProbNone = document.getElementById("ml-prob-none");
    const mlProbNoneText = document.getElementById("ml-prob-none-text");
    const mlProbInsomnia = document.getElementById("ml-prob-insomnia");
    const mlProbInsomniaText = document.getElementById("ml-prob-insomnia-text");
    const mlProbApnea = document.getElementById("ml-prob-apnea");
    const mlProbApneaText = document.getElementById("ml-prob-apnea-text");

    // Probability Bars & Text (DL)
    const dlProbNone = document.getElementById("dl-prob-none");
    const dlProbNoneText = document.getElementById("dl-prob-none-text");
    const dlProbInsomnia = document.getElementById("dl-prob-insomnia");
    const dlProbInsomniaText = document.getElementById("dl-prob-insomnia-text");
    const dlProbApnea = document.getElementById("dl-prob-apnea");
    const dlProbApneaText = document.getElementById("dl-prob-apnea-text");

    // Advice elements
    const adviceListItems = document.getElementById("advice-list-items");

    // --- Preset Profiles Data ---
    const PRESETS = {
        healthy: {
            age: 28,
            gender: "Male",
            occupation: "Engineer",
            bmi_category: "Normal",
            sleep_duration: 7.8,
            quality_of_sleep: 8,
            stress_level: 3,
            physical_activity_level: 60,
            daily_steps: 8000,
            blood_pressure: "120/80",
            heart_rate: 68
        },
        insomnia: {
            age: 43,
            gender: "Female",
            occupation: "Doctor",
            bmi_category: "Overweight",
            sleep_duration: 5.6,
            quality_of_sleep: 4,
            stress_level: 8,
            physical_activity_level: 35,
            daily_steps: 4800,
            blood_pressure: "135/90",
            heart_rate: 78
        },
        apnea: {
            age: 50,
            gender: "Male",
            occupation: "Nurse",
            bmi_category: "Obese",
            sleep_duration: 6.1,
            quality_of_sleep: 5,
            stress_level: 7,
            physical_activity_level: 45,
            daily_steps: 5500,
            blood_pressure: "145/95",
            heart_rate: 74
        },
        active: {
            age: 26,
            gender: "Female",
            occupation: "Teacher",
            bmi_category: "Normal Weight",
            sleep_duration: 8.2,
            quality_of_sleep: 9,
            stress_level: 2,
            physical_activity_level: 110,
            daily_steps: 14000,
            blood_pressure: "115/75",
            heart_rate: 62
        }
    };

    // --- Initialize ---
    apiUrlInput.value = apiBaseUrl;
    checkServerStatus();

    // --- Event Listeners ---
    
    // API Configuration drawer toggle
    settingsToggleBtn.addEventListener("click", () => {
        settingsPanel.classList.toggle("hidden");
    });

    // Save settings
    saveSettingsBtn.addEventListener("click", () => {
        const newUrl = apiUrlInput.value.trim();
        if (newUrl) {
            apiBaseUrl = newUrl;
            localStorage.setItem("sleep_analyzer_api_url", apiBaseUrl);
            settingsPanel.classList.add("hidden");
            checkServerStatus();
        }
    });

    // Retry connection
    retryStatusBtn.addEventListener("click", () => {
        checkServerStatus();
    });

    // Live update slider displays
    sleepDurationInput.addEventListener("input", (e) => {
        sleepDurationVal.textContent = parseFloat(e.target.value).toFixed(1) + " hrs";
    });

    qualityOfSleepInput.addEventListener("input", (e) => {
        qualityOfSleepVal.textContent = e.target.value + " / 10";
    });

    stressLevelInput.addEventListener("input", (e) => {
        stressLevelVal.textContent = e.target.value + " / 10";
    });

    // Presets click handling
    presetButtons.forEach(button => {
        button.addEventListener("click", () => {
            const presetKey = button.getAttribute("data-preset");
            const data = PRESETS[presetKey];
            
            if (data) {
                // Remove active class from all buttons, add to current
                presetButtons.forEach(b => b.classList.remove("active"));
                button.classList.add("active");
                
                // Populate inputs
                document.getElementById("age").value = data.age;
                document.getElementById("gender").value = data.gender;
                document.getElementById("occupation").value = data.occupation;
                document.getElementById("bmi_category").value = data.bmi_category;
                
                // Sliders
                sleepDurationInput.value = data.sleep_duration;
                sleepDurationVal.textContent = data.sleep_duration.toFixed(1) + " hrs";
                
                qualityOfSleepInput.value = data.quality_of_sleep;
                qualityOfSleepVal.textContent = data.quality_of_sleep + " / 10";
                
                stressLevelInput.value = data.stress_level;
                stressLevelVal.textContent = data.stress_level + " / 10";
                
                // Fields
                document.getElementById("physical_activity_level").value = data.physical_activity_level;
                document.getElementById("daily_steps").value = data.daily_steps;
                document.getElementById("blood_pressure").value = data.blood_pressure;
                document.getElementById("heart_rate").value = data.heart_rate;
            }
        });
    });

    // Form submit prediction
    analyzerForm.addEventListener("submit", (e) => {
        e.preventDefault();
        
        // Extract inputs
        const age = parseFloat(document.getElementById("age").value);
        const gender = document.getElementById("gender").value;
        const occupation = document.getElementById("occupation").value;
        const bmi_category = document.getElementById("bmi_category").value;
        const sleep_duration = parseFloat(sleepDurationInput.value);
        const quality_of_sleep = parseInt(qualityOfSleepInput.value);
        const stress_level = parseInt(stressLevelInput.value);
        const physical_activity_level = parseFloat(document.getElementById("physical_activity_level").value);
        const daily_steps = parseFloat(document.getElementById("daily_steps").value);
        const blood_pressure = document.getElementById("blood_pressure").value.trim();
        const heart_rate = parseFloat(document.getElementById("heart_rate").value);

        // Validation for Blood Pressure
        const bpRegex = /^\d{2,3}\/\d{2,3}$/;
        if (!bpRegex.test(blood_pressure)) {
            alert("Blood pressure format should be Systolic/Diastolic (e.g. 120/80)");
            return;
        }

        const payload = {
            age,
            gender,
            occupation,
            bmi_category,
            sleep_duration,
            quality_of_sleep,
            stress_level,
            physical_activity_level,
            daily_steps,
            blood_pressure,
            heart_rate
        };

        submitPrediction(payload);
    });

    // --- Helper Functions ---

    // Check backend server status
    function checkServerStatus() {
        serverStatusText.textContent = "Connecting...";
        serverStatusDot.className = "status-dot offline";
        
        fetch(`${apiBaseUrl}/health`)
            .then(response => {
                if (response.ok) {
                    return response.json();
                }
                throw new Error("Server responded with error status");
            })
            .then(data => {
                isServerOnline = true;
                serverStatusDot.className = "status-dot online";
                serverStatusText.textContent = "Connected";
                
                // Reset error state if it was showing
                if (resultError.classList.contains("active")) {
                    showState("idle");
                }
                console.log("Backend status ok:", data);
            })
            .catch(err => {
                isServerOnline = false;
                serverStatusDot.className = "status-dot offline";
                serverStatusText.textContent = "Offline";
                console.error("Backend status check failed:", err);
            });
    }

    // Switch Results panel view states
    function showState(stateName) {
        resultIdle.classList.remove("active");
        resultLoading.classList.remove("active");
        resultError.classList.remove("active");
        resultSuccess.classList.remove("active");

        if (stateName === "idle") resultIdle.classList.add("active");
        else if (stateName === "loading") resultLoading.classList.add("active");
        else if (stateName === "error") resultError.classList.add("active");
        else if (stateName === "success") resultSuccess.classList.add("active");
    }

    // Call predict API
    function submitPrediction(payload) {
        showState("loading");
        
        fetch(`${apiBaseUrl}/predict/both`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(payload)
        })
        .then(response => {
            if (!response.ok) {
                return response.json().then(data => {
                    const errMsg = data.errors ? data.errors.join(", ") : (data.error || "Unknown server validation error");
                    throw new Error(errMsg);
                });
            }
            return response.json();
        })
        .then(data => {
            displayResults(data, payload);
            showState("success");
            
            // Scroll results into view on mobile devices
            if (window.innerWidth <= 968) {
                document.getElementById("results-display-area").scrollIntoView({ behavior: "smooth" });
            }
        })
        .catch(err => {
            console.error("Prediction failed:", err);
            errorTitle.textContent = "Analysis Failed";
            errorMessage.textContent = err.message || "Could not connect to the backend server. Please verify the backend is running at the configured URL.";
            showState("error");
        });
    }

    // Render results in the UI
    function displayResults(data, inputs) {
        const mlResult = data.ml;
        const dlResult = data.dl;

        // 1. Consensus Indicator
        if (dlResult.error) {
            consensusStatus.className = "consensus-badge consensus-agree";
            consensusStatus.textContent = "Single Model Mode (ML Only) ✅";
        } else if (mlResult.label === dlResult.label) {
            consensusStatus.className = "consensus-badge consensus-agree";
            consensusStatus.textContent = "Models In Agreement ✅";
        } else {
            consensusStatus.className = "consensus-badge consensus-disagree";
            consensusStatus.textContent = "Model Divergence ⚠️";
        }

        // 2. ML Results Display
        if (mlResult.error) {
            mlPredictionLabel.textContent = "Error";
            mlPredictionLabel.className = "prediction-label diagnosis-sleep-apnea";
            setProbabilities("ml", { "None": 0, "Insomnia": 0, "Sleep Apnea": 0 });
        } else {
            mlPredictionLabel.textContent = mlResult.label;
            mlPredictionLabel.className = `prediction-label diagnosis-${getDiagnosisClass(mlResult.label)}`;
            setProbabilities("ml", mlResult.probabilities);
        }

        // 3. DL Results Display
        if (dlResult.error) {
            dlPredictionLabel.textContent = "Offline";
            dlPredictionLabel.className = "prediction-label diagnosis-none";
            setProbabilities("dl", { "None": 0, "Insomnia": 0, "Sleep Apnea": 0 });
        } else {
            dlPredictionLabel.textContent = dlResult.label;
            dlPredictionLabel.className = `prediction-label diagnosis-${getDiagnosisClass(dlResult.label)}`;
            setProbabilities("dl", dlResult.probabilities);
        }

        // 4. Custom Advice Section
        generateAdvice(mlResult.label, dlResult.label, inputs);
    }

    // Map model labels to class names for color styles
    function getDiagnosisClass(label) {
        if (!label) return "none";
        const clean = label.toLowerCase();
        if (clean.includes("insomnia")) return "insomnia";
        if (clean.includes("apnea")) return "sleep-apnea";
        return "none"; // Default/Normal
    }

    // Update progress bars widths and values
    function setProbabilities(modelPrefix, probabilities) {
        // Fallbacks
        const noneVal = probabilities["None"] || 0;
        const insomniaVal = probabilities["Insomnia"] || 0;
        const apneaVal = probabilities["Sleep Apnea"] || 0;

        // Convert decimal values to percentages if needed (e.g. 0.85 -> 85%)
        const formatPct = (val) => {
            const num = val <= 1.0 ? val * 100 : val;
            return Math.min(100, Math.max(0, Math.round(num)));
        };

        const nonePct = formatPct(noneVal);
        const insomniaPct = formatPct(insomniaVal);
        const apneaPct = formatPct(apneaVal);

        if (modelPrefix === "ml") {
            mlProbNone.style.width = `${nonePct}%`;
            mlProbNoneText.textContent = `${nonePct}%`;
            mlProbInsomnia.style.width = `${insomniaPct}%`;
            mlProbInsomniaText.textContent = `${insomniaPct}%`;
            mlProbApnea.style.width = `${apneaPct}%`;
            mlProbApneaText.textContent = `${apneaPct}%`;
        } else {
            dlProbNone.style.width = `${nonePct}%`;
            dlProbNoneText.textContent = `${nonePct}%`;
            dlProbInsomnia.style.width = `${insomniaPct}%`;
            dlProbInsomniaText.textContent = `${insomniaPct}%`;
            dlProbApnea.style.width = `${apneaPct}%`;
            dlProbApneaText.textContent = `${apneaPct}%`;
        }
    }

    // Generate personalized advice rules
    function generateAdvice(mlLabel, dlLabel, inputs) {
        adviceListItems.innerHTML = "";
        const recommendations = [];

        // Primary Condition Advice
        const primaryDiagnosis = mlLabel === dlLabel ? mlLabel : (mlLabel !== "None" ? mlLabel : dlLabel);
        
        if (primaryDiagnosis === "Insomnia") {
            recommendations.push("<strong>Bedtime Routine:</strong> Establish a calming pre-sleep routine (reading, stretching, deep breathing) and keep the bedroom completely dark and cool.");
            recommendations.push("<strong>Screen Time Restriction:</strong> Turn off all mobile screens, TVs, and computers at least 1-2 hours before bed. Blue light suppresses melatonin synthesis.");
            recommendations.push("<strong>Stimulant Reduction:</strong> Limit caffeine or energy drinks in the afternoon, and avoid heavy or spicy meals close to bedtime.");
        } else if (primaryDiagnosis === "Sleep Apnea") {
            recommendations.push("<strong>Posture Adjustments:</strong> Sleep on your side or stomach rather than your back to prevent your airway from collapsing.");
            recommendations.push("<strong>Weight Management:</strong> If applicable, even minor weight reduction can significantly ease throat airway obstructions during sleep.");
            recommendations.push("<strong>Vitals Monitoring:</strong> Keep a regular log of your blood pressure, as Sleep Apnea is closely linked with chronic hypertension.");
            recommendations.push("<strong>Medical Consultation:</strong> We strongly advise visiting a specialist for a professional diagnostic sleep study (Polysomnography) and possible CPAP therapy evaluation.");
        } else {
            // Normal (None)
            recommendations.push("<strong>Maintain Consistency:</strong> Your metrics indicate excellent sleep patterns! Maintain a regular sleep-wake schedule, even on weekends.");
            recommendations.push("<strong>Continuous Hydration:</strong> Continue staying hydrated throughout the day, ending heavy fluid intake 2 hours before sleep.");
        }

        // Secondary metrics-based advices
        if (inputs.stress_level >= 7) {
            recommendations.push("<strong>High Stress Management:</strong> Your stress level is high (" + inputs.stress_level + "/10). Try dedicating 10 minutes to mindfulness meditation or progressive muscle relaxation before bed.");
        }

        if (inputs.daily_steps < 6500) {
            recommendations.push("<strong>Increase Daily Movement:</strong> Your daily step count is low (" + Math.round(inputs.daily_steps) + " steps). Aim for at least 7,500 steps daily. Light aerobic exercise improves deep sleep quality.");
        } else if (inputs.physical_activity_level >= 60 && inputs.sleep_duration < 7) {
            recommendations.push("<strong>Recovery Optimization:</strong> You are highly active (" + inputs.physical_activity_level + " mins/day). To ensure complete physical recovery, aim for a minimum of 7.5 hours of sleep.");
        }

        // Blood Pressure warnings
        const bpParts = inputs.blood_pressure.split("/");
        if (bpParts.length === 2) {
            const systolic = parseInt(bpParts[0]);
            const diastolic = parseInt(bpParts[1]);
            
            if (systolic >= 130 || diastolic >= 85) {
                recommendations.push("<strong>Vitals Alert (BP: " + inputs.blood_pressure + "):</strong> Your blood pressure readings are elevated. Consider reducing dietary sodium, increasing hydration, and discussing these vitals with your doctor.");
            }
        }

        // BMI category advice
        if (inputs.bmi_category === "Obese" || inputs.bmi_category === "Overweight") {
            recommendations.push("<strong>BMI Considerations:</strong> Being in the " + inputs.bmi_category + " range can put stress on breathing airways at night. Incorporate regular moderate exercise to support sleep comfort.");
        }

        // Inject recommendations as list items
        recommendations.forEach(item => {
            const li = document.createElement("li");
            li.innerHTML = item;
            adviceListItems.appendChild(li);
        });
    }
});
