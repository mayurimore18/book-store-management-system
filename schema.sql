-- Online Book Store Management System - MySQL Schema
-- Run this file in MySQL Workbench or: mysql -u root -p < schema.sql

CREATE DATABASE IF NOT EXISTS book_store;
USE book_store;

-- Registered users (simple password storage for mini-project; use hashing in production)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL
);

-- Catalog
CREATE TABLE books (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  author VARCHAR(100) NOT NULL,
  price DECIMAL(10, 2) NOT NULL
);

-- Orders: book_details stores JSON string of cart line items
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  book_details TEXT NOT NULL,
  total_price DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_orders_user FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Sample books for demo (prices in INR)
INSERT INTO books (title, author, price) VALUES
  ('The Great Gatsby', 'F. Scott Fitzgerald', 299.00),
  ('1984', 'George Orwell', 249.00),
  ('To Kill a Mockingbird', 'Harper Lee', 349.00),
  ('Pride and Prejudice', 'Jane Austen', 199.00),
  ('The Hobbit', 'J.R.R. Tolkien', 449.00),
  ('Atomic Habits', 'James Clear', 499.00),
  ('Sapiens', 'Yuval Noah Harari', 599.00),
  ('The Alchemist', 'Paulo Coelho', 279.00);
