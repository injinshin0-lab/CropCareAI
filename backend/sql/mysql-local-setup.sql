CREATE DATABASE IF NOT EXISTS cropcare
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'cropcare_user'@'localhost' IDENTIFIED BY '1234';
GRANT ALL PRIVILEGES ON cropcare.* TO 'cropcare_user'@'localhost';
FLUSH PRIVILEGES;
