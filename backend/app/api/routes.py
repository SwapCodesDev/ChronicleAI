from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks, status
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List
from uuid import UUID
import logging

from ..database import get_db
from .. import models, schemas
from ..services.gemini import generate_multimodal_content

router = APIRouter(prefix="/api/projects", tags=["projects"])
logger = logging.getLogger(__name__)

async def run_pipeline_task(project_id: UUID, db_session_factory):
    """
    Background worker task to call Gemini and save results into Supabase.
    """
    # Create a fresh database session for the background thread
    db: Session = db_session_factory()
    try:
        # 1. Fetch project and update status to PROCESSING
        project = db.query(models.Project).filter(models.Project.id == project_id).first()
        if not project:
            logger.error(f"Project {project_id} not found in background task")
            return
        
        project.status = "PROCESSING"
        db.commit()

        # 2. Call Gemini service
        logger.info(f"Generating content for project: {project.title}")
        content_output = await generate_multimodal_content(project.original_text)

        # 3. Create Storyboard scenes
        for scene_data in content_output.scenes:
            db_scene = models.StoryboardScene(
                project_id=project_id,
                scene_number=scene_data.scene_number,
                description=scene_data.description,
                visual_cue=scene_data.visual_cue,
                character_actions=scene_data.character_actions,
                image_prompt=scene_data.image_prompt
            )
            db.add(db_scene)

        # 4. Create Video timeline items
        for timeline_data in content_output.timeline_items:
            db_timeline = models.VideoTimelineItem(
                project_id=project_id,
                timestamp_start=timeline_data.timestamp_start,
                timestamp_end=timeline_data.timestamp_end,
                voiceover_text=timeline_data.voiceover_text,
                visual_description=timeline_data.visual_description,
                image_prompt=timeline_data.image_prompt
            )
            db.add(db_timeline)

        # 5. Complete project status
        project.status = "COMPLETED"
        db.commit()
        logger.info(f"Pipeline finished successfully for project: {project_id}")

    except Exception as e:
        logger.exception(f"Error in pipeline task for project: {project_id}")
        db.rollback()
        # Fetch project again and update to FAILED
        project = db.query(models.Project).filter(models.Project.id == project_id).first()
        if project:
            project.status = "FAILED"
            project.error_message = str(e)
            db.commit()
    finally:
        db.close()


@router.post("", response_model=schemas.ProjectResponse, status_code=status.HTTP_201_CREATED)
async def create_project(
    project_in: schemas.ProjectCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """
    Creates a new project, saves it to the database with PENDING status, 
    and triggers a background generation task.
    """
    db_project = models.Project(
        title=project_in.title,
        original_text=project_in.original_text,
        status="PENDING"
    )
    db.add(db_project)
    db.commit()
    db.refresh(db_project)

    # Defer background session factory invocation to background task
    from ..database import SessionLocal
    background_tasks.add_task(run_pipeline_task, db_project.id, SessionLocal)

    return db_project


@router.get("", response_model=List[schemas.ProjectResponse])
def list_projects(db: Session = Depends(get_db)):
    """
    Lists all projects, ordered by creation date descending.
    """
    return db.query(models.Project).order_by(desc(models.Project.created_at)).all()


@router.get("/{project_id}", response_model=schemas.ProjectResponse)
def get_project(project_id: UUID, db: Session = Depends(get_db)):
    """
    Retrieves a specific project along with its storyboard scenes and video timeline items.
    """
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    
    # Eager load/fetch relationship elements and sort them manually or let SQLAlchemy sort
    # (Since we have relationships, we sort storyboard scenes by scene_number and timeline by timestamp_start)
    project.scenes = sorted(project.scenes, key=lambda s: s.scene_number)
    project.timeline_items = sorted(project.timeline_items, key=lambda t: t.timestamp_start)
    
    return project


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(project_id: UUID, db: Session = Depends(get_db)):
    """
    Deletes a project and its related data (Cascade delete).
    """
    project = db.query(models.Project).filter(models.Project.id == project_id).first()
    if not project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found"
        )
    db.delete(project)
    db.commit()
    return
