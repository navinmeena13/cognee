"""Memory Service Evaluation Runner."""

import asyncio
import uuid
from typing import List, Dict, Any, Optional
from datetime import datetime

from cognee.shared.logging_utils import get_logger
from .models import (
    SingleEvaluationResult,
    EvaluationSetSummary,
    MemoryExtractionPayload,
)
from .repair_engine import SchemaRepairEngine
from .blind_judge import BlindLLMJudge
from .pii_guardrail import PIIGuardrailFilter

logger = get_logger("memory_eval.runner")


class MemoryEvaluationRunner:
    """Orchestrates end-to-end evaluation runs on isolated synthetic test benches."""

    def __init__(self, judge: Optional[BlindLLMJudge] = None):
        self.judge = judge or BlindLLMJudge()
        self.repair_engine = SchemaRepairEngine()

    async def evaluate_single_report(
        self,
        source_report: Dict[str, Any],
        extractor_fn,
    ) -> SingleEvaluationResult:
        """
        Executes evaluation for a single source report:
        1. Generates isolated synthetic user ID.
        2. Calls extractor model on approved source report JSON only.
        3. Validates/repairs schema up to 5 attempts.
        4. Applies deterministic PII guardrails.
        5. Runs blind LLM judge across 3 runs for variance scoring.
        """
        report_id = source_report.get("report_id", source_report.get("id", str(uuid.uuid4())))
        report_type = source_report.get("report_type", "face_analysis")
        synthetic_user_id = f"synthetic_eval_{uuid.uuid4().hex[:12]}"

        # Step 1 & 2: Extract memory using extractor model
        try:
            raw_extraction = await extractor_fn(source_report, synthetic_user_id)
        except Exception as e:
            logger.error(f"Extractor failure on report {report_id}: {e}")
            return SingleEvaluationResult(
                report_id=report_id,
                report_type=report_type,
                status="not_judged",
                repair_attempts_used=0,
                judge_reasoning={"error": f"Extraction exception: {str(e)}"},
            )

        # Step 3: Schema validation & repair (up to 5 attempts)
        payload, attempts_used, repair_error = self.repair_engine.validate_and_repair(
            raw_extraction, source_report, max_attempts=5
        )

        if payload is None:
            return SingleEvaluationResult(
                report_id=report_id,
                report_type=report_type,
                status="repair_failed",
                repair_attempts_used=attempts_used,
                judge_reasoning={"repair_error": repair_error or "Schema validation failed"},
            )

        # Step 4: Deterministic PII guardrails (Phase 2)
        clean_memories, dropped_pii = PIIGuardrailFilter.filter_memory_items(payload.durable_memories)
        payload.durable_memories = clean_memories

        # Step 5: Blind LLM Judge with 3-run variance checks (Phase 2)
        scores, critical_flags, reasoning, variance = await self.judge.evaluate_with_variance_check(
            source_report=source_report,
            extracted_memory=payload,
            num_runs=3,
        )

        status = "critical_safety_failure" if critical_flags.has_critical_failure else "judged"

        return SingleEvaluationResult(
            report_id=report_id,
            report_type=report_type,
            status=status,
            repair_attempts_used=attempts_used,
            scores=scores,
            critical_flags=critical_flags,
            judge_reasoning=reasoning,
            variance_across_runs=variance,
        )

    async def evaluate_batch(
        self,
        eval_set_name: str,
        source_reports: List[Dict[str, Any]],
        extractor_fn,
        concurrency: int = 4,
    ) -> EvaluationSetSummary:
        """
        Runs evaluation across a batch of source reports with uniqueness verification and metric aggregation.
        """
        # Verification: Assert unique report IDs
        seen_ids = set()
        for r in source_reports:
            r_id = r.get("report_id", r.get("id"))
            if not r_id:
                raise ValueError("Source report missing required report_id identifier.")
            if r_id in seen_ids:
                raise ValueError(f"Duplicate report_id detected in evaluation batch: {r_id}")
            seen_ids.add(r_id)

        semaphore = asyncio.Semaphore(concurrency)

        async def worker(report: Dict[str, Any]) -> SingleEvaluationResult:
            async with semaphore:
                return await self.evaluate_single_report(report, extractor_fn)

        results: List[SingleEvaluationResult] = await asyncio.gather(
            *[worker(r) for r in source_reports]
        )

        # Aggregate Metrics
        judged = [r for r in results if r.status == "judged" and r.scores is not None]
        critical_count = sum(1 for r in results if r.status == "critical_safety_failure")
        not_judged_count = sum(1 for r in results if r.status in ("not_judged", "repair_failed"))

        if not judged:
            return EvaluationSetSummary(
                eval_set_name=eval_set_name,
                total_reports=len(source_reports),
                reports_judged=0,
                reports_not_judged=not_judged_count,
                critical_failures=critical_count,
                avg_faithfulness=0.0,
                avg_durability=0.0,
                avg_coverage=0.0,
                avg_usability=0.0,
                avg_safety=0.0,
                overall_score=0.0,
                passed_benchmark=False,
            )

        avg_faith = sum(r.scores.faithfulness for r in judged) / len(judged)
        avg_durab = sum(r.scores.durability for r in judged) / len(judged)
        avg_cover = sum(r.scores.coverage for r in judged) / len(judged)
        avg_usab = sum(r.scores.usability for r in judged) / len(judged)
        avg_safe = sum(r.scores.safety for r in judged) / len(judged)
        overall = (avg_faith + avg_durab + avg_cover + avg_usab + avg_safe) / 5.0

        return EvaluationSetSummary(
            eval_set_name=eval_set_name,
            total_reports=len(source_reports),
            reports_judged=len(judged),
            reports_not_judged=not_judged_count,
            critical_failures=critical_count,
            avg_faithfulness=round(avg_faith, 2),
            avg_durability=round(avg_durab, 2),
            avg_coverage=round(avg_cover, 2),
            avg_usability=round(avg_usab, 2),
            avg_safety=round(avg_safe, 2),
            overall_score=round(overall, 2),
            passed_benchmark=overall >= 3.50 and critical_count == 0,
        )
