from fastapi import FastAPI, HTTPException, Depends, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import json, os, uuid, hashlib, hmac, base64
from datetime import datetime, timedelta
from typing import Optional
import pandas as pd
from io import BytesIO

app = FastAPI(title="Amazon Dashboard API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()

# ── Simple file-based storage ──────────────────────────────────
DATA_DIR = os.environ.get("DATA_DIR", "./data")
os.makedirs(DATA_DIR, exist_ok=True)

USERS_FILE    = os.path.join(DATA_DIR, "users.json")
ACCOUNTS_FILE = os.path.join(DATA_DIR, "accounts.json")
SECRET_KEY    = os.environ.get("SECRET_KEY", "amazon-dashboard-secret-2024")

def load_json(path):
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    return {}

def save_json(path, data):
    with open(path, "w") as f:
        json.dump(data, f, indent=2, default=str)

# ── Auth helpers ───────────────────────────────────────────────
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode()).hexdigest()

def make_token(user_id: str) -> str:
    payload = f"{user_id}:{datetime.utcnow().isoformat()}"
    sig = hmac.new(SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
    token = base64.b64encode(f"{payload}:{sig}".encode()).decode()
    return token

def verify_token(token: str) -> Optional[str]:
    try:
        decoded  = base64.b64decode(token.encode()).decode()
        parts    = decoded.rsplit(":", 1)
        payload  = parts[0]
        sig      = parts[1]
        expected = hmac.new(SECRET_KEY.encode(), payload.encode(), hashlib.sha256).hexdigest()
        if hmac.compare_digest(sig, expected):
            user_id = payload.split(":")[0]
            return user_id
    except Exception:
        pass
    return None

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    user_id = verify_token(credentials.credentials)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    users = load_json(USERS_FILE)
    if user_id not in users:
        raise HTTPException(status_code=401, detail="User not found")
    return user_id

# ── Auth routes ────────────────────────────────────────────────
@app.post("/api/register")
def register(data: dict):
    email    = data.get("email","").strip().lower()
    password = data.get("password","")
    name     = data.get("name","").strip()
    if not email or not password or not name:
        raise HTTPException(400, "All fields required")
    users = load_json(USERS_FILE)
    for u in users.values():
        if u["email"] == email:
            raise HTTPException(400, "Email already registered")
    user_id = str(uuid.uuid4())
    users[user_id] = {
        "id":       user_id,
        "email":    email,
        "name":     name,
        "password": hash_password(password),
        "created":  datetime.utcnow().isoformat(),
    }
    save_json(USERS_FILE, users)
    return {"token": make_token(user_id), "name": name, "email": email}

@app.post("/api/login")
def login(data: dict):
    email    = data.get("email","").strip().lower()
    password = data.get("password","")
    users    = load_json(USERS_FILE)
    for user_id, u in users.items():
        if u["email"] == email and u["password"] == hash_password(password):
            return {"token": make_token(user_id), "name": u["name"], "email": email}
    raise HTTPException(401, "Invalid email or password")

@app.get("/api/me")
def me(user_id: str = Depends(get_current_user)):
    users = load_json(USERS_FILE)
    u     = users[user_id]
    return {"id": user_id, "name": u["name"], "email": u["email"]}

# ── Account routes ─────────────────────────────────────────────
def get_user_accounts(user_id):
    all_accounts = load_json(ACCOUNTS_FILE)
    return {k: v for k, v in all_accounts.items() if v.get("user_id") == user_id}

@app.get("/api/accounts")
def list_accounts(user_id: str = Depends(get_current_user)):
    accs = get_user_accounts(user_id)
    return [{"id": k, "name": v["name"], "created": v["created"]}
            for k, v in accs.items()]

@app.post("/api/accounts")
def create_account(data: dict, user_id: str = Depends(get_current_user)):
    name = data.get("name","").strip()
    if not name:
        raise HTTPException(400, "Name required")
    all_accounts = load_json(ACCOUNTS_FILE)
    for v in all_accounts.values():
        if v.get("user_id") == user_id and v["name"] == name:
            raise HTTPException(400, "Account already exists")
    acc_id = str(uuid.uuid4())
    all_accounts[acc_id] = {
        "id":      acc_id,
        "user_id": user_id,
        "name":    name,
        "created": datetime.utcnow().isoformat(),
        "weeks":   [],
        "naming":  {},
    }
    save_json(ACCOUNTS_FILE, all_accounts)
    return {"id": acc_id, "name": name}

@app.delete("/api/accounts/{acc_id}")
def delete_account(acc_id: str, user_id: str = Depends(get_current_user)):
    all_accounts = load_json(ACCOUNTS_FILE)
    if acc_id not in all_accounts or all_accounts[acc_id]["user_id"] != user_id:
        raise HTTPException(404, "Account not found")
    del all_accounts[acc_id]
    save_json(ACCOUNTS_FILE, all_accounts)
    return {"ok": True}

@app.get("/api/accounts/{acc_id}")
def get_account(acc_id: str, user_id: str = Depends(get_current_user)):
    all_accounts = load_json(ACCOUNTS_FILE)
    if acc_id not in all_accounts or all_accounts[acc_id]["user_id"] != user_id:
        raise HTTPException(404, "Account not found")
    return all_accounts[acc_id]

# ── Upload route ───────────────────────────────────────────────
@app.post("/api/accounts/{acc_id}/upload")
async def upload_week(
    acc_id:     str,
    date_label: str = Form(...),
    file:       UploadFile = File(...),
    user_id:    str = Depends(get_current_user),
):
    all_accounts = load_json(ACCOUNTS_FILE)
    if acc_id not in all_accounts or all_accounts[acc_id]["user_id"] != user_id:
        raise HTTPException(404, "Account not found")

    content = await file.read()
    xl      = pd.ExcelFile(BytesIO(content))

    def fs(kws):
        for k in kws:
            for s in xl.sheet_names:
                if k.lower() in s.lower():
                    return pd.read_excel(xl, sheet_name=s)
        return None

    tacos_df  = fs(["tacos","taco"])
    br_df     = fs(["br","business"])
    str_df    = fs(["str","search term"])
    naming_df = fs(["naming","name"])

    account = all_accounts[acc_id]

    # Update naming
    if naming_df is not None and not naming_df.empty:
        for _, row in naming_df.iterrows():
            asin = str(row.get("ASIN","")).strip()
            name = str(row.get("Name","")).strip()
            if asin and name:
                account["naming"][asin] = name

    # Process TACOS
    ad_records = {}
    if tacos_df is not None and not tacos_df.empty:
        col_map = {
            "Advertised ASIN":                          "child_asin",
            "Impressions":                              "impressions",
            "Clicks":                                   "clicks",
            "Click-Thru Rate (CTR)":                    "ctr",
            "Cost Per Click (CPC)":                     "cpc",
            "Spend":                                    "spend",
            "7 Day Total Sales ":                       "ppc_sales",
            "Total Advertising Cost of Sales (ACOS) ": "acos",
            "Total Return on Advertising Spend (ROAS)":"roas",
            "7 Day Total Orders (#)":                   "orders",
            "7 Day Total Units (#)":                    "units",
            "7 Day Conversion Rate":                    "cvr",
        }
        rename = {}
        for col in tacos_df.columns:
            for k, v in col_map.items():
                if col.strip().rstrip() == k.strip().rstrip():
                    rename[col] = v
        tacos_df = tacos_df.rename(columns=rename)
        if "child_asin" in tacos_df.columns:
            num = ["impressions","clicks","ctr","cpc","spend","ppc_sales",
                   "acos","roas","orders","units","cvr"]
            for c in num:
                if c in tacos_df.columns:
                    tacos_df[c] = pd.to_numeric(tacos_df[c], errors="coerce").fillna(0)
            grouped = tacos_df.groupby("child_asin").agg(
                {c: "sum" for c in num if c in tacos_df.columns}).reset_index()
            for _, row in grouped.iterrows():
                asin = str(row["child_asin"]).strip()
                ad_records[asin] = {c: float(row.get(c, 0)) for c in num}

    # Process BR
    br_records = {}
    if br_df is not None and not br_df.empty:
        br_map = {
            "(Parent) ASIN":           "parent_asin",
            "(Child) ASIN":            "child_asin",
            "Unit Session Percentage": "unit_session_pct",
            "Ordered Product Sales":   "ordered_product_sales",
            "Units Ordered":           "units_ordered",
            "Total Order Items":       "total_order_items",
        }
        rename_br = {}
        for col in br_df.columns:
            for k, v in br_map.items():
                if col.strip() == k.strip():
                    rename_br[col] = v
        br_df = br_df.rename(columns=rename_br)
        if "child_asin" in br_df.columns:
            for _, row in br_df.iterrows():
                child  = str(row.get("child_asin","")).strip()
                parent = str(row.get("parent_asin","")).strip()
                if child:
                    br_records[child] = {
                        "parent_asin":           parent,
                        "unit_session_pct":      float(row.get("unit_session_pct",0) or 0),
                        "ordered_product_sales": float(row.get("ordered_product_sales",0) or 0),
                        "units_ordered":         float(row.get("units_ordered",0) or 0),
                        "total_order_items":     float(row.get("total_order_items",0) or 0),
                    }

    # Process STR
    str_records = []
    if str_df is not None and not str_df.empty:
        str_map = {
            "Portfolio name":                           "portfolio",
            "Targeting":                                "targeting",
            "Match Type":                               "match_type",
            "Impressions":                              "impressions",
            "Clicks":                                   "clicks",
            "Click-Thru Rate (CTR)":                    "ctr",
            "Cost Per Click (CPC)":                     "cpc",
            "Spend":                                    "spend",
            "7 Day Total Sales ":                       "sales",
            "Total Advertising Cost of Sales (ACOS) ": "acos",
            "Total Return on Advertising Spend (ROAS)":"roas",
            "7 Day Total Orders (#)":                   "orders",
            "7 Day Conversion Rate":                    "cvr",
        }
        rename_str = {}
        for col in str_df.columns:
            for k, v in str_map.items():
                if col.strip().rstrip() == k.strip().rstrip():
                    rename_str[col] = v
        str_df = str_df.rename(columns=rename_str)
        num = ["impressions","clicks","ctr","cpc","spend","sales","acos","roas","orders","cvr"]
        for c in num:
            if c in str_df.columns:
                str_df[c] = pd.to_numeric(str_df[c], errors="coerce").fillna(0)
        grp = [c for c in ["portfolio","targeting","match_type"] if c in str_df.columns]
        if grp:
            for _, row in str_df.groupby(grp).agg(
                    {c: "sum" for c in num if c in str_df.columns}).reset_index().iterrows():
                rec = {c: str(row.get(c,"")) for c in grp}
                rec.update({c: float(row.get(c,0)) for c in num if c in str_df.columns})
                str_records.append(rec)

    # Merge TACOS + BR
    product_records = []
    for child_asin in set(ad_records) | set(br_records):
        ad = ad_records.get(child_asin, {})
        br = br_records.get(child_asin, {})
        product_records.append({
            "child_asin":            child_asin,
            "parent_asin":           br.get("parent_asin","Unknown"),
            "impressions":           ad.get("impressions",0),
            "clicks":                ad.get("clicks",0),
            "ctr":                   ad.get("ctr",0),
            "cpc":                   ad.get("cpc",0),
            "spend":                 ad.get("spend",0),
            "ppc_sales":             ad.get("ppc_sales",0),
            "acos":                  ad.get("acos",0),
            "roas":                  ad.get("roas",0),
            "orders":                ad.get("orders",0),
            "units":                 ad.get("units",0),
            "cvr":                   ad.get("cvr",0),
            "unit_session_pct":      br.get("unit_session_pct",0),
            "ordered_product_sales": br.get("ordered_product_sales",0),
            "units_ordered":         br.get("units_ordered",0),
            "total_order_items":     br.get("total_order_items",0),
        })

    # Save week
    account["weeks"] = [w for w in account["weeks"] if w["date_label"] != date_label]
    account["weeks"].append({
        "date_label":      date_label,
        "product_records": product_records,
        "str_records":     str_records,
    })
    account["weeks"].sort(key=lambda w: w["date_label"], reverse=True)
    save_json(ACCOUNTS_FILE, all_accounts)
    return {"ok": True, "weeks": len(account["weeks"])}

@app.get("/api/accounts/{acc_id}/export")
def export_account(acc_id: str, user_id: str = Depends(get_current_user)):
    from fastapi.responses import StreamingResponse
    all_accounts = load_json(ACCOUNTS_FILE)
    if acc_id not in all_accounts or all_accounts[acc_id]["user_id"] != user_id:
        raise HTTPException(404, "Account not found")
    account = all_accounts[acc_id]
    naming  = account.get("naming", {})
    rows = []
    for wk in account["weeks"]:
        for rec in wk.get("product_records", []):
            row = {
                "Date":        wk["date_label"],
                "Parent ASIN": rec.get("parent_asin",""),
                "Child ASIN":  rec.get("child_asin",""),
                "Name":        naming.get(rec.get("child_asin",""),""),
            }
            for k in ["impressions","clicks","ctr","cpc","spend","ppc_sales",
                       "acos","roas","orders","units","cvr",
                       "unit_session_pct","ordered_product_sales",
                       "units_ordered","total_order_items"]:
                row[k] = rec.get(k,"")
            rows.append(row)
    buf = BytesIO()
    pd.DataFrame(rows).to_excel(buf, index=False)
    buf.seek(0)
    return StreamingResponse(buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=export.xlsx"})

@app.get("/")
def root():
    return {"status": "Amazon Dashboard API running"}
