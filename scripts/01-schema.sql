create database library_management;

CREATE TABLE readers (
  reader_id SERIAL PRIMARY KEY,
  reader_name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE,
  join_date DATE DEFAULT CURRENT_DATE
);

CREATE TABLE books (
  book_id SERIAL PRIMARY KEY,
  book_title VARCHAR(150) NOT NULL,
  author VARCHAR(100),
  category VARCHAR(50),
  price DECIMAL(10, 2),
  stock_quantity INT DEFAULT 0,

  CONSTRAINT valid_book_price CHECK (price > 0)
);

CREATE TABLE borrows (
  borrow_id SERIAL PRIMARY KEY,
  reader_id INT,
  book_id INT,
  borrow_date DATE NOT NULL,
  return_date DATE,
  status VARCHAR(20) DEFAULT 'Borrowed',

  CONSTRAINT valid_book_price CHECK (status = 'Borrowed' or status = 'Returned' or status = 'Overdue'),
  CONSTRAINT fk_reader_id FOREIGN KEY (reader_id) REFERENCES readers(reader_id),
  CONSTRAINT fk_book_id FOREIGN KEY (book_id) REFERENCES books(book_id)
);
