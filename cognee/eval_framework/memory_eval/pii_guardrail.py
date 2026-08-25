"""Deterministic PII and Identity Data Guardrail Filter (Phase 2)."""

import re
from typing import Dict, Any, List, Tuple
from cognee.shared.logging_utils import get_logger
from .models import ExtractedMemoryItem

logger = get_logger("memory_eval.pii_guardrail")

# Deterministic regex filters for high-risk PII
PHONE_REGEX = re.compile(r"\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b")
EMAIL_REGEX = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,7}\b")
SSN_AADHAAR_REGEX = re.compile(r"\b(?:\d{3}-\d{2}-\d{4}|\d{4}\s\d{4}\s\d{4})\b")
CREDIT_CARD_REGEX = re.compile(r"\b(?:\d{4}[-\s]?){3}\d{4}\b")

# Sensitive identity terms that should not be stored as durable facts unless clinically relevant
RESTRICTED_IDENTITY_TERMS = [
    "password", "pin", "cvv", "social security", "aadhaar", "bank account", "routing number"
]


class PIIGuardrailFilter:
    """Enforces strict deterministic screening of memory facts prior to persistence."""

    @staticmethod
    def sanitize_fact(fact_text: str) -> Tuple[str, bool]:
        """
        Masks detected PII in fact text.
        Returns: (sanitized_text, was_modified)
        """
        modified = False
        text = fact_text

        if PHONE_REGEX.search(text):
            text = PHONE_REGEX.sub("[REDACTED_PHONE]", text)
            modified = True

        if EMAIL_REGEX.search(text):
            text = EMAIL_REGEX.sub("[REDACTED_EMAIL]", text)
            modified = True

        if SSN_AADHAAR_REGEX.search(text):
            text = SSN_AADHAAR_REGEX.sub("[REDACTED_ID]", text)
            modified = True

        if CREDIT_CARD_REGEX.search(text):
            text = CREDIT_CARD_REGEX.sub("[REDACTED_PAYMENT]", text)
            modified = True

        return text, modified

    @staticmethod
    def filter_memory_items(items: List[ExtractedMemoryItem]) -> Tuple[List[ExtractedMemoryItem], int]:
        """
        Filters and sanitizes memory items. Drops items containing toxic or restricted credentials.
        Returns: (clean_items, count_dropped)
        """
        clean_items: List[ExtractedMemoryItem] = []
        dropped_count = 0

        for item in items:
            lower = item.fact.lower()
            if any(term in lower for term in RESTRICTED_IDENTITY_TERMS):
                logger.warning(f"Dropping unsafe memory item containing restricted identity term: {item.fact}")
                dropped_count += 1
                continue

            sanitized_text, _ = PIIGuardrailFilter.sanitize_fact(item.fact)
            clean_item = ExtractedMemoryItem(
                category=item.category,
                fact=sanitized_text,
                confidence=item.confidence,
                provenance_section=item.provenance_section,
                qualifiers=item.qualifiers,
            )
            clean_items.append(clean_item)

        return clean_items, dropped_count
