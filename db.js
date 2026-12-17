const mongoose = require("mongoose");

const MONGODB_URI = process.env.MONGODB_URI;
module.exports = () => {
  mongoose.connect(
    MONGODB_URI,
    {
      useNewUrlParser: true,
    }
  );
  mongoose.connection.on("open", () => {
    console.log("MongoDB connected.");
  });
  mongoose.connection.on("error", (err) => {
    console.log("MongoDB error: " + err);
  });
  mongoose.Promise = global.Promise;
};
