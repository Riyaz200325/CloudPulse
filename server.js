
const express = require("express");
const os = require("os");
const fs = require("fs");

const app = express();
const PORT = process.env.PORT || 3000;

let previousCpu = null;
let previousNetwork = null;

function getCpuUsage() {
  const cpus = os.cpus();

  let idle = 0;
  let total = 0;

  cpus.forEach(cpu => {
    const times = cpu.times;
    idle += times.idle;
    total += Object.values(times).reduce((a, b) => a + b, 0);
  });

  const current = { idle, total };

  if (!previousCpu) {
    previousCpu = current;
    return 0;
  }

  const idleDiff = idle - previousCpu.idle;
  const totalDiff = total - previousCpu.total;

  previousCpu = current;

  if (totalDiff <= 0) return 0;

  return Number(((1 - idleDiff / totalDiff) * 100).toFixed(1));
}

function getNetworkUsage() {
  try {
    const data = fs.readFileSync("/proc/net/dev", "utf8");
    const lines = data.trim().split("\n").slice(2);

    let received = 0;
    let transmitted = 0;

    lines.forEach(line => {
      const parts = line.trim().split(/\s+/);
      const interfaceName = parts[0].replace(":", "");

      if (interfaceName !== "lo") {
        received += Number(parts[1]);
        transmitted += Number(parts[9]);
      }
    });

    const current = { received, transmitted };

    if (!previousNetwork) {
      previousNetwork = current;
      return { download: 0, upload: 0 };
    }

    const download = Math.max(
      0,
      (received - previousNetwork.received) / 1024
    );

    const upload = Math.max(
      0,
      (transmitted - previousNetwork.transmitted) / 1024
    );

    previousNetwork = current;

    return {
      download: Number(download.toFixed(2)),
      upload: Number(upload.toFixed(2))
    };
  } catch {
    return { download: 0, upload: 0 };
  }
}

function getMetrics() {
  const totalMemory = os.totalmem();
  const freeMemory = os.freemem();
  const usedMemory = totalMemory - freeMemory;
  const network = getNetworkUsage();

  return {
    cpu: getCpuUsage(),
    memory: Number(((usedMemory / totalMemory) * 100).toFixed(1)),
    memoryUsed: Number((usedMemory / 1024 / 1024).toFixed(1)),
    memoryTotal: Number((totalMemory / 1024 / 1024).toFixed(1)),
    network,
    uptime: Math.floor(process.uptime()),
    hostname: os.hostname(),
    platform: os.platform(),
    nodeVersion: process.version,
    processMemory: Number(
      (process.memoryUsage().rss / 1024 / 1024).toFixed(1)
    )
  };
}

