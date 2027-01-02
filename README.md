# 🏥 Sports Injury Prediction using Machine Learning

**[Open dashboard](https://stride-lab-aditya.vercel.app/)** · [Compare models](https://stride-lab-aditya.vercel.app/#comparison) · [View notebook](SPORTSJINJURY.ipynb)

Adjust the athlete profile in the simulator, then choose a metric in **Model comparison** and switch between test results and five-fold cross-validation. This educational dashboard uses synthetic data.

![Python](https://img.shields.io/badge/Python-3.x-blue)
![Machine Learning](https://img.shields.io/badge/Machine%20Learning-Scikit--Learn-orange)
![License](https://img.shields.io/badge/License-MIT-green)

## Try Stride Lab

Explore the notebook’s logistic regression model in an interactive browser simulator. **All profiles are synthetic. Never use this experiment for medical or training decisions.**

![Stride Lab showing the balanced profile, its model score and the three largest influences](assets/simulator.jpg)

<details>
<summary>Compare model recall on synthetic test data</summary>

![Compare model recall on synthetic test data](assets/comparison.png)

</details>

From the repository root, run the Python standard library server and open [localhost:3105](http://localhost:3105/).

```bash
python -m http.server 3105 --bind 127.0.0.1
```

The interface needs no build, Python packages or API keys. All assets are local. The browser calculates scores without sending or storing profiles. **Download results** saves a JSON file on your device. **Load saved profile** restores all nine inputs from a result file up to 64 KB. The app recalculates the score and ignores any saved prediction. Invalid files leave your current inputs unchanged. Browsers that expose the original JSON number text reject fractions even when rounding would turn them into whole numbers. Older browsers can only validate the rounded value. Editing a field, choosing a preset or resetting the simulator cancels a pending restore.

1. Pick **Balanced**, **High load** or **Recovery**, then change any of the nine inputs. The simulator accepts whole numbers from 18 to 39 for age and 0 to 7 for previous injuries. Even tiny fractions pause scoring and downloads so saved profiles can be restored. On small screens, Tab and Shift+Tab keep focused controls clear of the sticky score bar. Select **Check inputs** in the score bar to jump to the first invalid field. The score and download resume once both fields are valid.
2. Read the score as the model’s probability of the synthetic high-risk label. A score above 50% before rounding produces that label. When rounding would hide which side of the threshold a score falls on, the simulator shows `<50%` or `>50%`. The JSON download retains the full probability. The three largest influences compare the score against replacing one input at a time with its training mean. For surface, both indicator columns return to their means. These differences in percentage points describe model behavior and cannot establish causation.
3. Switching views moves keyboard focus to the new heading. Browser Back and Forward close the prediction help dialog when switching views. Open **Model comparison** to switch between the 200-record test split and the five-fold averages on all 1,000 records. Choose a metric to rank all classifiers on a common scale and see their gaps from the leader. **All metrics** restores the complete results. The notebook chose the winning model using test F1, so the reported test result may be optimistic.

### Reproducing the browser results

[`model.js`](model.js) contains a numeric snapshot of the fitted scaler and logistic regression weights from [the notebook](SPORTSJINJURY.ipynb). Grass is the reference surface. The browser never loads a pickle. [`app.js`](app.js) contains the recorded comparison metrics, and [`index.html`](index.html) shows the test confusion matrix.

For the checked-in run, all 1,000 probabilities agreed with an independent scikit-learn fit within `1e-12`. Run `node --test tests/model.test.js` with Node.js 18+ for regression checks on representative cases, including all three surface encodings.

### Optional browser checks

With the local server running, use a second terminal in the project root.

```sh
npm install --no-save --package-lock=false playwright axe-core
npx playwright install chromium
node tests/browser.cjs
```

The suite exercises both views at four widths, checks keyboard controls, landscape Back navigation and validation, verifies the JSON download against the model and scans for accessibility issues. Set `STRIDE_URL` to change the test server or `CHROMIUM_PATH` to use an installed Chromium.

If you retrain, update each field’s mean, scale and coefficient in `model.js` in the order of `X.columns` using the fitted `scaler.mean_`, `scaler.scale_` and `model.coef_[0]` from the logistic regression pipeline. Also refresh the intercept, comparison metrics, confusion matrix and reference probabilities. The browser uses a static snapshot and will not pick up new notebook runs automatically.

## 📌 Project Overview

Sports injuries can be influenced by multiple factors such as training load, previous injuries, muscle fatigue, sleep quality, nutrition, hydration, and joint flexibility.

This project uses Machine Learning to predict whether an athlete is at **high risk of injury** based on several physical and lifestyle-related factors.

The project demonstrates a complete Machine Learning workflow including:

* Synthetic dataset generation
* Exploratory Data Analysis (EDA)
* Data preprocessing
* Baseline model evaluation
* Multiple Machine Learning model comparison
* 5-Fold Cross Validation
* Model evaluation using multiple metrics
* Confusion Matrix and ROC Curve visualization
* Feature importance analysis
* Model persistence using Joblib

---

## 🎯 Problem Statement

The objective of this project is to build a Machine Learning classification model capable of predicting:

> **Whether an athlete is at high risk of sustaining a sports injury.**

The prediction is based on physical condition, training intensity, injury history, and lifestyle-related features.

---

## 🤖 Machine Learning Task

This project focuses on:

### Binary Classification

Target Variable:

| Injury Risk | Meaning   |
| ----------- | --------- |
| 0           | Low Risk  |
| 1           | High Risk |

The following Machine Learning algorithms are compared:

* Logistic Regression
* Support Vector Machine (SVM)
* Random Forest Classifier

A Dummy Classifier is also used as a baseline to verify that the trained models perform better than a naive prediction strategy.

---

# 📊 Dataset Features

The dataset is synthetically generated for educational and experimental purposes.

| Feature           | Description                              |
| ----------------- | ---------------------------------------- |
| Age               | Age of the athlete                       |
| Training_Load     | Intensity of training                    |
| Previous_Injuries | Number of previous injuries              |
| Sleep_Quality     | Quality of sleep                         |
| Nutrition_Score   | Overall nutrition quality                |
| Muscle_Fatigue    | Level of muscle fatigue                  |
| Joint_Flexibility | Flexibility level of joints              |
| Hydration_Level   | Hydration condition                      |
| Playing_Surface   | Type of playing surface                  |
| Injury_Risk       | Target variable representing injury risk |

---

# 🔄 Machine Learning Workflow

```text
Synthetic Data Generation
          │
          ▼
Exploratory Data Analysis
          │
          ▼
Data Preprocessing
          │
          ▼
Train-Test Split
          │
          ▼
Dummy Baseline Model
          │
          ▼
Train Multiple ML Models
          │
     ┌────┼────┐
     ▼    ▼    ▼
   LR    SVM   RF
     │    │    │
     └────┼────┘
          ▼
5-Fold Cross Validation
          │
          ▼
Model Comparison
          │
          ▼
Best Model Evaluation
          │
     ┌────┼───────────┐
     ▼    ▼           ▼
Confusion ROC      Feature
Matrix     Curve   Importance
          │
          ▼
Save Best Model
```

---

# 🛠️ Technologies Used

* Python
* Pandas
* NumPy
* Scikit-learn
* Matplotlib
* Seaborn
* Joblib
* Jupyter Notebook

---

# 📂 Project Structure

```text
Sports-Injury-Prediction-ML/
│
├── README.md
├── requirements.txt
├── .gitignore
├── SPORTSJINJURY.ipynb
├── index.html
├── style.css
├── app.js
├── model.js
├── assets/
├── tests/
│   └── model.test.js
│
├── models/
│   └── injury_risk_pipeline.pkl
│
└── preprocessing/
    └── feature_names.pkl
```

---

# ⚙️ Installation

## 1. Clone the Repository

```bash
git clone https://github.com/Aditya-Kusale/Sports-Injury-Prediction-ML.git
```

## 2. Navigate to the Project Directory

```bash
cd Sports-Injury-Prediction-ML
```

## 3. Install Dependencies

```bash
pip install -r requirements.txt
```

## 4. Run the Jupyter Notebook

```bash
jupyter notebook
```

Open:

```text
SPORTSJINJURY.ipynb
```

Then run all cells.

---

# 📊 Exploratory Data Analysis

The dataset is analyzed to understand:

* Dataset structure
* Missing values
* Statistical summary
* Injury risk distribution
* Feature relationships

Visualization techniques are used to identify patterns between athlete characteristics and injury risk.

---

# 🔧 Data Preprocessing

The preprocessing pipeline includes:

* Encoding categorical variables
* Feature selection
* Train-test splitting
* Feature scaling where required

To prevent data leakage, preprocessing steps are included inside Scikit-learn Pipelines.

---

# 📈 Model Evaluation

The models are evaluated using multiple classification metrics:

### Accuracy

Measures the percentage of correctly predicted samples.

### Precision

Measures how many predicted high-risk cases were actually high-risk.

### Recall

Measures how effectively the model identifies actual high-risk athletes.

### F1 Score

Provides a balance between Precision and Recall.

### ROC-AUC Score

Measures the model's ability to distinguish between low-risk and high-risk athletes.

---

# 🔁 Cross Validation

The project uses **5-Fold Stratified Cross Validation**.

This provides a more reliable estimate of model performance compared to relying only on a single train-test split.

---

# 📊 Baseline Model

A Dummy Classifier is used as a baseline model.

The purpose of the baseline is to ensure that the Machine Learning models provide meaningful improvement over a simple naive prediction strategy.

---

# 🔍 Feature Importance

Random Forest is used to analyze feature importance.

This helps identify which factors contribute most significantly to injury risk prediction.

Examples of potentially important features include:

* Previous injuries
* Muscle fatigue
* Training load
* Sleep quality
* Hydration level

---

# 💾 Model Persistence

The best-performing model is saved using Joblib.

```text
models/injury_risk_pipeline.pkl
```

The feature names are also saved:

```text
preprocessing/feature_names.pkl
```

The saved pipeline can later be used for predictions without retraining the model.

---

# ⚠️ Important Limitation

The dataset used in this project is **synthetically generated**.

Therefore:

> High model performance should not be interpreted as real-world clinical or medical predictive performance.

The project is intended for:

* Educational purposes
* Machine Learning experimentation
* Demonstrating an end-to-end ML workflow

Real-world deployment would require validated sports medicine data and domain expert involvement.

---

# 🚀 Future Improvements

Possible future improvements include:

* Using real-world sports injury datasets
* Increasing dataset size
* Hyperparameter optimization
* Additional Machine Learning algorithms
* Explainable AI techniques such as SHAP
* Deep Learning approaches
* Deployment using Streamlit

---

# 📌 Key Learning Outcomes

This project demonstrates knowledge of:

* Machine Learning classification
* Data preprocessing
* Feature engineering
* Model comparison
* Cross Validation
* Classification metrics
* ROC Curve analysis
* Feature importance
* Scikit-learn Pipelines
* Model serialization

---

# 👨‍💻 Author

**Aditya Kusale**

GitHub: https://github.com/Aditya-Kusale

---

## ⭐ If you found this project useful

Consider giving the repository a star!

## 📄 License

This project is licensed under the MIT License © 2026 Aditya Kusale. See the [LICENSE](LICENSE) file for details.

The bundled [Anton](assets/anton-OFL.txt) and [Manrope](assets/manrope-OFL.txt) fonts are distributed under the SIL Open Font License 1.1.
