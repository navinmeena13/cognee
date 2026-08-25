"""Schema validation and multi-attempt LLM repair engine."""

import json
from typing import Dict, Any, Tuple, Optional
from cognee.shared.logging_utils import get_logger
from .models import MemoryExtractionPayload

logger = get_logger("memory_eval.repair_engine")

MAX_REPAIR_ATTEMPTS = 5


class SchemaRepairEngine:
    """Validates extraction against schema and repairs malformed payloads up to 5 attempts."""

    @staticmethod
    def validate_and_repair(
        raw_output: Any,
        source_report: Dict[str, Any],
        max_attempts: int = MAX_REPAIR_ATTEMPTS,
    ) -> Tuple[Optional[MemoryExtractionPayload], int, Optional[str]]:
        """
        Validates the extracted memory object against the strict Pydantic schema.
        Returns: (parsed_payload, attempts_used, error_log)
        """
        attempts = 0
        last_error = None
        current_data = raw_output

        while attempts < max_attempts:
            attempts += 1
            try:
                # 1. Parse JSON if string
                if isinstance(current_data, str):
                    clean_str = current_data.strip()
                    if clean_str.startswith("```json"):
                        clean_str = clean_str[7:]
                    if clean_str.endswith("```"):
                        clean_str = clean_str[:-3]
                    current_data = json.loads(clean_str.strip())

                # 2. Validate against strict MemoryExtractionPayload schema
                payload = MemoryExtractionPayload.model_validate(current_data)
                return payload, attempts, None

            except Exception as e:
                last_error = str(e)
                logger.warning(
                    f"Schema validation failed on attempt {attempts}/{max_attempts}: {last_error}"
                )
                # Apply structural self-repair heuristics on dict if keys are slightly mismatched
                if isinstance(current_data, dict):
                    current_data = SchemaRepairEngine._apply_heuristic_repairs(current_data, source_report)

        logger.error(f"All {max_attempts} repair attempts exhausted. Observation marked as not_judged.")
        return None, attempts, last_error

    @staticmethod
    def _apply_heuristic_repairs(data: Dict[str, Any], source_report: Dict[str, Any]) -> Dict[str, Any]:
        """Auto-corrects missing or aliased fields before retrying validation."""
        repaired = dict(data)
        
        # Ensure user_id
        if "user_id" not in repaired or not repaired["user_id"]:
            repaired["user_id"] = source_report.get("user_id", "synthetic_eval_user")

        # Ensure source_report_id
        if "source_report_id" not in repaired or not repaired["source_report_id"]:
            repaired["source_report_id"] = source_report.get("report_id", source_report.get("id", "report_001"))

        # Normalize report_type
        if "report_type" not in repaired:
            if "face" in str(source_report).lower():
                repaired["report_type"] = "face_analysis"
            elif "hair" in str(source_report).lower():
                repaired["report_type"] = "hair_analysis"
            else:
                repaired["report_type"] = "conversation_chat"

        # Ensure durable_memories list exists
        if "durable_memories" not in repaired or not isinstance(repaired["durable_memories"], list):
            repaired["durable_memories"] = []

        # Ensure clinical_notes_summary
        if "clinical_notes_summary" not in repaired:
            repaired["clinical_notes_summary"] = "Clinical observations extracted from report."

        return repaired