app.get("/", (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CloudPulse | Monitoring</title>
<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  background: #0b1120;
  color: #e5e7eb;
  font-family: Arial, sans-serif;
}
header {
  padding: 22px 5%;
  background: #111c30;
  border-bottom: 1px solid #263449;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}
.logo { font-size: 24px; font-weight: bold; }
.logo span { color: #38bdf8; }
.live { color: #4ade80; font-size: 13px; }
.container { max-width: 1250px; margin: auto; padding: 30px 20px; }
h2 { font-size: 21px; margin-bottom: 20px; }
.subtitle { color: #94a3b8; font-size: 13px; margin-top: -12px; }
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 18px;
}
.card {
  background: #131f33;
  border: 1px solid #263449;
  border-radius: 13px;
  padding: 22px;
}
.card h3 { color: #94a3b8; font-size: 14px; font-weight: normal; }
.metric { font-size: 32px; font-weight: bold; margin: 15px 0; }
.unit { font-size: 14px; color: #94a3b8; }
.bar {
  height: 7px;
  background: #263449;
  border-radius: 10px;
  overflow: hidden;
}
.fill {
  height: 100%;
  width: 0%;
  background: #38bdf8;
  transition: width .5s;
}
.green { color: #4ade80; }
.blue { color: #38bdf8; }
.purple { color: #c084fc; }
.orange { color: #fb923c; }
.chart { margin-top: 25px; }
canvas { width: 100%; height: 220px; display: block; }
.info { line-height: 2.1; color: #cbd5e1; font-size: 14px; }
.info span { color: #94a3b8; }
footer { text-align: center; padding: 25px; color: #64748b; }
</style>
</head>
<body>
<header>
  <div class="logo">☁️ Cloud<span>Pulse</span></div>
  <div class="live">● LIVE MONITORING</div>
</header>

<div class="container">
  <h2>Infrastructure Overview</h2>
  <p class="subtitle">Real-time metrics from the CloudPulse application environment</p>

  <div class="grid">
    <div class="card">
      <h3>CPU Utilization</h3>
      <div class="metric blue"><span id="cpu">0</span><span class="unit"> %</span></div>
      <div class="bar"><div class="fill" id="cpuBar"></div></div>
    </div>

    <div class="card">
      <h3>Memory Utilization</h3>
      <div class="metric purple"><span id="memory">0</span><span class="unit"> %</span></div>
      <div class="bar"><div class="fill" id="memoryBar"></div></div>
      <p class="subtitle" id="memoryDetails">Loading...</p>
    </div>

    <div class="card">
      <h3>Application Uptime</h3>
      <div class="metric green" id="uptime">0s</div>
      <p class="subtitle">Time since application started</p>
    </div>

    <div class="card">
      <h3>Application Status</h3>
      <div class="metric green">● Running</div>
      <p class="subtitle">CloudPulse service operational</p>
    </div>
  </div>

  <h2 style="margin-top:35px">Performance Monitoring</h2>
  <div class="grid">
    <div class="card chart">
      <h3>CPU Usage History</h3>
      <canvas id="cpuChart"></canvas>
    </div>
    <div class="card chart">
      <h3>Memory Usage History</h3>
      <canvas id="memoryChart"></canvas>
    </div>
  </div>

  <h2 style="margin-top:35px">Network Monitoring</h2>
  <div class="grid">
    <div class="card">
      <h3>Download Rate</h3>
      <div class="metric blue"><span id="download">0</span><span class="unit"> KB/s</span></div>
    </div>
    <div class="card">
      <h3>Upload Rate</h3>
      <div class="metric orange"><span id="upload">0</span><span class="unit"> KB/s</span></div>
    </div>
  </div>

  <h2 style="margin-top:35px">Application Information</h2>
  <div class="card info">
    Hostname: <strong id="hostname">Loading...</strong><br>
    Operating Platform: <strong id="platform">Loading...</strong><br>
    Node.js Version: <strong id="node">Loading...</strong><br>
    Process Memory: <strong id="processMemory">Loading...</strong> MB<br>
    Monitoring Interval: <strong>2 seconds</strong>
  </div>
</div>

<footer>CloudPulse Monitoring Dashboard | Node.js + Express + Docker</footer>

<script>
const cpuHistory = [];
const memoryHistory = [];
const maxPoints = 20;

function formatUptime(seconds) {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  return days + "d " + hours + "h " + minutes + "m " + secs + "s";
}

function drawChart(id, values, color) {
  const canvas = document.getElementById(id);
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;

  canvas.width = rect.width * ratio;
  canvas.height = 220 * ratio;

  const ctx = canvas.getContext("2d");
  ctx.scale(ratio, ratio);

  const width = rect.width;
  const height = 220;
  const left = 35;
  const right = width - 10;
  const top = 15;
  const bottom = height - 25;

  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = "#263449";
  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px Arial";

  [0, 25, 50, 75, 100].forEach(value => {
    const y = bottom - (value / 100) * (bottom - top);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.fillText(value + "%", 2, y + 4);
  });

  if (values.length < 2) return;

  ctx.beginPath();

  values.forEach((value, index) => {
    const x = left + (index / (maxPoints - 1)) * (right - left);
    const y = bottom - (value / 100) * (bottom - top);

    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });

  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

async function updateDashboard() {
  try {
    const response = await fetch("/api/metrics");
    if (!response.ok) throw new Error("Metrics unavailable");

    const data = await response.json();

    document.getElementById("cpu").textContent = data.cpu;
    document.getElementById("memory").textContent = data.memory;
    document.getElementById("cpuBar").style.width = data.cpu + "%";
    document.getElementById("memoryBar").style.width = data.memory + "%";

    document.getElementById("memoryDetails").textContent =
      data.memoryUsed + " MB used / " + data.memoryTotal + " MB visible";

    document.getElementById("uptime").textContent =
      formatUptime(data.uptime);

    document.getElementById("download").textContent = data.network.download;
    document.getElementById("upload").textContent = data.network.upload;

    document.getElementById("hostname").textContent = data.hostname;
    document.getElementById("platform").textContent = data.platform;
    document.getElementById("node").textContent = data.nodeVersion;
    document.getElementById("processMemory").textContent = data.processMemory;

    cpuHistory.push(data.cpu);
    memoryHistory.push(data.memory);

    if (cpuHistory.length > maxPoints) cpuHistory.shift();
    if (memoryHistory.length > maxPoints) memoryHistory.shift();

    drawChart("cpuChart", cpuHistory, "#38bdf8");
    drawChart("memoryChart", memoryHistory, "#c084fc");

  } catch (error) {
    console.error("Dashboard update failed:", error);
  }
}

updateDashboard();
setInterval(updateDashboard, 2000);
window.addEventListener("resize", updateDashboard);
</script>
</body>
</html>`);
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

app.get("/api/metrics", (req, res) => {
  res.status(200).json(getMetrics());
});

if (require.main === module) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CloudPulse running on port ${PORT}`);
  });
}

module.exports = app;

