-- Run this in MySQL Workbench only if you already created the database with USD sample prices
-- and want to switch those rows to INR without recreating the database.

USE book_store;

UPDATE books SET price = 299.00 WHERE title = 'The Great Gatsby';
UPDATE books SET price = 249.00 WHERE title = '1984';
UPDATE books SET price = 349.00 WHERE title = 'To Kill a Mockingbird';
UPDATE books SET price = 199.00 WHERE title = 'Pride and Prejudice';
UPDATE books SET price = 449.00 WHERE title = 'The Hobbit';
UPDATE books SET price = 499.00 WHERE title = 'Atomic Habits';
UPDATE books SET price = 599.00 WHERE title = 'Sapiens';
UPDATE books SET price = 279.00 WHERE title = 'The Alchemist';
