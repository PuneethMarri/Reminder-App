from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Helper function to convert ObjectId to string
def task_helper(task) -> dict:
    return {
        "id": str(task["_id"]),
        "title": task["title"],
        "description": task.get("description", ""),
        "datetime": task["datetime"],
        "recurring": task["recurring"],
        "completed": task.get("completed", False),
        "enabled": task.get("enabled", True),
        "created_at": task.get("created_at", datetime.utcnow().isoformat())
    }

# Define Models
class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    datetime: str  # ISO format datetime string
    recurring: str  # "none", "daily", "weekly", "monthly"
    completed: bool = False
    enabled: bool = True

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    datetime: Optional[str] = None
    recurring: Optional[str] = None
    completed: Optional[bool] = None
    enabled: Optional[bool] = None

class Task(BaseModel):
    id: str
    title: str
    description: str
    datetime: str
    recurring: str
    completed: bool
    enabled: bool
    created_at: str

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Task Scheduler API"}

# Create a new task
@api_router.post("/tasks", response_model=Task)
async def create_task(task: TaskCreate):
    task_dict = task.dict()
    task_dict["created_at"] = datetime.utcnow().isoformat()
    
    result = await db.tasks.insert_one(task_dict)
    created_task = await db.tasks.find_one({"_id": result.inserted_id})
    
    return task_helper(created_task)

# Get all tasks
@api_router.get("/tasks", response_model=List[Task])
async def get_tasks():
    tasks = await db.tasks.find().sort("datetime", 1).to_list(1000)
    return [task_helper(task) for task in tasks]

# Get a single task
@api_router.get("/tasks/{task_id}", response_model=Task)
async def get_task(task_id: str):
    try:
        task = await db.tasks.find_one({"_id": ObjectId(task_id)})
        if task:
            return task_helper(task)
        raise HTTPException(status_code=404, detail="Task not found")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Update a task
@api_router.put("/tasks/{task_id}", response_model=Task)
async def update_task(task_id: str, task_update: TaskUpdate):
    try:
        update_data = {k: v for k, v in task_update.dict().items() if v is not None}
        
        if update_data:
            await db.tasks.update_one(
                {"_id": ObjectId(task_id)},
                {"$set": update_data}
            )
        
        updated_task = await db.tasks.find_one({"_id": ObjectId(task_id)})
        if updated_task:
            return task_helper(updated_task)
        raise HTTPException(status_code=404, detail="Task not found")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Delete a task
@api_router.delete("/tasks/{task_id}")
async def delete_task(task_id: str):
    try:
        result = await db.tasks.delete_one({"_id": ObjectId(task_id)})
        if result.deleted_count == 1:
            return {"message": "Task deleted successfully"}
        raise HTTPException(status_code=404, detail="Task not found")
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Toggle task completion
@api_router.patch("/tasks/{task_id}/toggle-complete")
async def toggle_complete(task_id: str):
    try:
        task = await db.tasks.find_one({"_id": ObjectId(task_id)})
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        
        new_completed = not task.get("completed", False)
        await db.tasks.update_one(
            {"_id": ObjectId(task_id)},
            {"$set": {"completed": new_completed}}
        )
        
        updated_task = await db.tasks.find_one({"_id": ObjectId(task_id)})
        return task_helper(updated_task)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Toggle task enabled/disabled
@api_router.patch("/tasks/{task_id}/toggle-enabled")
async def toggle_enabled(task_id: str):
    try:
        task = await db.tasks.find_one({"_id": ObjectId(task_id)})
        if not task:
            raise HTTPException(status_code=404, detail="Task not found")
        
        new_enabled = not task.get("enabled", True)
        await db.tasks.update_one(
            {"_id": ObjectId(task_id)},
            {"$set": {"enabled": new_enabled}}
        )
        
        updated_task = await db.tasks.find_one({"_id": ObjectId(task_id)})
        return task_helper(updated_task)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
