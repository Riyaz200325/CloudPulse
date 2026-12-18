
const express = require("express");
const os = require("os");

const app = express();
const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>CloudPulse Dashboard</title>
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <style>
        body {
          margin: 0;
          font-family: Arial, sans-serif;
          background: #101827;
          color: white;
        }
        header {
          background: #1e293b;
          padding: 25px;
          text-align: center;
        }
        .container {
          max-width: 850px;
          margin: 40px auto;
          padding: 20px;
        }
        .cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 20px;
        }
        .card {
          background: #1e293b;
          padding: 25px;
          border-radius: 12px;
          border: 1px solid #334155;
        }
        .status {
          color: #22c55e;
          font-weight: bold;
        }
        footer {
          text-align: center;
          color: #94a3b8;
          padding: 30px;
        }
      </style>
    </head>
    <body>
      <header>
        <h1>☁️ CloudPulse</h1>
        <p>Cloud-Native Application Monitoring Dashboard</p>
      </header>

      <div class="container">
        <h2>Application Overview</h2>
        <div class="cards">
          <div class="card">
            <h3>Application Status</h3>
            <p class="status">● Running</p>
          </div>
          <div class="card">
            <h3>Platform</h3>
            <p>Node.js</p>
          </div>
          <div class="card">
            <h3>Environment</h3>
            <p>Docker Ready</p>
          </div>
          <div class="card">
            <h3>Hostname</h3>
            <p>${os.hostname()}</p>
          </div>
        </div>

        <h2>Deployment Information</h2>
        <div class="card">
          <p>Project: CloudPulse</p>
          <p>Version: 1.0.0</p>
          <p>Deployment: Docker</p>
          <p class="status">System Operational</p>
        </div>
      </div>

      <footer>
        CloudPulse | Built with Node.js and Docker
      </footer>
    </body>
    </html>
  `);
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    application: "CloudPulse",
    version: "1.0.0"
  });
});

app.get("/api/status", (req, res) => {
  res.status(200).json({
    application: "CloudPulse",
    status: "running",
    hostname: os.hostname(),
    platform: os.platform(),
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CloudPulse running on port ${PORT}`);
  });
}

module.exports = app;
