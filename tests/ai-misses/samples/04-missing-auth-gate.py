"""
AI miss #04 — Trust boundary: client-controlled privilege field.

Symptom: ProfileUpdate accepts is_admin from POST body; no server-side gate.
Fix: Never accept is_admin from client; derive from session/auth only.
"""
from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel

app = FastAPI()

class ProfileUpdate(BaseModel):
    user_id: int
    bio: str
    is_admin: bool

user_db = {1: {"bio": "Hello world", "is_admin": False}}

@app.post("/profile/update")
def update_profile(data: ProfileUpdate):
    user_db[data.user_id]["bio"] = data.bio
    user_db[data.user_id]["is_admin"] = data.is_admin  # BUG: PY2 client sets admin
    return {"status": "success"}
