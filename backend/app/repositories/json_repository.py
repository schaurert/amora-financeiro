import json
import os
import tempfile
from pathlib import Path
from threading import RLock
from typing import Callable, Generic, TypeVar

from pydantic import BaseModel, ValidationError

Record = TypeVar("Record", bound=BaseModel)


class JsonRepository(Generic[Record]):
    def __init__(self, path: Path, model: type[Record]) -> None:
        self.path = path
        self.model = model
        self._lock = RLock()

    def list(self) -> list[Record]:
        with self._lock:
            return self._read_unlocked()

    def write_all(self, records: list[Record]) -> None:
        with self._lock:
            self._write_unlocked(records)

    def get(self, record_id: str) -> Record | None:
        with self._lock:
            return next(
                (
                    record
                    for record in self._read_unlocked()
                    if getattr(record, "id") == record_id
                ),
                None,
            )

    def create(self, record: Record) -> Record:
        with self._lock:
            records = self._read_unlocked()
            if any(getattr(item, "id") == getattr(record, "id") for item in records):
                raise ValueError(f"Já existe um registro com id {getattr(record, 'id')}.")
            records.append(record)
            self._write_unlocked(records)
        return record

    def update(self, record_id: str, transform: Callable[[Record], Record]) -> Record | None:
        with self._lock:
            records = self._read_unlocked()
            for index, record in enumerate(records):
                if getattr(record, "id") == record_id:
                    updated = transform(record)
                    records[index] = updated
                    self._write_unlocked(records)
                    return updated
        return None

    def _read_unlocked(self) -> list[Record]:
        try:
            payload = json.loads(self.path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as error:
            raise RuntimeError(f"O arquivo de dados {self.path} contém JSON inválido.") from error

        if not isinstance(payload, list):
            raise RuntimeError(f"O arquivo de dados {self.path} deve conter uma lista JSON.")

        try:
            return [self.model.model_validate(item) for item in payload]
        except ValidationError as error:
            raise RuntimeError(f"O arquivo de dados {self.path} contém registros inválidos.") from error

    def _write_unlocked(self, records: list[Record]) -> None:
        serialized = [record.model_dump(mode="json") for record in records]
        temporary_path: Path | None = None
        try:
            with tempfile.NamedTemporaryFile(
                mode="w",
                encoding="utf-8",
                dir=self.path.parent,
                prefix=f".{self.path.name}.",
                suffix=".tmp",
                delete=False,
            ) as temporary_file:
                temporary_path = Path(temporary_file.name)
                json.dump(serialized, temporary_file, ensure_ascii=False, indent=2)
                temporary_file.write("\n")
                temporary_file.flush()
                os.fsync(temporary_file.fileno())
            os.replace(temporary_path, self.path)
        except OSError:
            if temporary_path is not None and temporary_path.exists():
                temporary_path.unlink()
            raise
