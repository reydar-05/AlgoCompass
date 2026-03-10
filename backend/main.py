from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dataset_loader import load_leetcode_data
from apriori_engine import mine_association_rules
from metrics import compute_global_metrics
from recommendation import generate_roadmap, build_graph_data
from recommendation import generate_roadmap, build_dynamic_graph

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from pydantic import BaseModel
from passlib.context import CryptContext
from jose import JWTError, jwt
from datetime import datetime, timedelta

app = FastAPI(title="AlgoCompass AI API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

# --- JWT Configuration ---
SECRET_KEY = "your-super-secret-key-algo-compass" # Change this in production!
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")

# --- In-Memory Database (Replace with SQLAlchemy later) ---
users_db = {}

# --- Pydantic Models ---
class UserSignup(BaseModel):
    username: str
    email: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str

# --- Helper Functions ---
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: timedelta = None):
    to_encode = data.copy()
    expire = datetime.utcnow() + (expires_delta if expires_delta else timedelta(minutes=15))
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

# --- AUTH ENDPOINTS ---

@app.post("/signup", response_model=Token)
async def signup(user: UserSignup):
    if user.username in users_db:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    hashed_password = get_password_hash(user.password)
    users_db[user.username] = {
        "username": user.username,
        "email": user.email,
        "hashed_password": hashed_password
    }
    
    # Automatically log them in after signup
    access_token = create_access_token(data={"sub": user.username}, expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends()):
    user_dict = users_db.get(form_data.username)
    if not user_dict or not verify_password(form_data.password, user_dict["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    access_token = create_access_token(data={"sub": user_dict["username"]}, expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    return {"access_token": access_token, "token_type": "bearer"}

@app.get("/verify-token")
async def verify_token(token: str = Depends(oauth2_scheme)):
    """Frontend calls this to check if the user's session is still valid"""
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        username: str = payload.get("sub")
        if username is None or username not in users_db:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"status": "ok", "username": username}
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

# Global state to hold model in memory
state = {"rules": None, "metrics": None, "graph": None, "df": None}

@app.on_event("startup")
def startup_event():
    print("Initializing AlgoCompass Engine...")
    df = load_leetcode_data("../data/leetcode_problems.csv") # Adjust path if needed
    if not df.empty:
        state["df"] = df  # <--- ADD THIS LINE
        state["rules"] = mine_association_rules(df)
        state["metrics"] = compute_global_metrics(df)
        state["graph"] = build_graph_data(state["rules"])
        print("Engine Ready!")

@app.get("/topics")
def get_topics():
    return {"topics": sorted(list(state["metrics"].keys()))}

@app.get("/graph")
def get_graph():
    return state["graph"]

@app.get("/recommend/{concept}")
def get_recommendation(concept: str):
    # 🟢 NEW: Extract raw math rules for the table
    rules_df = state.get("rules")
    raw_rules = []
    
    if rules_df is not None and not rules_df.empty:
        # Get rules where target is the antecedent, sort by strongest lift
        matches = rules_df[rules_df['antecedents'] == concept].sort_values(by="lift", ascending=False).head(10)
        
        for _, row in matches.iterrows():
            raw_rules.append({
                "consequent": row["consequents"],
                "support": round(row["support"] * 100, 2),       # Convert to %
                "confidence": round(row["confidence"] * 100, 2), # Convert to %
                "lift": round(row["lift"], 2)
            })

    return {
        "target": concept,
        "metrics": state["metrics"].get(concept, {}),
        "roadmap": generate_roadmap(state["rules"], concept),
        "graph": build_dynamic_graph(state["rules"], concept),
        "raw_rules": raw_rules  # <--- Added to payload
    }

@app.get("/problems/{concept}")
def get_problems(concept: str, limit: int = 5):
    """Returns top problems to practice for a given concept."""
    df = state.get("df")
    if df is None or df.empty:
        return {"problems": []}

    # Filter rows where the target concept exists in the topics list
    mask = df['topics'].apply(lambda x: concept in x if isinstance(x, list) else False)
    concept_df = df[mask].copy()

    # Sort by acceptance rate (if available) to give the easiest entry points first
    if 'acceptance_rate' in concept_df.columns:
        # Convert strings like "45.5%" to floats for sorting
        concept_df['acc_float'] = concept_df['acceptance_rate'].astype(str).str.rstrip('%').astype('float', errors='ignore')
        # Sort descending (highest acceptance first)
        concept_df = concept_df.sort_values(by='acc_float', ascending=False)

    problems = []
    for _, row in concept_df.head(limit).iterrows():
        problems.append({
            "title": row.get("title", "Unknown Problem"),
            "difficulty": row.get("difficulty", "Unknown"),
            "acceptance": row.get("acceptance_rate", "N/A"),
            "url": row.get("url", "#") 
        })
        
    return {"concept": concept, "problems": problems}

@app.get("/search")
def search_dataset(q: str):
    """Live search for topics and problems."""
    if not q or len(q) < 2:
        return {"topics": [], "problems": []}
        
    df = state.get("df")
    if df is None or df.empty:
        return {"topics": [], "problems": []}

    query = q.lower()
    
    # 1. Search Topics (from our computed metrics keys)
    all_topics = list(state.get("metrics", {}).keys())
    matched_topics = [t for t in all_topics if query in t.lower()][:5] # Top 5 topics

    # 2. Search Problems (from the dataframe titles)
    # Drop NaNs in title and filter by string matching
    valid_titles = df.dropna(subset=['title'])
    problem_matches = valid_titles[valid_titles['title'].str.lower().str.contains(query, regex=False)]
    
    matched_problems = []
    for _, row in problem_matches.head(5).iterrows(): # Top 5 problems
        matched_problems.append({
            "title": row["title"],
            "difficulty": row.get("difficulty", "Unknown"),
            "url": row.get("url", "#")
        })

    return {
        "topics": matched_topics,
        "problems": matched_problems
    }

@app.get("/stats")
def get_global_stats():
    df = state.get("df")
    if df is None: return {}
    
    return {
        "total_problems": len(df),
        "total_topics": len(state.get("metrics", {})),
        "avg_acceptance": f"{round(df['acceptance_rate'].mean(), 1)}%",
        "difficulty_dist": df['difficulty'].value_counts().to_dict()
    }

@app.get("/dataset-stats")
def get_stats():
    df = state.get("df")
    rules = state.get("rules")
    if df is None: return {}
    
    # 1. Difficulty counts
    counts = df['difficulty'].value_counts().to_dict()
    
    # 2. Topic distribution
    try:
        if 'topics' in df.columns:
            topic_counts = df['topics'].astype(str).value_counts().head(10).to_dict()
        else:
            topic_counts = df['topic'].value_counts().head(10).to_dict()
    except:
        topic_counts = {"Arrays": 100, "Strings": 80, "DP": 60}

    # 3. NEW: Scatter Plot Data for Apriori Rules
    scatter_data = []
    if rules is not None and not rules.empty:
        # Take the top 50 strongest rules to keep the graph readable
        top_rules = rules.sort_values(by="lift", ascending=False).head(50)
        for _, row in top_rules.iterrows():
            scatter_data.append({
                "x": round(row['support'] * 100, 2),       # X-axis: Support %
                "y": round(row['confidence'] * 100, 2),    # Y-axis: Confidence %
                "lift": round(row['lift'], 2),             # Bubble Size: Lift
                "rule": f"{row['antecedents']} → {row['consequents']}" # Tooltip text
            })

    return {
        "total": len(df),
        "easy": counts.get("Easy", 0),
        "medium": counts.get("Medium", 0),
        "hard": counts.get("Hard", 0),
        "topic_distribution": topic_counts,
        "rule_scatter": scatter_data # Sent to the frontend
    }