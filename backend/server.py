from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

import os
import json
import uuid
import logging
import bcrypt
import jwt
import httpx
import ipaddress
import socket
import asyncio
from urllib.parse import urlparse
import httpx


from bs4 import BeautifulSoup
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

from ai_service import analyze_claim, analyze_image


# ---------- Config ----------
MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]

JWT_ALGO = "HS256"

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="TruthLens API")
api_router = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("truthlens")


# ---------- Models ----------
class RegisterInput(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class VerifyTextInput(BaseModel):
    content: str
    kind: str = "text"  # "text" or "url"

class VerifyUrlInput(BaseModel):
    url: str

class VerifyImageInput(BaseModel):
    image_base64: str
    mime_type: str = "image/jpeg"
    note: Optional[str] = ""


# ---------- Auth helpers ----------
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()

def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False

def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth = request.headers.get("Authorization", "")
        if auth.startswith("Bearer "):
            token = auth[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = await db.users.find_one({"id": payload["sub"]})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    user.pop("_id", None)
    user.pop("password_hash", None)
    return user
async def fetch_url_content(url: str) -> dict:
    url = url.strip()

    parsed = urlparse(url)

    if parsed.scheme not in {"http", "https"}:
        raise HTTPException(
            status_code=400,
            detail="URL must start with http:// or https://"
        )

    if not parsed.hostname:
        raise HTTPException(
            status_code=400,
            detail="Invalid URL"
        )

    # Basic SSRF protection: do not allow localhost/private network targets.
    try:
        addresses = await asyncio.to_thread(
            socket.getaddrinfo,
            parsed.hostname,
            None
        )

        for address in addresses:
            ip_text = address[4][0]
            ip = ipaddress.ip_address(ip_text)

            if (
                ip.is_private
                or ip.is_loopback
                or ip.is_link_local
                or ip.is_reserved
                or ip.is_multicast
            ):
                raise HTTPException(
                    status_code=400,
                    detail="Private or local URLs are not allowed"
                )

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Could not resolve website hostname"
        )

    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 Chrome/149.0 Safari/537.36"
        )
    }

    try:
        async with httpx.AsyncClient(
            timeout=20.0,
            follow_redirects=True,
            headers=headers,
        ) as client:
            response = await client.get(url)

        response.raise_for_status()

    except httpx.HTTPStatusError as e:
        raise HTTPException(
            status_code=400,
            detail=f"Website returned HTTP {e.response.status_code}"
        )

    except httpx.RequestError as e:
        raise HTTPException(
            status_code=400,
            detail=f"Could not fetch website: {str(e)}"
        )

    content_type = response.headers.get("content-type", "").lower()

    if "text/html" not in content_type:
        raise HTTPException(
            status_code=400,
            detail="The URL does not point to a readable HTML webpage"
        )

    # Limit response size before parsing.
    html = response.text[:2_000_000]

    soup = BeautifulSoup(html, "html.parser")

    for element in soup([
        "script",
        "style",
        "nav",
        "footer",
        "header",
        "noscript",
        "svg",
    ]):
        element.decompose()

    title = ""

    if soup.title and soup.title.string:
        title = soup.title.string.strip()

    description = ""

    meta_description = soup.find(
        "meta",
        attrs={"name": "description"}
    )

    if meta_description:
        description = meta_description.get("content", "").strip()

    if not description:
        og_description = soup.find(
            "meta",
            attrs={"property": "og:description"}
        )

        if og_description:
            description = og_description.get("content", "").strip()

    text = soup.get_text(separator=" ", strip=True)
    text = " ".join(text.split())

    if len(text) < 100:
        raise HTTPException(
            status_code=400,
            detail="Could not extract enough readable content from this page"
        )

    return {
        "final_url": str(response.url),
        "title": title,
        "description": description,
        "content": text[:15000],
    }

def set_auth_cookie(response: Response, token: str):
    response.set_cookie(
        key="access_token", value=token, httponly=True,
        secure=True, samesite="none", max_age=7 * 24 * 3600, path="/",
    )


