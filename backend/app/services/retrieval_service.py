from typing import List, Dict, Any, Optional
from backend.app.services.embedding_service import embedding_service
from backend.app.schemas.models import CitationItem

class RetrievalService:
    """
    Orchestrates semantic retrieval, metadata-filtered queries,
    and formats evidence passages with page citations.
    """

    def __init__(self):
        self.embedding_service = embedding_service

    def retrieve_evidence(
        self,
        query: str,
        top_k: int = 5,
        document_ids: Optional[List[str]] = None
    ) -> List[CitationItem]:
        raw_results = self.embedding_service.search(
            query=query,
            top_k=top_k,
            document_ids=document_ids
        )

        citations: List[CitationItem] = []
        for r in raw_results:
            citations.append(CitationItem(
                chunk_id=r["chunk_id"],
                document_id=r["document_id"],
                document_name=r["document_name"],
                page_number=r["page_number"],
                text_excerpt=r["text_excerpt"],
                retrieval_score=r["retrieval_score"]
            ))

        return citations

    def format_prompt_context(self, citations: List[CitationItem]) -> str:
        if not citations:
            return "No relevant context found in uploaded legal documents."

        context_blocks = []
        for i, c in enumerate(citations, 1):
            context_blocks.append(
                f"[Source Passage {i} | Document: {c.document_name} | Page: {c.page_number} | Relevance: {c.retrieval_score:.2f}]\n"
                f"{c.text_excerpt}"
            )
        return "\n\n---\n\n".join(context_blocks)

retrieval_service = RetrievalService()
