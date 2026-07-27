INSERT INTO readers (reader_id, reader_name, email, join_date)
VALUES
  (1, 'Reader A', 'a@gmail.com', '2024-01-22'),
  (2, 'Reader B', 'b@gmail.com', '2024-01-23'),
  (3, 'Reader C', 'c@gmail.com', '2024-01-24'),
  (4, 'Reader D', 'd@gmail.com', '2024-01-25'),
  (5, 'Reader E', 'e@gmail.com', '2024-01-26'),
  (6, 'Reader F', 'f@gmail.com', '2024-01-27'),
  (7, 'Does not read', 'uneducated@gmail.com', '2024-01-27');

INSERT INTO books (book_id, book_title, author, category, price, stock_quantity)
VALUES
  (1, 'Book A', 'Author A', 'Fiction', 12.0, 2),
  (2, 'Book B', 'Author A', 'Science', 13.0, 2),
  (3, 'Book C', 'Author B', 'Science', 14.0, 2),
  (4, 'Book D', 'Author B', 'Fiction', 15.0, 2),
  (5, 'Book F', 'Author A', 'History', 16.0, 2),
  (6, 'Book G', 'Author A', 'Fiction', 17.0, 2),
  (7, 'Book H', 'Author C', 'Science', 18.0, 2),
  (8, 'Book T', 'Author C', 'Fiction', 19.0, 2),
  (9, 'Book Y', 'Author C', 'Fiction', 20.0, 2),
  (10, 'Book U', 'Author D', 'Science', 21.0, 2),
  (11, 'Book O', 'Author D', 'History', 22.0, 2),
  (12, 'Book P', 'Author D', 'History', 23.0, 2),
  (13, 'Book L', 'Author D', 'Fiction', 24.0, 2);

INSERT INTO borrows (borrow_id, reader_id, book_id, borrow_date, return_date, status)
VALUES
  (1, 1, 2, '2024-06-13', '2024-07-13', 'Borrowed'),
  (2, 1, 3, '2024-08-13', '2024-09-13', 'Borrowed'),
  (3, 2, 4, '2024-07-14', '2024-08-14', 'Borrowed'),
  (4, 2, 5, '2024-07-15', '2024-08-15', 'Borrowed'),
  (5, 2, 6, '2024-03-16', '2024-04-16', 'Overdue'),
  (6, 2, 7, '2024-08-17', '2024-09-17', 'Overdue'),
  (7, 6, 1, '2024-06-18', '2024-07-18', 'Overdue'),
  (8, 1, 4, '2024-07-19', '2024-08-19', 'Borrowed'),
  (9, 2, 7, '2024-08-20', '2024-09-20', 'Borrowed'),
  (10, 1, 1, '2024-07-13', '2024-08-13', 'Borrowed'),
  (11, 1, 1, '2024-06-13', '2024-07-13', 'Borrowed'),
  (12, 3, 4, '2024-03-14', '2024-04-14', 'Borrowed'),
  (13, 4, 7, '2024-06-15', '2024-07-15', 'Returned'),
  (14, 1, 10, '2024-06-16', '2024-07-16', 'Returned'),
  (15, 1, 13, '2024-06-17', '2024-07-17', 'Borrowed'),
  (16, 6, 13, '2024-03-18', '2024-04-18', 'Borrowed');
