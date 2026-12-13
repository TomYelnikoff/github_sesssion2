import { useEffect, useState } from "react";

const covers = [
  { className: "cover-dune", label: "DUNE", detail: "A NOVEL" },
  { className: "cover-1984", label: "1984", detail: "GEORGE ORWELL" },
  { className: "cover-hobbit", label: "THE HOBBIT", detail: "J.R.R. TOLKIEN" },
  { className: "cover-default", label: "A GOOD BOOK", detail: "FOR LATER" },
];

function BookCover({ book, index }) {
  const cover = covers[index % covers.length];
  return (
    <div className={`book-cover ${cover.className}`} aria-hidden="true">
      <span className="cover-ornament">✳</span>
      <span className="cover-title">{cover.label}</span>
      <span className="cover-detail">{cover.detail}</span>
    </div>
  );
}

function App() {
  const [books, setBooks] = useState([]);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [titleError, setTitleError] = useState("");
  const [listError, setListError] = useState("");

  async function loadBooks() {
    setError("");
    try {
      const response = await fetch("/api/books");
      if (!response.ok) throw new Error("Could not load your reading list.");
      setBooks(await response.json());
    } catch (requestError) {
      setError(requestError.message || "Could not connect to Bookshelf.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadBooks();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setTitleError("");
    const titleBlank = !title.trim();
    const authorBlank = !author.trim();
    if (titleBlank || authorBlank) {
      if (titleBlank) setTitleError("Title required");
      if (authorBlank) setError("Author cannot be blank.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          author,
          rating: rating === "" ? null : Number(rating),
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not add this book.");
      setBooks((currentBooks) => [...currentBooks, result]);
      setTitle("");
      setAuthor("");
      setRating("");
    } catch (requestError) {
      setError(requestError.message || "Could not connect to Bookshelf.");
    } finally {
      setSaving(false);
    }
  }

  const readingCount = books.filter((book) => book.status === "To read").length;

  async function updateBook(book, changes) {
    setListError("");
    try {
      const response = await fetch(`/api/books/${book.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update this book.");
      setBooks((currentBooks) =>
        currentBooks.map((current) => (current.id === result.id ? result : current)),
      );
    } catch (requestError) {
      setListError(requestError.message || "Could not connect to Bookshelf.");
    }
  }

  return (
    <div className="page-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Bookshelf home">
          <span className="brand-mark" aria-hidden="true">B</span>
          <span>Bookshelf</span>
        </a>
        <span className="topbar-note">YOUR PERSONAL READING LIST</span>
      </header>

      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> A LITTLE SPACE FOR BIG STORIES</p>
            <h1>Your next great<br />read is <em>waiting.</em></h1>
            <p className="hero-description">
              A home for the books you mean to read.<br className="desktop-break" />
              Keep your list close, and your next story closer.
            </p>
            <a className="browse-link" href="#your-books">
              Explore your shelf <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="sun-disc" />
            <div className="book-stack stack-back" />
            <div className="book-stack stack-middle" />
            <div className="book-stack stack-front" />
            <div className="plant-stem plant-one" />
            <div className="plant-stem plant-two" />
            <span className="art-caption">a world between<br />the covers</span>
          </div>
        </section>

        <section className="shelf-section" id="your-books">
          <div className="section-heading">
            <div>
              <p className="eyebrow section-eyebrow">THE COLLECTION</p>
              <h2>Your bookshelf<span className="heading-period">.</span></h2>
            </div>
            <div className="book-count">
              <span className="count-number">{String(books.length).padStart(2, "0")}</span>
              <span className="count-label">BOOKS<br />ON YOUR LIST</span>
            </div>
          </div>

          <div className="shelf-layout">
            <div className="book-list" aria-live="polite">
              {listError && <p className="form-error" role="alert">{listError}</p>}
              {loading ? (
                <p className="list-message">Opening your bookshelf…</p>
              ) : books.length ? (
                books.map((book, index) => (
                  <article className="book-row" key={book.id}>
                    <BookCover book={book} index={index} />
                    <div className="book-info">
                      <h3>{book.title}</h3>
                      <p className="book-author">by {book.author}</p>
                      <span className="mobile-status">{book.status}</span>
                      <div className="row-actions">
                        <button
                          type="button"
                          className="row-button"
                          onClick={() =>
                            updateBook(book, {
                              status: book.status === "Read" ? "To read" : "Read",
                            })
                          }
                        >
                          {book.status === "Read" ? "Mark as to read" : "Mark as read"}
                        </button>
                        <select
                          className="row-rating"
                          aria-label={`Rating for ${book.title}`}
                          value={book.rating ?? ""}
                          onChange={(event) =>
                            updateBook(book, {
                              rating: event.target.value === "" ? null : Number(event.target.value),
                            })
                          }
                        >
                          <option value="">Unrated</option>
                          {[1, 2, 3, 4, 5].map((value) => (
                            <option key={value} value={value}>{value} / 5</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="book-status">
                      <span className="status-dot" />
                      {book.status}
                    </div>
                    <div
                      className="book-rating"
                      aria-label={book.rating ? `Rated ${book.rating} out of 5` : "Unrated"}
                    >
                      <span className="rating-stars" aria-hidden="true">
                        {"★".repeat(book.rating ?? 0)}{"☆".repeat(5 - (book.rating ?? 0))}
                      </span>
                      <span>{book.rating ? `${book.rating} / 5` : "Unrated"}</span>
                    </div>
                  </article>
                ))
              ) : (
                <p className="list-message">Your shelf is ready for its first story.</p>
              )}
            </div>

            <aside className="add-card">
              <div className="add-card-top">
                <span className="add-icon" aria-hidden="true">＋</span>
                <span className="add-kicker">GROW YOUR SHELF</span>
              </div>
              <h3>Add a book</h3>
              <p className="add-description">Found something good? Save it here for later.</p>
              <form onSubmit={handleSubmit}>
                <label htmlFor="book-title">
                  BOOK TITLE
                  {titleError && (
                    <span className="field-error" id="title-error" role="alert">
                      {titleError}
                    </span>
                  )}
                </label>
                <input
                  id="book-title"
                  name="title"
                  value={title}
                  aria-invalid={titleError ? "true" : undefined}
                  aria-describedby={titleError ? "title-error" : undefined}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    setTitleError("");
                  }}
                  placeholder="e.g. The Midnight Library"
                  maxLength={200}
                  required
                />
                <label htmlFor="book-author">AUTHOR</label>
                <input
                  id="book-author"
                  name="author"
                  value={author}
                  onChange={(event) => setAuthor(event.target.value)}
                  placeholder="e.g. Matt Haig"
                  maxLength={200}
                  required
                />
                <label htmlFor="book-rating">
                  RATING <span className="optional">(OPTIONAL)</span>
                </label>
                <select
                  id="book-rating"
                  name="rating"
                  value={rating}
                  onChange={(event) => setRating(event.target.value)}
                >
                  <option value="">Unrated</option>
                  {[1, 2, 3, 4, 5].map((value) => (
                    <option key={value} value={value}>
                      {"★".repeat(value)} {value} / 5
                    </option>
                  ))}
                </select>
                {error && <p className="form-error" role="alert">{error}</p>}
                <button className="submit-button" type="submit" disabled={saving}>
                  {saving ? "Adding…" : "Add to my list"}
                  <span aria-hidden="true">↗</span>
                </button>
              </form>
            </aside>
          </div>

          <div className="shelf-rule" aria-hidden="true"><span /></div>
          <div className="shelf-footer">
            <span>EVERY GOOD STORY STARTS SOMEWHERE.</span>
            <span>{readingCount} {readingCount === 1 ? "BOOK" : "BOOKS"} TO READ</span>
          </div>
        </section>
      </main>

      <footer className="footer">
        <span>Made for the love of reading.</span>
        <span className="footer-mark">B.</span>
      </footer>
    </div>
  );
}

export default App;
