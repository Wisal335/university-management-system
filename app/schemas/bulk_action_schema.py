from pydantic import BaseModel
from typing import List


class UserBulkAction(BaseModel):
    user_ids: List[int]


class TranscriptBulkApprove(BaseModel):
    transcript_ids: List[int]
