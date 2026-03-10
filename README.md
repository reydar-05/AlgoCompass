![Python](https://img.shields.io/badge/Python-3.9-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-Backend-green)
![License](https://img.shields.io/badge/License-MIT-yellow)
# 🧭 AlgoCompass AI
### Personalized DSA Learning Roadmap Generator

**AlgoCompass AI** is an intelligent educational platform designed to help students navigate the complex world of **Data Structures and Algorithms (DSA)**.

By analyzing large datasets of coding problems, the system applies **Association Rule Mining (Apriori Algorithm)** to discover relationships between algorithmic concepts and generate **optimized learning paths** based on real-world patterns.

Instead of randomly solving problems, AlgoCompass helps learners follow a **structured, data-driven roadmap**.

---

# 🚀 Key Features

### 📊 Data-Driven Insights
Analyzes a dataset of programming problems to uncover correlations between algorithmic concepts.

Example:
`Recursion → Dynamic Programming`

### 🧭 Personalized Learning Roadmaps
Generates ranked recommendations for **what topic to learn next** based on discovered patterns.

### 🔐 Secure Authentication
Implements a complete **JWT-based authentication system** with login and registration functionality.

### 💻 Interactive Dashboard
A modern UI dashboard that visualizes recommendations, analytics, and learning insights.

---

# 🛠 Tech Stack

## Backend
- FastAPI – High-performance Python API framework
- Pandas – Data preprocessing and analysis
- Mlxtend – Apriori algorithm implementation
- Bcrypt – Secure password hashing
- Python-Jose – JWT authentication

## Frontend
- Vanilla JavaScript
- Tailwind CSS
- Lucide Icons

## Data Mining
- Apriori Algorithm
- Frequent Itemset Mining
- Association Rule Learning

---

# 🏗 System Architecture

AlgoCompass AI follows a data-driven pipeline.

### 1️⃣ Data Preprocessing
Raw problem datasets are cleaned and transformed into **transactional format** suitable for association rule mining.

### 2️⃣ Mining Engine
The **Apriori algorithm** identifies frequently co-occurring algorithmic topics.

### 3️⃣ Recommendation Engine
Association rules are evaluated using:

- Support
- Confidence
- Lift

These metrics determine the **best next topic recommendation**.

### 4️⃣ API Layer
A **FastAPI backend** processes data, generates recommendations, and communicates securely with the frontend.

---

# 📂 Project Structure

```
AlgoCompass/
│
├── backend/
│   ├── main.py
│   ├── dataset_loader.py
│   ├── apriori_engine.py
│   ├── recommendation.py
│   ├── metrics.py
│   └── requirements.txt
│
├── frontend/
│   ├── index.html
│   ├── dashboard.html
│   ├── auth.js
│   ├── script.js
│   └── style.css
│
└── data/
    └── leetcode_problems.csv
```

---

# 🚦 Getting Started

## 1️⃣ Prerequisites

Ensure the following are installed:

- Python 3.9+
- Git
- VS Code

---

## 2️⃣ Backend Setup

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload
```

The API will start at:

```
http://127.0.0.1:8000
```

Interactive API documentation is available at:

```
http://127.0.0.1:8000/docs
```

---

## 3️⃣ Frontend Setup

1. Navigate to the **frontend** folder.
2. Open `index.html`.
3. Run it using **VS Code Live Server**.

Users can then **create an account or log in** to access the dashboard.

---

# 🔐 Security Implementation

AlgoCompass follows common backend security practices.

### Password Protection
User passwords are **hashed using Bcrypt** before being stored.

### Authentication
User authentication is implemented using **JWT (JSON Web Tokens)** with expiration logic.

### API Security
**CORS policies** are configured to prevent unauthorized cross-origin requests.

---

# 🎓 Author

**Renu Gopu**  
B.Tech Computer Science  
SRM Institute of Science and Technology

---

# ⭐ Future Improvements

- Interactive DSA concept graph visualization
- User progress tracking
- Difficulty-based recommendation engine
- Topic mastery analytics
- AI-powered hints for coding problems

---

⭐ If you found this project interesting, consider starring the repository!
