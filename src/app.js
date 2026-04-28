const express = require("express");

const contactsRouter = require("./routes/contacts");
const { notFoundHandler } = require("./middleware/notFoundHandler");
const { errorHandler } = require("./middleware/errorHandler");

function createApp() {
  const app = express();

  app.use(express.json());

  app.use("/", contactsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
