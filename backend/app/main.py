import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .database import engine, Base
from .api.routes import router as project_router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
    handlers=[
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# Initialize database tables automatically as a safety net if Prisma hasn't pushed them
try:
    logger.info("Initializing database tables...")
    Base.metadata.create_all(bind=engine)
    logger.info("Database tables initialized successfully.")
except Exception as e:
    logger.error(f"Error initializing database tables: {str(e)}")

app = FastAPI(
    title="ChronicleAI - Automated Multi-Modal Content Pipeline API",
    description="FastAPI backend that orchestrates background content generation using Gemini API.",
    version="1.0.0"
)

# CORS configuration
# Next.js defaults to localhost:3000, so we allow CORS requests
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routes
app.include_router(project_router)

@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "ChronicleAI API",
        "version": "1.0.0"
    }
