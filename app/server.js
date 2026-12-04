
const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;
const VERSION = process.env.APP_VERSION || "1.0.0";

app.get("/", (req, res) => {
  res.send(`
        <h1>Node.js DevOps CI/CD Project</h1>
        <p>Application is running successfully!</p>
        <p>Version: ${VERSION}</p>
    `);
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    application: "nodejs-devops-cicd",
    version: VERSION
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Application running on port ${PORT}`);
});

