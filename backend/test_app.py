import unittest

from app import Book, create_app, db, seed_books


class BookshelfApiTests(unittest.TestCase):
    def setUp(self):
        self.app = create_app(
            {"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite://"}
        )
        seed_books(self.app)
        self.client = self.app.test_client()

    def tearDown(self):
        with self.app.app_context():
            db.session.remove()
            db.drop_all()

    def test_seed_is_idempotent_and_starter_books_have_no_rating(self):
        seed_books(self.app)

        response = self.client.get("/api/books")
        books = response.get_json()

        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            [(book["title"], book["author"]) for book in books],
            [
                ("Dune", "Frank Herbert"),
                ("1984", "George Orwell"),
                ("The Hobbit", "J. R. R. Tolkien"),
            ],
        )
        self.assertTrue(all(book["status"] == "To read" for book in books))
        self.assertTrue(all(book["rating"] is None for book in books))

    def test_add_book_persists_and_rejects_duplicate(self):
        response = self.client.post(
            "/api/books",
            json={"title": "The Left Hand of Darkness", "author": "Ursula K. Le Guin"},
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.get_json()["status"], "To read")
        self.assertIsNone(response.get_json()["rating"])
        self.assertEqual(
            self.client.post(
                "/api/books",
                json={
                    "title": "the left hand of darkness",
                    "author": "URSULA K. LE GUIN",
                },
            ).status_code,
            409,
        )
        with self.app.app_context():
            self.assertEqual(db.session.scalar(db.select(db.func.count()).select_from(Book)), 4)

    def test_add_book_requires_title_and_author(self):
        response = self.client.post("/api/books", json={"title": "Untitled"})

        self.assertEqual(response.status_code, 400)


    def test_rating_is_optional_whole_number_from_1_to_5(self):
        rated = self.client.post(
            "/api/books", json={"title": "Emma", "author": "Jane Austen", "rating": 4}
        )
        self.assertEqual(rated.status_code, 201)
        self.assertEqual(rated.get_json()["rating"], 4)

        for index, bad_rating in enumerate([0, 6, 3.5, "4", True]):
            response = self.client.post(
                "/api/books",
                json={"title": f"Bad {index}", "author": "Someone", "rating": bad_rating},
            )
            self.assertEqual(response.status_code, 400, bad_rating)

    def test_whitespace_only_title_is_blank(self):
        response = self.client.post(
            "/api/books", json={"title": "   ", "author": "Someone"}
        )

        self.assertEqual(response.status_code, 400)


    def test_patch_updates_status_and_rating_and_persists(self):
        response = self.client.patch("/api/books/1", json={"status": "Read", "rating": 4})
        self.assertEqual(response.status_code, 200)

        book = self.client.get("/api/books").get_json()[0]
        self.assertEqual((book["status"], book["rating"]), ("Read", 4))

        self.client.patch("/api/books/1", json={"status": "To read", "rating": None})
        book = self.client.get("/api/books").get_json()[0]
        self.assertEqual((book["status"], book["rating"]), ("To read", None))

    def test_patch_rejects_invalid_values_and_unknown_book(self):
        for body in ({"rating": 6}, {"rating": 2.5}, {"status": "Done"}, {}):
            self.assertEqual(
                self.client.patch("/api/books/1", json=body).status_code, 400, body
            )
        self.assertEqual(
            self.client.patch("/api/books/999", json={"status": "Read"}).status_code, 404
        )
        book = self.client.get("/api/books").get_json()[0]
        self.assertEqual((book["status"], book["rating"]), ("To read", None))


if __name__ == "__main__":
    unittest.main()
