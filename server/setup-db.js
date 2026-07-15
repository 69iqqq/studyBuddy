const { Client } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

async function setup() {
  const client = new Client({
    connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL
  });

  try {
    await client.connect();
    console.log('Connected to Neon database!');
    
    await client.query('CREATE EXTENSION IF NOT EXISTS vector;');
    console.log('pgvector extension created or already exists.');
    
    // As per neonctl instruction, verify connection with SELECT 1
    const res = await client.query('SELECT 1 as val');
    console.log('Verification query successful:', res.rows[0]);
  } catch (err) {
    console.error('Error:', err);
  } finally {
    await client.end();
  }
}

setup();
