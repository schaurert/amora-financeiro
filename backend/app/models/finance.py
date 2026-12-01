from datetime import date, datetime
from decimal import Decimal
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class EntryType(str, Enum):
    INCOME = "income"
    EXPENSE = "expense"


class EntryStatus(str, Enum):
    SETTLED = "settled"
    PENDING = "pending"


class CategoryRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    type: EntryType
    color: str
    created_at: datetime
    archived_at: datetime | None = None


class EntryRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    type: EntryType
    description: str
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    category_id: str
    date: date
    status: EntryStatus
    created_at: datetime
    updated_at: datetime
    archived_at: datetime | None = None


class BudgetRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    category_id: str
    month: str
    amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    created_at: datetime
    updated_at: datetime
    archived_at: datetime | None = None


class GoalRecord(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: str
    name: str
    target_amount: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    current_amount: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    target_date: date | None = None
    created_at: datetime
    updated_at: datetime
    archived_at: datetime | None = None
