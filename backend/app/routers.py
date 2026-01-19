from fastapi import APIRouter

from app.routes import analysis, stats

router = APIRouter()

router.include_router(analysis.router, tags=["Analysis"])
router.include_router(stats.router, tags=["Dashboard Stats"])
