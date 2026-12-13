from pathlib import Path

from flask import Flask, jsonify, request
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import URL, func

db = SQLAlchemy()

STARTER_BOOKS = (
    ("Dune", "Frank Herbert"),
    ("1984", "George Orwell"),
    ("The Hobbit", "J. R. R. Tolkien"),
)


STATUSES = ("To read", "Read")
RATING_ERROR = "Rating must be a whole number from 1 to 5."


def valid_rating(rating):
    return rating is None or (
        isinstance(rating, int) and not isinstance(rating, bool) and 1 <= rating <= 5
    )


class Book(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    author = db.Column(db.String(200), nullable=False)
    status = db.Column(db.String(30), nullable=False, default="To read")
    rating = db.Column(db.Integer, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "author": self.author,
            "status": self.status,
            "rating": self.rating,
        }


def create_app(test_config=None):
    app = Flask(__name__)
    database_path = Path(__file__).with_name("bookshelf.db")
    app.config["SQLALCHEMY_DATABASE_URI"] = URL.create(
        "sqlite", database=str(database_path)
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    if test_config:
        app.config.update(test_config)
    db.init_app(app)

    @app.get("/api/books")
    def list_books():
        books = db.session.execute(
            db.select(Book).order_by(Book.id)
        ).scalars()
        return jsonify([book.to_dict() for book in books])

    @app.post("/api/books")
    def add_book():
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return jsonify({"error": "Send a JSON object with title and author."}), 400

        title = payload.get("title", "")
        author = payload.get("author", "")
        title = title.strip() if isinstance(title, str) else ""
        author = author.strip() if isinstance(author, str) else ""
        if not title or not author:
            return jsonify({"error": "Title and author are required."}), 400

        rating = payload.get("rating")
        if not valid_rating(rating):
            return jsonify({"error": RATING_ERROR}), 400
        if len(title) > 200 or len(author) > 200:
            return jsonify({"error": "Title and author must be 200 characters or fewer."}), 400

        existing = db.session.execute(
            db.select(Book).where(
                func.lower(Book.title) == title.lower(),
                func.lower(Book.author) == author.lower(),
            )
        ).scalar_one_or_none()
        if existing:
            return jsonify({"error": "That book is already on your shelf."}), 409

        book = Book(title=title, author=author, rating=rating)
        db.session.add(book)
        db.session.commit()
        return jsonify(book.to_dict()), 201

    @app.patch("/api/books/<int:book_id>")
    def update_book(book_id):
        book = db.session.get(Book, book_id)
        if book is None:
            return jsonify({"error": "Book not found."}), 404

        payload = request.get_json(silent=True)
        if not isinstance(payload, dict) or not ({"status", "rating"} & payload.keys()):
            return jsonify({"error": "Send a status and/or rating."}), 400

        if "status" in payload and payload["status"] not in STATUSES:
            return jsonify({"error": "Status must be 'To read' or 'Read'."}), 400
        if "rating" in payload and not valid_rating(payload["rating"]):
            return jsonify({"error": RATING_ERROR}), 400

        if "status" in payload:
            book.status = payload["status"]
        if "rating" in payload:
            book.rating = payload["rating"]
        db.session.commit()
        return jsonify(book.to_dict())

    return app


def seed_books(app):
    with app.app_context():
        db.create_all()
        for title, author in STARTER_BOOKS:
            existing = db.session.execute(
                db.select(Book).where(
                    func.lower(Book.title) == title.lower(),
                    func.lower(Book.author) == author.lower(),
                )
            ).scalar_one_or_none()
            if existing is None:
                db.session.add(Book(title=title, author=author))
        db.session.commit()


app = create_app()


if __name__ == "__main__":
    seed_books(app)
    app.run(host="127.0.0.1", port=5002, debug=False)
