const sqlite3 = require('sqlite3').verbose();

const db = new sqlite3.Database('./database.sqlite');

console.log('Checking database...');

// Check users table
db.all('SELECT id, name, email, is_active FROM users', (err, rows) => {
  if (err) {
    console.error('Error:', err);
  } else {
    console.log('Users in database:');
    console.table(rows);
  }
  
  db.close();
});
