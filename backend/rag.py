import os
import uuid
import json
from pathlib import Path

import fitz  # PyMuPDF
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_chroma import Chroma
from langchain_ollama import ChatOllama
from langchain_community.embeddings import SentenceTransformerEmbeddings
from langchain.schema import Document
from langchain.prompts import PromptTemplate
from dotenv import load_dotenv

load_dotenv()

CHROMA_DIR = "./chroma_db"
META_FILE = "./doc_metadata.json"

# Embeddings: fully local, no API needed
embeddings = SentenceTransformerEmbeddings(model_name="all-MiniLM-L6-v2")

# LLM: fully local via Ollama, no API needed
llm = ChatOllama(model="llama3.2", temperature=0)


# --- Metadata helpers -------------------------------------------------------

def _load_meta() -> dict:
    if Path(META_FILE).exists():
        with open(META_FILE) as f:
            return json.load(f)
    return {}


def _save_meta(meta: dict):
    with open(META_FILE, "w") as f:
        json.dump(meta, f, indent=2)


# --- Ingest -----------------------------------------------------------------

def ingest_document(pdf_bytes: bytes, filename: str) -> dict:
    """Parse PDF -> chunk -> embed -> store in Chroma. Returns doc_id + chunk count."""

    doc_id = str(uuid.uuid4())[:8]

    # 1. Extract text from PDF using PyMuPDF
    pdf = fitz.open(stream=pdf_bytes, filetype="pdf")
    pages_text = []
    for page_num, page in enumerate(pdf):
        text = page.get_text("text")
        if text.strip():
            pages_text.append({"text": text, "page": page_num + 1})
    pdf.close()

    if not pages_text:
        raise ValueError("No extractable text found in the PDF.")

    # 2. Chunk the text
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=800,
        chunk_overlap=100,
        separators=["\n\n", "\n", ".", " "],
    )

    documents = []
    for page_info in pages_text:
        chunks = splitter.split_text(page_info["text"])
        for i, chunk in enumerate(chunks):
            documents.append(
                Document(
                    page_content=chunk,
                    metadata={
                        "doc_id": doc_id,
                        "filename": filename,
                        "page": page_info["page"],
                        "chunk_index": i,
                    },
                )
            )

    # 3. Embed and store
    vectorstore = Chroma(
        collection_name=f"doc_{doc_id}",
        embedding_function=embeddings,
        persist_directory=CHROMA_DIR,
    )
    vectorstore.add_documents(documents)

    # 4. Save metadata
    meta = _load_meta()
    meta[doc_id] = {"filename": filename, "chunks": len(documents)}
    _save_meta(meta)

    return {"doc_id": doc_id, "filename": filename, "chunks": len(documents)}


# --- List / Delete ----------------------------------------------------------

def get_uploaded_docs() -> list:
    meta = _load_meta()
    return [{"doc_id": k, **v} for k, v in meta.items()]


def delete_document(doc_id: str) -> bool:
    meta = _load_meta()
    if doc_id not in meta:
        return False

    try:
        import chromadb
        client = chromadb.PersistentClient(path=CHROMA_DIR)
        client.delete_collection(f"doc_{doc_id}")
    except Exception:
        pass

    del meta[doc_id]
    _save_meta(meta)
    return True


# --- Query ------------------------------------------------------------------

RAG_PROMPT = PromptTemplate.from_template("""
You are a precise document assistant. Answer the user's question using ONLY the context below.
If the answer is not in the context, say "I couldn't find that in the document."

Always end your answer with a "Sources:" section listing the page numbers you used.

Context:
{context}

Question: {question}

Answer:""")


def query_document(question: str, doc_id: str) -> dict:
    """Retrieve relevant chunks and generate a cited answer."""

    meta = _load_meta()
    if doc_id not in meta:
        raise ValueError(f"Document {doc_id} not found.")

    # 1. Load the specific collection
    vectorstore = Chroma(
        collection_name=f"doc_{doc_id}",
        embedding_function=embeddings,
        persist_directory=CHROMA_DIR,
    )

    # 2. Retrieve top-k relevant chunks
    retriever = vectorstore.as_retriever(search_kwargs={"k": 5})
    docs = retriever.invoke(question)

    if not docs:
        return {
            "answer": "I couldn't find relevant information in the document.",
            "sources": [],
        }

    # 3. Build context string with page labels
    context_parts = []
    source_pages = sorted(set(d.metadata.get("page", "?") for d in docs))

    for doc in docs:
        page = doc.metadata.get("page", "?")
        context_parts.append(f"[Page {page}]\n{doc.page_content}")

    context = "\n\n---\n\n".join(context_parts)

    # 4. Generate answer
    prompt = RAG_PROMPT.format(context=context, question=question)
    response = llm.invoke(prompt)
    answer = response.content

    # 5. Build source snippets for the frontend to highlight
    sources = [
        {
            "page": d.metadata.get("page", "?"),
            "snippet": d.page_content[:200] + "...",
        }
        for d in docs
    ]

    return {
        "answer": answer,
        "sources": sources,
        "pages_referenced": source_pages,
    }
