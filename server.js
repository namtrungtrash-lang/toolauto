const app = require('./src/app');
const { sequelize } = require('./src/models');

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    // Authenticate and sync database
    await sequelize.authenticate();
    console.log('Connection to SQLite has been established successfully.');
    
    // Sync models with database
    // Note: Use { alter: true } or { force: true } carefully in development if schema changes
    await sequelize.sync();
    console.log('Database synced.');

    // Start server
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Unable to connect to the database:', error);
  }
};

startServer();
