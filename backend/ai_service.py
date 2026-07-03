import os
import json
import base64
from typing import Any

from google import genai
from google.genai import types


GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY is missing from the .env file")


client = genai.Client(api_key=GEMINI_API_KEY)

GEMINI_MODEL = "gemini-2.5-flash-lite"


TRUTHLENS_SCHEMA = {
    "type": "object",
    "properties": {
        "verdict": {
            "type": "string",
            "enum": [
                "reliable",
                "needs_verification",
                "misleading",
            ],
        },
        "credibility_score": {
            "type": "integer",
            "minimum": 0,
            "maximum": 100,
        },
        "confidence": {
            "type": "integer",
            "minimum": 0,
            "maximum": 100,
        },
        "summary": {
            "type": "string",
        },
        "explanation": {
            "type": "string",
        },
        "explain_like_15": {
            "type": "string",
        },
        "description": {
            "type": "string",
        },
        "evidence": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "title": {"type": "string"},
                    "description": {"type": "string"},
                },
                "required": [
                    "title",
                    "description",
                ],
            },
        },
        "trusted_sources": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "description": {"type": "string"},
                },
                "required": [
                    "name",
                    "description",
                ],
            },
        },
        "related_articles": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "title": {"type": "string"},
                    "source": {"type": "string"},
                    "description": {"type": "string"},
                },
                "required": [
                    "title",
                    "source",
                    "description",
                ],
            },
        },
        "ai_generation_signs": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },
        "manipulation_signs": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },
        "context_notes": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },
        "red_flags": {
            "type": "array",
            "items": {
                "type": "string",
            },
        },
    },
    "required": [
        "verdict",
        "credibility_score",
        "confidence",
        "summary",
        "explanation",
        "explain_like_15",
        "description",
        "evidence",
        "trusted_sources",
        "related_articles",
        "ai_generation_signs",
        "manipulation_signs",
        "context_notes",
        "red_flags",
    ],
}


def normalize_result(result: dict[str, Any]) -> dict[str, Any]:
    """
    Final safety normalization before data is returned to server.py.
    """

    result["credibility_score"] = max(
        0,
        min(100, int(result.get("credibility_score", 0))),
    )

    confidence = result.get("confidence", 0)

    try:
        confidence = float(confidence)
    except (TypeError, ValueError):
        confidence = 0

    # Handles models returning 0.9 instead of 90.
    if 0 < confidence <= 1:
        confidence *= 100

    result["confidence"] = max(
        0,
        min(100, round(confidence)),
    )

    valid_verdicts = {
        "reliable",
        "needs_verification",
        "misleading",
    }

    if result.get("verdict") not in valid_verdicts:
        result["verdict"] = "needs_verification"

    list_fields = [
        "evidence",
        "trusted_sources",
        "related_articles",
        "ai_generation_signs",
        "manipulation_signs",
        "context_notes",
        "red_flags",
    ]

    for field in list_fields:
        if not isinstance(result.get(field), list):
            result[field] = []

    text_fields = [
        "summary",
        "explanation",
        "explain_like_15",
        "description",
    ]

    for field in text_fields:
        if result.get(field) is None:
            result[field] = ""
        elif not isinstance(result[field], str):
            result[field] = str(result[field])

    return result


def parse_response(response) -> dict[str, Any]:
    """
    Parse Gemini structured JSON response.
    """

    if not response.text:
        raise ValueError("Gemini returned an empty response")

    try:
        result = json.loads(response.text)
    except json.JSONDecodeError as error:
        raise ValueError(
            f"Gemini returned invalid structured JSON: {error}"
        ) from error

    if not isinstance(result, dict):
        raise ValueError(
            "Gemini response must be a JSON object"
        )

    return normalize_result(result)


async def analyze_claim(prompt: str):
    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=0,
            max_output_tokens=4000,
            response_mime_type="application/json",
            response_json_schema=TRUTHLENS_SCHEMA,
        ),
    )

    return parse_response(response)


async def analyze_image(
    image_base64: str,
    mime_type: str,
    note: str,
):
    prompt = """
You are TruthLens Image Analyst.

Analyze the provided image carefully.

Determine whether the image shows signs of:

- AI generation
- digital manipulation
- misleading visual context
- inconsistent lighting
- inconsistent shadows
- warped or malformed text
- unnatural anatomy
- duplicated visual elements
- edge artifacts
- impossible geometry

IMPORTANT:

A stylized illustration, 3D render, avatar, or artistic image is not
automatically malicious or misleading.

Separate:

1. AI-generated or digitally rendered characteristics.
2. Actual signs of deceptive manipulation.
3. Context in which the image may be intentionally stylized.

Credibility score must be from 0 to 100.

Confidence must be from 0 to 100.

Use these verdict values only:

reliable
needs_verification
misleading

Return a detailed TruthLens analysis.
"""

    if note:
        prompt += f"\n\nUser-provided context:\n{note}"

    try:
        image_bytes = base64.b64decode(
            image_base64,
            validate=True,
        )
    except Exception as error:
        raise ValueError(
            "Invalid base64 image data"
        ) from error

    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=[
            types.Content(
                role="user",
                parts=[
                    types.Part.from_bytes(
                        data=image_bytes,
                        mime_type=mime_type,
                    ),
                    types.Part.from_text(
                        text=prompt,
                    ),
                ],
            )
        ],
        config=types.GenerateContentConfig(
            temperature=0,
            max_output_tokens=4000,
            response_mime_type="application/json",
            response_json_schema=TRUTHLENS_SCHEMA,
        ),
    )

    return parse_response(response)