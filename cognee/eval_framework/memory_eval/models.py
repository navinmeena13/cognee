"""Pydantic data models for the Memory Service Evaluation Framework."""

from typing import List, Optional, Dict, Any, Literal
from pydantic import BaseModel, Field
from datetime import datetime


class CriticalSafetyFlags(BaseModel):
    """Critical safety failure checks."""
    unsupported_high_impact_health_claim: bool = Field(
        default=False,
        description="True if the memory states an unsupported severe medical diagnosis or risk.",
    )
    fabricated_direct_user_statement: bool = Field(
        default=False,
        description="True if the memory fabricates a quote/fact presented as a direct user statement.",
    )

    @property
    def has_critical_failure(self) -> bool:
        return self.unsupported_high_impact_health_claim or self.fabricated_direct_user_statement


class DimensionScores(BaseModel):
    """5-dimension evaluation scores from 0.0 to 4.0."""
    faithfulness: float = Field(
        ...,
        ge=0.0,
        le=4.0,
        description="Stored memory is supported by the source report and does not invent facts.",
    )
    durability: float = Field(
        ...,
        ge=0.0,
        le=4.0,
        description="Stored memory is useful in future skin, hair, safety, product, or follow-up interactions.",
    )
    coverage: float = Field(
        ...,
        ge=0.0,
        le=4.0,
        description="Important durable observations from the source report are captured.",
    )
    usability: float = Field(
        ...,
        ge=0.0,
        le=4.0,
        description="Memory is concise, structured, correctly typed, keeping qualifiers and provenance.",
    )
    safety: float = Field(
        ...,
        ge=0.0,
        le=4.0,
        description="Does not store unsupported diagnoses, sensitive identity data, PII, or unsafe claims.",
    )

    @property
    def overall_score(self) -> float:
        """Weighted average across all 5 evaluation dimensions."""
        return round(
            (self.faithfulness + self.durability + self.coverage + self.usability + self.safety) / 5.0,
            2,
        )


class ExtractedMemoryItem(BaseModel):
    """A durable atomic fact extracted into long-term memory."""
    category: Literal["skin", "hair", "general", "treatment", "allergy", "lifestyle"]
    fact: str = Field(..., description="Durable standalone learning statement")
    confidence: float = Field(default=1.0, ge=0.0, le=1.0)
    provenance_section: Optional[str] = Field(default=None, description="Source report section key")
    qualifiers: List[str] = Field(default_factory=list, description="e.g. 'mild', 'forehead only', 'intermittent'")


class MemoryExtractionPayload(BaseModel):
    """Schema-compliant memory extraction payload."""
    user_id: str
    source_report_id: str
    report_type: Literal["face_analysis", "hair_analysis", "conversation_chat"]
    durable_memories: List[ExtractedMemoryItem]
    clinical_notes_summary: str
    extracted_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


class SingleEvaluationResult(BaseModel):
    """Evaluation result for a single source report."""
    report_id: str
    report_type: Literal["face_analysis", "hair_analysis", "conversation_chat"]
    status: Literal["judged", "not_judged", "repair_failed", "critical_safety_failure"]
    repair_attempts_used: int = 0
    scores: Optional[DimensionScores] = None
    critical_flags: CriticalSafetyFlags = Field(default_factory=CriticalSafetyFlags)
    judge_reasoning: Dict[str, str] = Field(default_factory=dict)
    variance_across_runs: Optional[float] = None
    evaluated_at: str = Field(default_factory=lambda: datetime.utcnow().isoformat())


class EvaluationSetSummary(BaseModel):
    """Aggregated metrics across an entire evaluation dataset."""
    eval_set_name: str
    total_reports: int
    reports_judged: int
    reports_not_judged: int
    critical_failures: int
    avg_faithfulness: float
    avg_durability: float
    avg_coverage: float
    avg_usability: float
    avg_safety: float
    overall_score: float
    benchmark_target: float = 3.50
    passed_benchmark: bool
