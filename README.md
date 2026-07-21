# DocuChat — RAG-Based Document Chat System

A full-stack Retrieval-Augmented Generation (RAG) application that lets you upload PDFs and ask questions about them in natural language, with cited, page-level answers.

## Features

- Upload PDF documents and chat with them in natural language
- Answers are grounded in your documents with citations pointing to the exact source page
- Local vector search using ChromaDB — no external vector DB needed
- Runs on Llama 3.2 for generation
- FastAPI backend, React frontend

## Tech Stack

**Backend:** FastAPI, LangChain, ChromaDB, Llama 3.2
**Frontend:** React

## Architecture

```
React frontend  →  FastAPI backend   →  LangChain (chunking + retrieval)
                                     →  ChromaDB (vector store)
                                     →  Llama 3.2 (answer generation)
```

Uploaded PDFs are parsed and split into chunks, embedded, and stored in ChromaDB. On each query, the most relevant chunks are retrieved and passed to Llama 3.2 along with the question, producing an answer with citations back to the source page.

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- Ollama (or another Llama 3.2 runtime) running locally

### Backend Setup

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend Setup

```bash
cd frontend
npm install
npm start
```

The frontend runs on `http://localhost:3000` and connects to the backend on `http://localhost:8000` by default.

## Usage

1. Start the backend and frontend servers
2. Open the app in your browser
3. Upload a PDF
4. Ask questions about the document in the chat interface
5. Each answer includes a citation to the page it was drawn from

## License

MIT
