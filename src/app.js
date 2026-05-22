const express = require('express');
const cors = require('cors');
const routes = require('./routes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Phục vụ file tĩnh cho Frontend

// Main API routes
app.use('/api', routes);

// Base route
app.get('/', (req, res) => {
  res.send('Facebook Group Auto-Poster API is running...');
});

module.exports = app;
