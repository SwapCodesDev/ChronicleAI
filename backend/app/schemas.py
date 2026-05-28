from pydantic import BaseModel, ConfigDict
from uuid import UUID
from datetime import datetime
from typing import List, Optional

# --- Storyboard Scene Schemas ---
class StoryboardSceneBase(BaseModel):
    scene_number: int
    description: str
    visual_cue: str
    character_actions: str
    image_prompt: str

class StoryboardSceneCreate(StoryboardSceneBase):
    pass

class StoryboardSceneResponse(StoryboardSceneBase):
    id: UUID
    project_id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Video Timeline Item Schemas ---
class VideoTimelineItemBase(BaseModel):
    timestamp_start: float
    timestamp_end: float
    voiceover_text: str
    visual_description: str
    image_prompt: str

class VideoTimelineItemCreate(VideoTimelineItemBase):
    pass

class VideoTimelineItemResponse(VideoTimelineItemBase):
    id: UUID
    project_id: UUID
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# --- Project Schemas ---
class ProjectBase(BaseModel):
    title: str
    original_text: str

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    status: str
    error_message: Optional[str] = None

class ProjectResponse(ProjectBase):
    id: UUID
    status: str
    error_message: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    
    # Optional relationships to avoid circular imports / excessive payloads
    scenes: Optional[List[StoryboardSceneResponse]] = None
    timeline_items: Optional[List[VideoTimelineItemResponse]] = None

    model_config = ConfigDict(from_attributes=True)


# --- Gemini API Payload Parsers (Structured Outputs) ---
class GeminiStoryboardScene(BaseModel):
    scene_number: int
    description: str
    visual_cue: str
    character_actions: str
    image_prompt: str

class GeminiVideoTimelineItem(BaseModel):
    timestamp_start: float
    timestamp_end: float
    voiceover_text: str
    visual_description: str
    image_prompt: str

class GeminiPipelineOutput(BaseModel):
    scenes: List[GeminiStoryboardScene]
    timeline_items: List[GeminiVideoTimelineItem]
