import json

from openai import OpenAI

from app.core.config import settings
from app.schemas.chat import ChatMessage

client = OpenAI(api_key=settings.openai_api_key)


def generate_reply(system_prompt: str, history: list[ChatMessage], message: str) -> str:
    msgs = [{"role": "system", "content": system_prompt}]
    msgs += [m.model_dump() for m in history]
    msgs.append({"role": "user", "content": message})

    resp = client.chat.completions.create(
        model=settings.chat_model or settings.openai_model,
        messages=msgs,
        max_completion_tokens=settings.chat_max_tokens,
    )

    return resp.choices[0].message.content or ""


def generate_json(system_prompt: str, message: str) -> dict:
    resp = client.chat.completions.create(
        model=settings.openai_model,
        messages=[
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": message},
        ],
        response_format={"type": "json_object"},
        max_completion_tokens=settings.debrief_max_tokens,
    )
    return json.loads(resp.choices[0].message.content or "{}")


def embed(texts: list[str]) -> list[list[float]]:
    resp = client.embeddings.create(model=settings.embedding_model, input=texts)
    return [item.embedding for item in resp.data]
