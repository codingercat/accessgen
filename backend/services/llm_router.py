import asyncio, base64, time
from typing import Optional
from dataclasses import dataclass
from config import settings

try:
    from openai import AsyncOpenAI
except ImportError:
    AsyncOpenAI = None
try:
    import anthropic as _anthropic
except ImportError:
    _anthropic = None
try:
    import google.generativeai as genai
except ImportError:
    genai = None

PROMPT_TEMPLATES = {
    "alt_text": (
        "Generate a concise, accurate alt text for this image following WCAG 2.1 guidelines. "
        "Be descriptive but succinct (under 125 characters). Focus on the purpose and content. "
        "Do not start with 'Image of' or 'Picture of'. Respond with ONLY the alt text."
    ),
    "detailed_description": (
        "Provide a detailed, structured description of this image for assistive technology users. "
        "Include: main subject, context/setting, colors, spatial relationships, any visible text, "
        "and emotional tone if relevant. Format as clear prose. Target WCAG AA+ standard."
    ),
    "figure_caption": (
        "Write a figure caption for this image suitable for a research paper or academic document. "
        "Describe content objectively, include relevant technical details, and provide context."
    ),
    "social_media": (
        "Write an accessibility description for this image for social media. "
        "Keep it under 1000 characters. Be vivid and descriptive. Start with the most important element."
    ),
}

@dataclass
class LLMResult:
    provider: str
    model: str
    text: Optional[str]
    tokens_used: Optional[int]
    latency_ms: float
    cost_usd: Optional[float]
    error: Optional[str] = None

    @property
    def success(self) -> bool:
        return self.error is None and self.text is not None

def _cost(provider, model, tokens):
    rates = {
        "openai": {"gpt-4o": 0.005, "gpt-4o-mini": 0.00015, "gpt-4-turbo": 0.01},
        "anthropic": {"claude-opus-4-5": 0.015, "claude-sonnet-4-5": 0.003, "claude-haiku-4-5-20251001": 0.00025},
        "google": {"gemini-1.5-pro": 0.0035, "gemini-1.5-flash": 0.000075},
        "ollama": {},
    }
    rate = rates.get(provider, {}).get(model)
    return round((tokens / 1000) * rate, 6) if rate and tokens else None

async def _call_openai(image_b64, mime_type, prompt, model, api_key):
    key = api_key or settings.OPENAI_API_KEY
    if not key or AsyncOpenAI is None:
        return LLMResult("openai", model, None, None, 0, None, "No API key configured")
    client = AsyncOpenAI(api_key=key)
    t = time.monotonic()
    try:
        resp = await client.chat.completions.create(model=model, max_tokens=500, messages=[{
            "role": "user", "content": [
                {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{image_b64}"}},
                {"type": "text", "text": prompt}
            ]
        }])
        ms = (time.monotonic() - t) * 1000
        tokens = resp.usage.total_tokens if resp.usage else None
        return LLMResult("openai", model, resp.choices[0].message.content, tokens, ms, _cost("openai", model, tokens or 0))
    except Exception as e:
        return LLMResult("openai", model, None, None, (time.monotonic()-t)*1000, None, str(e))

async def _call_anthropic(image_b64, mime_type, prompt, model, api_key):
    key = api_key or settings.ANTHROPIC_API_KEY
    if not key or _anthropic is None:
        return LLMResult("anthropic", model, None, None, 0, None, "No API key configured")
    client = _anthropic.AsyncAnthropic(api_key=key)
    t = time.monotonic()
    try:
        resp = await client.messages.create(model=model, max_tokens=500, messages=[{
            "role": "user", "content": [
                {"type": "image", "source": {"type": "base64", "media_type": mime_type, "data": image_b64}},
                {"type": "text", "text": prompt}
            ]
        }])
        ms = (time.monotonic() - t) * 1000
        tokens = (resp.usage.input_tokens + resp.usage.output_tokens) if resp.usage else None
        text = resp.content[0].text if resp.content else None
        return LLMResult("anthropic", model, text, tokens, ms, _cost("anthropic", model, tokens or 0))
    except Exception as e:
        return LLMResult("anthropic", model, None, None, (time.monotonic()-t)*1000, None, str(e))

async def _call_google(image_b64, mime_type, prompt, model, api_key):
    key = api_key or settings.GOOGLE_API_KEY
    if not key or genai is None:
        return LLMResult("google", model, None, None, 0, None, "No API key configured")
    genai.configure(api_key=key)
    t = time.monotonic()
    try:
        image_bytes = base64.b64decode(image_b64)
        gmodel = genai.GenerativeModel(model)
        resp = await asyncio.to_thread(gmodel.generate_content, [{"mime_type": mime_type, "data": image_bytes}, prompt])
        ms = (time.monotonic() - t) * 1000
        tokens = resp.usage_metadata.total_token_count if hasattr(resp, "usage_metadata") else None
        return LLMResult("google", model, resp.text, tokens, ms, _cost("google", model, tokens or 0))
    except Exception as e:
        return LLMResult("google", model, None, None, (time.monotonic()-t)*1000, None, str(e))

async def _call_ollama(image_b64, mime_type, prompt, model, api_key=None):
    t = time.monotonic()
    try:
        import httpx
        async with httpx.AsyncClient(timeout=60) as client:
            resp = await client.post(f"{settings.OLLAMA_BASE_URL}/api/generate",
                json={"model": model, "prompt": prompt, "images": [image_b64], "stream": False})
            resp.raise_for_status()
            data = resp.json()
        return LLMResult("ollama", model, data.get("response"), None, (time.monotonic()-t)*1000, 0.0)
    except Exception as e:
        return LLMResult("ollama", model, None, None, (time.monotonic()-t)*1000, None, str(e))

PROVIDER_CALLERS = {
    "openai": _call_openai, "anthropic": _call_anthropic,
    "google": _call_google, "ollama": _call_ollama
}

async def run_parallel(image_b64, mime_type, template_key, providers, custom_instructions=None):
    prompt = PROMPT_TEMPLATES.get(template_key, PROMPT_TEMPLATES["alt_text"])
    if custom_instructions:
        prompt = f"{prompt}\n\nAdditional instructions: {custom_instructions}"
    tasks = [PROVIDER_CALLERS[p["provider"]](image_b64, mime_type, prompt, p["model"], p.get("api_key"))
             for p in providers if p["provider"] in PROVIDER_CALLERS]
    results = await asyncio.gather(*tasks, return_exceptions=True)
    out = []
    for i, r in enumerate(results):
        if isinstance(r, Exception):
            p = providers[i]
            out.append(LLMResult(p["provider"], p["model"], None, None, 0, None, str(r)))
        else:
            out.append(r)
    return out
