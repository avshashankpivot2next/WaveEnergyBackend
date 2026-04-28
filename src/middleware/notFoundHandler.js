function notFoundHandler(_req, res) {
  res.status(404).json({
    ok: false,
    error: {
      message: "Route not found"
    }
  });
}

module.exports = { notFoundHandler };

