// Connect to MongoDB first, then start the web server
require("dotenv").config(); // reads the .env file
const http = require("http");
const mongodb = require("mongodb");

const connectionString = process.env.MONGO_URL; // secret, lives only in .env

mongodb.connect(
  connectionString,
  {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  },
  (err, client) => {
    if (err) {
      console.log("ERROR on connection MongoDB:", err.message);
      return;
    }
    console.log("MongoDB connection succeed");
    module.exports = client; // app.js takes the client from here

    const app = require("./app"); // require app only AFTER the connection
    const server = http.createServer(app);
    const PORT = process.env.PORT || 3000;
    server.listen(PORT, () => {
      console.log(`Server is running on http://localhost:${PORT}`);
    });
  },
);
