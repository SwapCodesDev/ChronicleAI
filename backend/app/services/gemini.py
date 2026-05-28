import json
import httpx
import logging
from typing import Dict, Any
from ..config import settings
from ..schemas import GeminiPipelineOutput

logger = logging.getLogger(__name__)

async def generate_multimodal_content(text: str) -> GeminiPipelineOutput:
    """
    Calls the Gemini API using the raw httpx client to generate structured
    storyboard scenes and video timeline items from a long-form text input.
    """
    prompt = f"""You are a professional multi-modal storyboarder and creative video director.
Your task is to take the following long-form text (such as a light novel chapter, a script, or a blog post) and automatically generate structured, serialized multi-media content: a Storyboard Script and a detailed Video Timeline.

Input Text:
\"\"\"{text}\"\"\"

You MUST analyze the input text and produce a valid JSON object matching the exact structure below.

JSON Schema:
{{
  "scenes": [
    {{
      "scene_number": 1,
      "description": "Detailed description of what is happening in this scene, the physical location, mood, and atmosphere.",
      "visual_cue": "Visual framing/composition (e.g. 'Close-up on character eyes', 'Wide establishing shot of the castle', 'Slow horizontal pan').",
      "character_actions": "Actions, gestures, and expressions of characters present in this scene.",
      "image_prompt": "A highly detailed art prompt suitable for AI image generators (e.g. Midjourney). Describe the visual style, lighting (e.g. volumetric lighting, golden hour), composition, subjects, and rich color palette. Avoid buzzwords; use descriptive artistic elements."
    }}
  ],
  "timeline_items": [
    {{
      "timestamp_start": 0.0,
      "timestamp_end": 6.5,
      "voiceover_text": "The spoken voiceover or narration script for this exact duration of the video.",
      "visual_description": "A description of what is visible on the screen during this narration snippet.",
      "image_prompt": "A dedicated, detailed image prompt that matches this timeline segment's voiceover."
    }}
  ]
}}

Guidelines:
1. Break down the text logically into chronological scenes (at least 3-6 scenes, depending on text length).
2. The video timeline items must start at 0.0 seconds, flow chronologically, and end when the story ends. Pacing should be natural (around 4-10 seconds per item depending on the length of the voiceover_text).
3. The JSON output must be perfectly valid. Do not wrap it in markdown code blocks unless forced, but using 'responseMimeType': 'application/json' in generationConfig will ensure clean JSON output.
"""

    headers = {
        "Content-Type": "application/json",
        "X-goog-api-key": settings.GEMINI_API_KEY
    }

    # Request payload for Gemini API
    payload = {
        "contents": [
            {
                "parts": [
                    {
                        "text": prompt
                    }
                ]
            }
        ],
        "generationConfig": {
            "responseMimeType": "application/json",
            "temperature": 0.2
        }
    }

    async with httpx.AsyncClient(timeout=60.0) as client:
        try:
            logger.info("Calling Gemini API...")
            response = await client.post(
                settings.GEMINI_API_URL,
                headers=headers,
                json=payload
            )
            response.raise_for_status()
            
            data = response.json()
            
            # Extract text response from Gemini's response structure
            try:
                raw_text = data["candidates"][0]["content"]["parts"][0]["text"]
            except (KeyError, IndexError) as e:
                logger.error(f"Failed to parse Gemini response structure: {data}")
                raise ValueError("Unexpected response structure from Gemini API") from e

            # Parse the JSON string
            parsed_json = json.loads(raw_text.strip())
            
            # Validate output using Pydantic
            pipeline_output = GeminiPipelineOutput(**parsed_json)
            return pipeline_output

        except httpx.HTTPStatusError as e:
            logger.error(f"Gemini API returned status code {e.response.status_code}: {e.response.text}")
            raise ValueError(f"Gemini API request failed: {e.response.text}") from e
        except json.JSONDecodeError as e:
            logger.error(f"Failed to decode JSON from Gemini output. Raw text: {raw_text}")
            raise ValueError("Gemini returned invalid JSON content") from e
        except Exception as e:
            logger.error(f"Error in Gemini service: {str(e)}")
            raise e
