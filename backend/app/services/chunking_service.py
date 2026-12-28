import re
from typing import List, Dict, Any

class ChunkingService:
    """
    Splits document pages into semantically cohesive overlapping chunks
    while preserving page numbers, character offsets, and token approximations.
    """

    @staticmethod
    def chunk_pages(
        pages: List[Dict[str, Any]], 
        chunk_size: int = 800, 
        chunk_overlap: int = 150
    ) -> List[Dict[str, Any]]:
        chunks: List[Dict[str, Any]] = []
        chunk_idx = 0

        for page in pages:
            page_num = page["page_number"]
            page_text = page["text"]

            if not page_text or len(page_text.strip()) == 0:
                continue

            # First attempt paragraph splitting
            paragraphs = re.split(r'\n\s*\n', page_text)
            current_chunk = ""
            current_start = 0

            for para in paragraphs:
                para = para.strip()
                if not para:
                    continue

                if len(current_chunk) + len(para) + 1 <= chunk_size:
                    if current_chunk:
                        current_chunk += "\n\n" + para
                    else:
                        current_chunk = para
                else:
                    # If single paragraph exceeds chunk size, split by sentences or fixed window
                    if not current_chunk:
                        # Large paragraph
                        sub_chunks = ChunkingService._split_large_text(para, chunk_size, chunk_overlap)
                        for sc in sub_chunks:
                            char_start = page_text.find(sc[:50], current_start)
                            if char_start == -1: char_start = current_start
                            char_end = char_start + len(sc)
                            chunks.append({
                                "chunk_index": chunk_idx,
                                "page_number": page_num,
                                "text": sc,
                                "token_count": len(sc.split()),
                                "char_start": char_start,
                                "char_end": char_end
                            })
                            chunk_idx += 1
                            current_start = max(0, char_end - chunk_overlap)
                    else:
                        char_start = page_text.find(current_chunk[:50], current_start)
                        if char_start == -1: char_start = current_start
                        char_end = char_start + len(current_chunk)
                        chunks.append({
                            "chunk_index": chunk_idx,
                            "page_number": page_num,
                            "text": current_chunk,
                            "token_count": len(current_chunk.split()),
                            "char_start": char_start,
                            "char_end": char_end
                        })
                        chunk_idx += 1
                        
                        # Retain overlap from end of current chunk
                        overlap_text = current_chunk[-chunk_overlap:] if len(current_chunk) > chunk_overlap else ""
                        current_chunk = (overlap_text + "\n\n" + para).strip()
                        current_start = max(0, char_end - chunk_overlap)

            if current_chunk:
                char_start = page_text.find(current_chunk[:50], current_start)
                if char_start == -1: char_start = current_start
                char_end = char_start + len(current_chunk)
                chunks.append({
                    "chunk_index": chunk_idx,
                    "page_number": page_num,
                    "text": current_chunk,
                    "token_count": len(current_chunk.split()),
                    "char_start": char_start,
                    "char_end": char_end
                })
                chunk_idx += 1

        return chunks

    @staticmethod
    def _split_large_text(text: str, chunk_size: int, overlap: int) -> List[str]:
        step = max(1, chunk_size - overlap)
        chunks = []
        for i in range(0, len(text), step):
            piece = text[i:i + chunk_size].strip()
            if piece:
                chunks.append(piece)
        return chunks