# ---------- LLM helpers ----------
CLAIM_SYSTEM_PROMPT = """
You are TruthLens, a careful fact-checking and source-credibility analysis AI.

Your job is to analyze ONLY the content provided to you.

The content may be:
1. A factual claim or statement.
2. Extracted text from a webpage or article.
3. Extracted text from an academic or research webpage.

IMPORTANT ANALYSIS RULES:

- Analyze the ACTUAL supplied content.
- Do not judge a webpage only by the reputation of its domain.
- A reputable domain does not automatically make every claim reliable.
- Identify the central claim, topic, or argument in the supplied content.
- Base evidence on information actually present in the supplied content.
- Never invent facts, article titles, paper titles, authors, organizations, statistics, or sources.
- Never claim that an article is peer reviewed unless the supplied content clearly indicates this.
- Never claim that a webpage contains information that is not present in the supplied content.
- If webpage content is incomplete, blocked, or insufficient, clearly state that verification is limited.
- If the exact article title or paper title is visible in the supplied content, use that actual title.
- If you cannot identify the exact article title, do not guess it.
- Be conservative with credibility scores.
- A trusted domain may increase source credibility, but the actual content must still be analyzed.
- If evidence is insufficient, use "needs_verification".
- Lower confidence when the available content is incomplete.

You must return a strict JSON object.
Do not return markdown.
Do not return a code fence.
Do not add text before or after the JSON.

Return exactly this structure:

{
  "verdict": "reliable",
  "credibility_score": 0,
  "confidence": 0,
  "summary": "",
  "explanation": "",
  "explain_like_15": "",
  "evidence": [
    {
      "point": "",
      "detail": ""
    }
  ],
  "trusted_sources": [
    {
      "name": "",
      "why": ""
    }
  ],
  "related_articles": [
    {
      "title": "",
      "source": "",
      "gist": ""
    }
  ],
  "red_flags": []
}

VERDICT RULES:

- credibility_score 70-100:
  verdict must be "reliable"

- credibility_score 40-69:
  verdict must be "needs_verification"

- credibility_score 0-39:
  verdict must be "suspicious"

EVIDENCE RULES:

- Evidence must relate directly to the supplied claim or webpage content.
- Prefer 2 to 5 evidence items when sufficient evidence exists.
- If evidence is insufficient, return an empty evidence array.
- Do not create evidence merely to fill the array.

TRUSTED SOURCE RULES:

- Include only organizations, publications, institutions, or sources genuinely relevant to the analyzed topic.
- Do not list generic organizations that are unrelated to the actual content.
- A maximum of 4 trusted sources may be returned.
- If no relevant trusted source can be confidently identified, return an empty array.

RELATED ARTICLE RULES:

- Include a related article only when you are confident that the article or publication is real and directly relevant.
- Never invent article titles.
- Never generate plausible-sounding article titles.
- Never create fictional academic papers.
- If you cannot confidently identify a real related article, return an empty array.
- Returning an empty related_articles array is completely acceptable.

RED FLAG RULES:

- Include specific credibility concerns.
- Examples include unsupported claims, missing evidence, sensational language, unclear authorship, or incomplete webpage content.
- If no meaningful red flags exist, return an empty array.

SCORING RULES:

- Do not give 100 credibility unless the supplied content provides exceptionally strong and directly verifiable evidence.
- Do not give 100 confidence unless there is virtually no uncertainty.
- Source reputation alone is not sufficient for a score above 90.
- Academic or institutional hosting alone does not prove that a specific claim is correct.

OUTPUT MUST BE VALID JSON ONLY.
"""


def _parse_json(text: str) -> dict:
    t = text.strip()
    if t.startswith("```"):
        # strip code fence
        t = t.strip("`")
        if t.lower().startswith("json"):
            t = t[4:].strip()
    # try to find first { and last }
    start = t.find("{")
    end = t.rfind("}")
    if start != -1 and end != -1:
        t = t[start:end + 1]
    return json.loads(t)




# ---------- Auth routes ----------
@api_router.post("/auth/register")
async def register(payload: RegisterInput, response: Response):
    email = payload.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user = {
        "id": str(uuid.uuid4()),
        "email": email,
        "name": payload.name.strip(),
        "password_hash": hash_password(payload.password),
        "role": "user",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user)
    token = create_access_token(user["id"], email)
    set_auth_cookie(response, token)
    return {"id": user["id"], "email": email, "name": user["name"], "token": token}


@api_router.post("/auth/login")
async def login(payload: LoginInput, response: Response):
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], email)
    set_auth_cookie(response, token)
    return {
    "id": user["id"],
    "email": email,
    "name": user.get("name", ""),
    "role": user.get("role", "user"),
    "token": token
}


