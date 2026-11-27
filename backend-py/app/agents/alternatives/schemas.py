from typing import Optional

from pydantic import BaseModel
from app.schemas import ScannedData

class AlternativesRequest(BaseModel):
    data: ScannedData


class Macros(BaseModel):
    """Per 100 g, the same basis the app's barcode scan uses."""
    calories: float
    protein_g: float
    carbs_g: float
    sugar_g: float
    fat_g: float


class Alternative(BaseModel):
    name: str
    # Open Food Facts tags, e.g. "en:sodas" / "en:colas"
    category: Optional[str] = None
    subcategory: Optional[str] = None
    macros: Macros
    reason: str


class AlternativesResponse(BaseModel):
    alternatives: list[Alternative]
