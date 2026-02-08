const kpiGrid = document.getElementById("kpiGrid");
const regionsBody = document.getElementById("regionsBody");
const narrativeList = document.getElementById("narrativeList");
const seriesSelect = document.getElementById("seriesSelect");

const trendCanvas = document.getElementById("trendCanvas");
const funnelCanvas = document.getElementById("funnelCanvas");
const ratioCanvas = document.getElementById("ratioCanvas");

const formatters = {
  revenueM: (value) => `$${value.toFixed(1)}M`,
  grossMargin: (value) => `${value.toFixed(1)}%`,
  nrr: (value) => `${value}%`,
  availability: (value) => `${value.toFixed(2)}%`,
  conversion: (value) => `${value.toFixed(1)}%`,
  cac: (value) => `$${Math.round(value)}`,
  ltv: (value) => `$${Math.round(value)}`
};

function monthLabel(isoMonth) {
  const [year, month] = isoMonth.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, { month: "short" });
}

function drawLineChart(canvas, values, labels, options = {}) {
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const padding = 38;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = Math.max(1e-9, max - min);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(6, 19, 31, 0.9)";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i += 1) {
    const y = padding + ((height - padding * 2) / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding, y);
    ctx.lineTo(width - padding, y);
    ctx.stroke();
  }

  ctx.strokeStyle = options.lineColor || "#6ef9f5";
  ctx.lineWidth = 2;
  ctx.beginPath();
  values.forEach((value, index) => {
    const x = padding + (index * (width - padding * 2)) / (values.length - 1);
    const y = height - padding - ((value - min) / range) * (height - padding * 2);
    if (index === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  });
  ctx.stroke();

  ctx.fillStyle = "#eaf4ff";
  ctx.font = "12px Sora";
  labels.forEach((label, index) => {
    if (index % 2 === 1) {
      return;
    }
    const x = padding + (index * (width - padding * 2)) / (labels.length - 1);
    ctx.fillText(label, x - 10, height - 14);
  });

  ctx.fillStyle = "#8eb3d8";
  ctx.fillText(options.yLabel || "", 10, 20);
}

function drawBarChart(canvas, labels, values, color = "#f9d56e") {
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const padding = 30;
  const max = Math.max(...values);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(6, 19, 31, 0.9)";
  ctx.fillRect(0, 0, width, height);

  const chartWidth = width - padding * 2;
  const chartHeight = height - padding * 2;
  const barWidth = chartWidth / values.length - 16;

  values.forEach((value, index) => {
    const barHeight = (value / max) * (chartHeight - 20);
    const x = padding + index * (barWidth + 16);
    const y = height - padding - barHeight;

    ctx.fillStyle = color;
    ctx.fillRect(x, y, barWidth, barHeight);

    ctx.fillStyle = "#dbe9ff";
    ctx.font = "11px Sora";
    ctx.fillText(labels[index], x, height - 10);
  });
}

function renderKPIs(monthly) {
  const latest = monthly[monthly.length - 1];
  const previous = monthly[monthly.length - 2];
  const definitions = [
    ["Revenue", "revenueM"],
    ["Gross Margin", "grossMargin"],
    ["NRR", "nrr"],
    ["Availability", "availability"],
    ["CAC", "cac"],
    ["LTV", "ltv"]
  ];

  kpiGrid.innerHTML = "";

  for (const [label, key] of definitions) {
    const value = latest[key];
    const delta = value - previous[key];
    const node = document.createElement("article");
    node.className = "kpi";
    node.innerHTML = `
      <div class="label">${label}</div>
      <div class="value">${formatters[key](value)}</div>
      <div class="delta">${delta >= 0 ? "+" : ""}${delta.toFixed(2)} vs last month</div>
    `;
    kpiGrid.append(node);
  }
}

function renderRegions(regions) {
  regionsBody.innerHTML = "";
  regions.forEach((region) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td>${region.region}</td>
      <td>${region.pipelineM.toFixed(1)}</td>
      <td>${region.winRate}%</td>
      <td>${region.retention}%</td>
      <td>${region.expansion}%</td>
    `;
    regionsBody.append(row);
  });
}

function renderNarratives(items) {
  narrativeList.innerHTML = "";
  items.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    narrativeList.append(li);
  });
}

function renderTrend(monthly, seriesKey) {
  drawLineChart(
    trendCanvas,
    monthly.map((item) => item[seriesKey]),
    monthly.map((item) => monthLabel(item.month)),
    {
      lineColor: seriesKey === "revenueM" ? "#6ef9f5" : "#f9d56e",
      yLabel: seriesKey
    }
  );
}

function renderFunnel(funnel) {
  drawBarChart(
    funnelCanvas,
    funnel.map((item) => item.stage.split(" ")[0]),
    funnel.map((item) => item.count),
    "#6ef9f5"
  );
}

function renderRatio(monthly) {
  const sample = monthly.slice(-6);
  const labels = sample.map((item) => monthLabel(item.month));
  const ratio = sample.map((item) => Number((item.ltv / item.cac).toFixed(2)));
  drawBarChart(ratioCanvas, labels, ratio, "#f9d56e");
}

async function bootstrap() {
  const data = await fetch("/data/metrics.json").then((res) => res.json());
  renderKPIs(data.monthly);
  renderRegions(data.regions);
  renderNarratives(data.narratives);
  renderTrend(data.monthly, seriesSelect.value);
  renderFunnel(data.funnel);
  renderRatio(data.monthly);

  seriesSelect.addEventListener("change", () => {
    renderTrend(data.monthly, seriesSelect.value);
  });
}

bootstrap();