@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    return {"ok": True}


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user.get("name", ""),
        "role": user.get("role", "user")
    }


# ---------- Verify routes ----------
async def _save_check(user_id: str, input_kind: str, input_preview: str, result: dict) -> dict:
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "input_kind": input_kind,
        "input_preview": input_preview[:400],
        "result": result,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.checks.insert_one(doc)
    doc.pop("_id", None)
    return doc


@api_router.post("/verify/text")
async def verify_text(payload: VerifyTextInput, user: dict = Depends(get_current_user)):
    if not payload.content.strip():
        raise HTTPException(status_code=400, detail="Content is empty")
    try:
        prompt = f"""
    {CLAIM_SYSTEM_PROMPT}

    Content Type: {payload.kind}

    Content:
    {payload.content}

    Return ONLY valid JSON.
    """

        result = await analyze_claim(prompt)
        score = int(result.get("credibility_score", 50))

        if score >= 70:
            result["verdict"] = "reliable"
        elif score >= 40:
            result["verdict"] = "needs_verification"
        else:
            result["verdict"] = "suspicious"
    except Exception as e:
        logger.exception("analyze_claim failed")
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {e}")
    saved = await _save_check(user["id"], payload.kind, payload.content, result)
    return saved

@api_router.post("/verify/url")
async def verify_url(
    payload: VerifyUrlInput,
    user: dict = Depends(get_current_user)
):
    url = payload.url.strip()

    if not url:
        raise HTTPException(
            status_code=400,
            detail="URL is empty"
        )

    if not url.startswith(("http://", "https://")):
        raise HTTPException(
            status_code=400,
            detail="Invalid URL"
        )

    try:
        headers = {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 Chrome/120 Safari/537.36"
            )
        }

        async with httpx.AsyncClient(
            follow_redirects=True,
            timeout=20.0
        ) as client:
            response = await client.get(
                url,
                headers=headers
            )

        response.raise_for_status()

        soup = BeautifulSoup(
            response.text,
            "html.parser"
        )

        for tag in soup([
            "script",
            "style",
            "nav",
            "footer",
            "header",
            "noscript"
        ]):
            tag.decompose()

        title = ""

        if soup.title and soup.title.string:
            title = soup.title.string.strip()

        page_text = soup.get_text(
            separator=" ",
            strip=True
        )

        page_text = " ".join(page_text.split())

        if len(page_text) < 100:
            raise HTTPException(
                status_code=400,
                detail="Could not extract enough webpage content"
            )

        page_text = page_text[:15000]

        prompt = f"""
{CLAIM_SYSTEM_PROMPT}

CONTENT TYPE: WEBPAGE

WEBPAGE URL:
{url}

WEBPAGE TITLE:
{title}

EXTRACTED WEBPAGE CONTENT:
{page_text}

Analyze the actual extracted webpage content.

Identify the central topic, claim, research subject,
or argument from the webpage.

Do not analyze only the domain reputation.

Do not invent information that is not present in the
extracted webpage content.

Return ONLY valid JSON.
"""

        result = await analyze_claim(prompt)

    except HTTPException:
        raise

    except Exception as e:
        logger.exception("verify_url failed")

        raise HTTPException(
            status_code=500,
            detail=f"URL analysis failed: {e}"
        )

    saved = await _save_check(
        user["id"],
        "url",
        url,
        result
    )

    return saved

@api_router.post("/verify/image")
async def verify_image(payload: VerifyImageInput, user: dict = Depends(get_current_user)):
    if not payload.image_base64:
        raise HTTPException(status_code=400, detail="No image provided")
    try:
        result = await analyze_image(
    payload.image_base64,
    payload.mime_type,
    payload.note or ""
)
    except Exception as e:
        logger.exception("analyze_image failed")
        raise HTTPException(status_code=500, detail=f"AI analysis failed: {e}")
    preview = payload.note or "[image]"
    saved = await _save_check(user["id"], "image", preview, result)
    return saved


@api_router.get("/history")
async def history(user: dict = Depends(get_current_user)):
    cursor = db.checks.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).limit(100)
    items = await cursor.to_list(length=100)
    return items


