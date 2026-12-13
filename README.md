# Bookshelf

A local reading list with a React/Vite frontend and a Flask, SQLAlchemy, and SQLite API.

## Run locally

From the project root, install the dependencies once:

```powershell
python -m venv backend\.venv
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
Set-Location frontend
npm install
```

In one terminal, start the API:

```powershell
Set-Location backend
.\.venv\Scripts\python.exe app.py
```

In another terminal, start the website:

```powershell
Set-Location frontend
npm run dev
```

Open http://127.0.0.1:5173. Books are stored in `backend/bookshelf.db`; the three starter books are added only when they are not already present.

## Test

```powershell
Set-Location backend
.\.venv\Scripts\python.exe -m unittest -v
Set-Location ..\frontend
npm test
npm run build
```