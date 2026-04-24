const tableBody = document.getElementById("stocksTableBody");
const detailContainer = document.getElementById("stockDetail");
const searchInput = document.getElementById("searchInput");
const refreshBtn = document.getElementById("refreshBtn");
const stockForm = document.getElementById("stockForm");
const formMessage = document.getElementById("formMessage");

let allStocks = [];

function directionClass(direction) {
  const value = direction.toLowerCase();
  if (value === "up") return "up";
  if (value === "down") return "down";
  return "stable";
}

function renderDashboard(stocks) {
  tableBody.innerHTML = "";
  if (!stocks.length) {
    tableBody.innerHTML = "<tr><td colspan='6'>No stocks found.</td></tr>";
    return;
  }

  stocks.forEach((stock) => {
    const row = document.createElement("tr");
    row.innerHTML = `
      <td><strong>${stock.symbol}</strong></td>
      <td>${stock.companyName}</td>
      <td>$${stock.latestPrice.toFixed(2)}</td>
      <td>$${stock.predictedNextPrice.toFixed(2)}</td>
      <td><span class="badge ${directionClass(stock.direction)}">${stock.direction}</span></td>
      <td>${stock.confidence}</td>
    `;
    row.addEventListener("click", () => loadStockDetail(stock.symbol));
    tableBody.appendChild(row);
  });
}

function renderHistoryList(priceHistory) {
  const latestTen = [...priceHistory].slice(-10).reverse();
  return latestTen
    .map(
      (entry) => `
      <div class="history-item">
        <span>${entry.date}</span>
        <span>$${entry.close.toFixed(2)} | Vol: ${entry.volume.toLocaleString()}</span>
      </div>
    `
    )
    .join("");
}

function renderStockDetail(stock) {
  const prediction = stock.prediction;
  detailContainer.innerHTML = `
    <div class="detail-grid">
      <div class="detail-card"><strong>Symbol:</strong> ${stock.symbol}</div>
      <div class="detail-card"><strong>Company:</strong> ${stock.companyName}</div>
      <div class="detail-card"><strong>Sector:</strong> ${stock.sector}</div>
      <div class="detail-card"><strong>Latest Price:</strong> $${prediction.latestPrice.toFixed(2)}</div>
      <div class="detail-card"><strong>3-day MA:</strong> $${prediction.movingAverage3.toFixed(2)}</div>
      <div class="detail-card"><strong>5-day MA:</strong> $${prediction.movingAverage5.toFixed(2)}</div>
      <div class="detail-card"><strong>Predicted Next:</strong> $${prediction.predictedNextPrice.toFixed(2)}</div>
      <div class="detail-card">
        <strong>Direction:</strong>
        <span class="badge ${directionClass(prediction.direction)}">${prediction.direction}</span>
      </div>
      <div class="detail-card"><strong>Confidence:</strong> ${prediction.confidence}</div>
    </div>
    <p><strong>Prediction Explanation:</strong> ${prediction.explanation}</p>
    <h3>Historical Prices (latest 10 records)</h3>
    <div class="history-list">${renderHistoryList(stock.priceHistory)}</div>
  `;
}

async function loadStocks() {
  try {
    const response = await fetch("/api/stocks");
    if (!response.ok) throw new Error("Unable to fetch stocks");
    allStocks = await response.json();
    applySearchFilter();
  } catch (error) {
    tableBody.innerHTML = "<tr><td colspan='6'>Error loading stock data.</td></tr>";
  }
}

async function loadStockDetail(symbol) {
  try {
    const response = await fetch(`/api/stocks/${symbol}`);
    if (!response.ok) throw new Error("Unable to fetch stock details");
    const stock = await response.json();
    renderStockDetail(stock);
  } catch (error) {
    detailContainer.innerHTML = "<p class='error'>Failed to load stock detail.</p>";
  }
}

function applySearchFilter() {
  const term = searchInput.value.trim().toUpperCase();
  if (!term) {
    renderDashboard(allStocks);
    return;
  }
  const filtered = allStocks.filter((stock) => stock.symbol.includes(term));
  renderDashboard(filtered);
}

async function submitStockForm(event) {
  event.preventDefault();

  const payload = {
    symbol: document.getElementById("symbol").value.trim().toUpperCase(),
    companyName: document.getElementById("companyName").value.trim(),
    sector: document.getElementById("sector").value.trim(),
    date: document.getElementById("date").value,
    close: Number(document.getElementById("close").value),
    volume: Number(document.getElementById("volume").value)
  };

  formMessage.textContent = "";
  formMessage.className = "form-message";

  try {
    const response = await fetch("/api/stocks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || "Failed to save stock data");
    }

    formMessage.textContent = data.message;
    formMessage.classList.add("success");
    stockForm.reset();

    await loadStocks();
    await loadStockDetail(payload.symbol);
  } catch (error) {
    formMessage.textContent = error.message;
    formMessage.classList.add("error");
  }
}

refreshBtn.addEventListener("click", async () => {
  await loadStocks();
});

searchInput.addEventListener("input", applySearchFilter);
stockForm.addEventListener("submit", submitStockForm);

loadStocks();
