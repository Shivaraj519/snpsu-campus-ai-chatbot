"""
PDF processing module for parsing college brochures, handbooks, and examination circulars.
"""

import os
from typing import List, Dict, Any
from pypdf import PdfReader

def extract_text_from_pdf(file_path: str) -> List[Dict[str, Any]]:
    """
    Extracts text from a PDF file page by page, returning chunks with page metadata.
    """
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"PDF file not found: {file_path}")
        
    reader = PdfReader(file_path)
    extracted_chunks = []
    
    total_pages = len(reader.pages)
    
    for page_idx, page in enumerate(reader.pages):
        page_text = page.extract_text() or ""
        page_text = page_text.strip()
        
        if not page_text:
            continue
            
        # If page is long, break it into manageable chunks
        paragraphs = [p.strip() for p in page_text.split("\n\n") if len(p.strip()) > 30]
        
        if not paragraphs:
            paragraphs = [page_text]
            
        current_chunk = ""
        chunk_sub_idx = 1
        
        for para in paragraphs:
            if len(current_chunk) + len(para) < 1200:
                current_chunk += ("\n" if current_chunk else "") + para
            else:
                if current_chunk:
                    extracted_chunks.append({
                        "content": current_chunk,
                        "page": page_idx + 1,
                        "total_pages": total_pages,
                        "chunk_id": f"p{page_idx + 1}_c{chunk_sub_idx}"
                    })
                    chunk_sub_idx += 1
                current_chunk = para
                
        if current_chunk:
            extracted_chunks.append({
                "content": current_chunk,
                "page": page_idx + 1,
                "total_pages": total_pages,
                "chunk_id": f"p{page_idx + 1}_c{chunk_sub_idx}"
            })
            
    return extracted_chunks
