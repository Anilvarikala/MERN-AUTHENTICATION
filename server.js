require("dotenv").config();

const express = require("express");
const cookieParser = require("cookie-parser");
const cors = require("cors");
const mongoose = require("mongoose");
const { configDotenv } = require("dotenv");
const app = express();
const userRouter = require('./routes/userRouter')

// middleware
app.use(express.json());
app.use(express.urlencoded());
app.use(cookieParser());
app.use(cors({
  credentials : true
}));

// Add routers
app.use('/api/auth', userRouter)

const PORT = 3000;
const mongoUrl = process.env.MONGODB_URL;



mongoose
  .connect(mongoUrl)
  .then(() => {
    console.log("Connected to DB");
    app.listen(PORT, () => {
      console.log(`Server runnning at http://localhost:${PORT}`);
    });
  })
  .catch((err) => console.log("Error connecting to DB!!"));