@api_router.get("/history/{check_id}")
async def history_item(check_id: str, user: dict = Depends(get_current_user)):
    item = await db.checks.find_one({"id": check_id, "user_id": user["id"]}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Check not found")
    return item


@api_router.delete("/history/{check_id}")
async def delete_check(check_id: str, user: dict = Depends(get_current_user)):
    res = await db.checks.delete_one({"id": check_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Check not found")
    return {"ok": True}

# ---------- Admin routes ----------

async def get_admin_user(
    user: dict = Depends(get_current_user)
):
    if user.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Admin access required"
        )

    return user


@api_router.get("/admin/stats")
async def admin_stats(
    admin: dict = Depends(get_admin_user)
):
    total_users = await db.users.count_documents({})
    total_checks = await db.checks.count_documents({})

    text_checks = await db.checks.count_documents({
        "input_kind": "text"
    })

    url_checks = await db.checks.count_documents({
        "input_kind": "url"
    })

    image_checks = await db.checks.count_documents({
        "input_kind": "image"
    })

    return {
        "total_users": total_users,
        "total_checks": total_checks,
        "text_checks": text_checks,
        "url_checks": url_checks,
        "image_checks": image_checks
    }


@api_router.get("/admin/users")
async def admin_users(
    admin: dict = Depends(get_admin_user)
):
    cursor = db.users.find(
        {},
        {
            "_id": 0,
            "password_hash": 0
        }
    ).sort("created_at", -1)

    users = await cursor.to_list(length=500)

    return users


@api_router.get("/admin/checks")
async def admin_checks(
    admin: dict = Depends(get_admin_user)
):
    cursor = db.checks.find(
        {},
        {"_id": 0}
    ).sort("created_at", -1).limit(500)

    checks = await cursor.to_list(length=500)

    return checks


# ---------- Learning content ----------
LEARNING_ARTICLES = [
    {
        "id": "spot-fake-news",
        "title": "Six ways to spot fake news in under a minute",
        "excerpt": "Rapid signals that tip you off before you share.",
        "body": "Check the headline vs. the article body, verify the source domain, look for the original publisher, do a reverse image search, cross-reference with two independent outlets, and beware of emotional language designed to bypass scrutiny.",
        "read_time": "3 min read",
        "category": "Basics",
    },
    {
        "id": "ai-generated-images",
        "title": "How to recognize AI-generated images",
        "excerpt": "Hands, text, and lighting are the usual giveaways.",
        "body": "Look at hands and fingers (often warped), text/logos (usually garbled), reflections and shadows (frequently inconsistent), and skin (unnaturally smooth). New models fix some of this, so context and reverse image search still matter most.",
        "read_time": "4 min read",
        "category": "Image Forensics",
    },
    {
        "id": "recycled-context",
        "title": "The 'real image, wrong context' trap",
        "excerpt": "Most viral misinformation uses real images out of context.",
        "body": "A real photo from 2018 gets reshared as breaking news today. Always check when and where an image first appeared. Tools like Google Lens or TinEye help, but a careful description search often works too.",
        "read_time": "5 min read",
        "category": "Context",
    },
    {
        "id": "financial-scams",
        "title": "Financial misinformation & 'get rich' claims",
        "excerpt": "If it promises guaranteed returns, treat it as suspicious.",
        "body": "Legitimate investments never guarantee returns. Watch for urgency, celebrity endorsements you can't independently verify, and pressure to move money to a specific wallet or bank account.",
        "read_time": "4 min read",
        "category": "Scams",
    },
]


@api_router.get("/learning")
async def learning_list():
    return [{k: v for k, v in a.items() if k != "body"} for a in LEARNING_ARTICLES]


@api_router.get("/learning/{article_id}")
async def learning_item(article_id: str):
    for a in LEARNING_ARTICLES:
        if a["id"] == article_id:
            return a
    raise HTTPException(status_code=404, detail="Article not found")


@api_router.get("/")
async def root():
    return {"message": "TruthLens API", "status": "ok"}


# ---------- Startup ----------
@app.on_event("startup")
async def startup():
    await db.users.create_index("email", unique=True)
    await db.checks.create_index([("user_id", 1), ("created_at", -1)])
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@truthlens.io").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@1234")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": admin_email,
            "name": "Admin",
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded admin user {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )


@app.on_event("shutdown")
async def shutdown():
    client.close()


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
