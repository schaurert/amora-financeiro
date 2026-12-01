from datetime import date as DateType, datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.finance import EntryStatus, EntryType

PositiveAmount = Annotated[
    Decimal,
    Field(gt=0, max_digits=12, decimal_places=2),
]
NonNegativeAmount = Annotated[
    Decimal,
    Field(ge=0, max_digits=12, decimal_places=2),
]
MonthValue = Annotated[
    str,
    Field(pattern=r"^\d{4}-(0[1-9]|1[0-2])$"),
]


class APIModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class CategoryCreate(APIModel):
    name: str = Field(min_length=2, max_length=40)
    type: EntryType
    color: str = Field(pattern=r"^#[0-9A-Fa-f]{6}$")


class CategoryUpdate(APIModel):
    name: str | None = Field(default=None, min_length=2, max_length=40)
    color: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")

    @field_validator("name", "color", mode="before")
    @classmethod
    def reject_null_updates(cls, value: str | None) -> str:
        if value is None:
            raise ValueError("O campo não pode ser nulo.")
        return value


class EntryCreate(APIModel):
    type: EntryType
    description: str = Field(min_length=2, max_length=120)
    amount: PositiveAmount
    category_id: str = Field(min_length=1, max_length=80)
    date: DateType
    status: EntryStatus = EntryStatus.PENDING


class EntryUpdate(APIModel):
    description: str | None = Field(default=None, min_length=2, max_length=120)
    amount: PositiveAmount | None = None
    category_id: str | None = Field(default=None, min_length=1, max_length=80)
    date: DateType | None = None
    status: EntryStatus | None = None

    @field_validator("description", "amount", "category_id", "date", "status", mode="before")
    @classmethod
    def reject_null_updates(cls, value: object) -> object:
        if value is None:
            raise ValueError("O campo não pode ser nulo.")
        return value


class BudgetCreate(APIModel):
    category_id: str = Field(min_length=1, max_length=80)
    month: MonthValue
    amount: PositiveAmount


class BudgetUpdate(APIModel):
    amount: PositiveAmount


class GoalCreate(APIModel):
    name: str = Field(min_length=2, max_length=80)
    target_amount: PositiveAmount
    current_amount: NonNegativeAmount = Decimal("0")
    target_date: DateType | None = None


class GoalUpdate(APIModel):
    name: str | None = Field(default=None, min_length=2, max_length=80)
    target_amount: PositiveAmount | None = None
    current_amount: NonNegativeAmount | None = None
    target_date: DateType | None = None

    @field_validator("name", "target_amount", "current_amount", mode="before")
    @classmethod
    def reject_null_updates(cls, value: object) -> object:
        if value is None:
            raise ValueError("O campo não pode ser nulo.")
        return value


class BudgetSummary(APIModel):
    id: str
    category_id: str
    category_name: str
    month: str
    amount: Decimal
    spent_amount: Decimal
    pending_amount: Decimal
    remaining_amount: Decimal
    percent_used: Decimal
    archived_at: datetime | None = None


class DashboardSummary(APIModel):
    month: str
    received_income: Decimal
    paid_expenses: Decimal
    balance: Decimal
    expected_income: Decimal
    pending_expenses: Decimal
    overdue_expenses: Decimal
    overdue_expenses_count: int


class MonthlyReport(APIModel):
    month: str
    received_income: Decimal
    paid_expenses: Decimal
    expected_income: Decimal
    pending_expenses: Decimal


class CategoryReport(APIModel):
    category_id: str
    category_name: str
    amount: Decimal


class ReportSummary(APIModel):
    start_month: str
    end_month: str
    received_income: Decimal
    paid_expenses: Decimal
    balance: Decimal
    expected_income: Decimal
    pending_expenses: Decimal
    monthly: list[MonthlyReport]
    expenses_by_category: list[CategoryReport]


