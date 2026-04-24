const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, "data", "stocks.json");

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

function readStocksFromFile() {
  try {
    const rawData = fs.readFileSync(DATA_FILE, "utf-8");
    return JSON.parse(rawData);
  } catch (error) {
    console.error("Error reading stock data:", error.message);
    return [];
  }
}

function writeStocksToFile(stocks) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(stocks, null, 2), "utf-8");
    return true;
  } catch (error) {
    console.error("Error writing stock data:", error.message);
    return false;
  }
}

function calculateMovingAverage(values, windowSize) {
  if (!values.length) return 0;
  const relevant = values.slice(-windowSize);
  const total = relevant.reduce((sum, value) => sum + value, 0);
  return total / relevant.length;
}

function getLatestPrice(priceHistory) {
  if (!priceHistory || !priceHistory.length) return null;
  return priceHistory[priceHistory.length - 1].close;
}

function getAverageRecentChange(closes) {
  if (closes.length < 2) return 0;
  const diffs = [];
  for (let i = 1; i < closes.length; i += 1) {
    diffs.push(closes[i] - closes[i - 1]);
  }
  return diffs.reduce((sum, diff) => sum + diff, 0) / diffs.length;
}

function getDirection(ma3, ma5) {
  const threshold = 0.35;
  const diff = ma3 - ma5;
  if (Math.abs(diff) <= threshold) return "Stable";
  return diff > 0 ? "Up" : "Down";
}

function getConfidence(direction, ma3, ma5, historyLength) {
  if (historyLength < 7) return "Low";

  const spread = Math.abs(ma3 - ma5);
  if (direction === "Stable") {
    return spread < 0.2 ? "Low" : "Medium";
  }

  if (spread > 1.8) return "High";
  if (spread > 0.7) return "Medium";
  return "Low";
}

function buildExplanation({ direction, ma3, ma5, latestPrice, predictedNextPrice }) {
  const base = `The 3-day moving average is ${ma3.toFixed(2)} and the 5-day moving average is ${ma5.toFixed(2)}.`;
  if (direction === "Up") {
    return `${base} Since short-term momentum is higher than medium-term momentum, the model expects a possible upward move from ${latestPrice.toFixed(
      2
    )} toward ${predictedNextPrice.toFixed(2)}.`;
  }
  if (direction === "Down") {
    return `${base} Since short-term momentum is lower than medium-term momentum, the model expects a possible downward move from ${latestPrice.toFixed(
      2
    )} toward ${predictedNextPrice.toFixed(2)}.`;
  }
  return `${base} The two averages are close, so the model expects relatively stable behavior near ${predictedNextPrice.toFixed(
    2
  )}.`;
}

function buildPrediction(stock) {
  const closes = stock.priceHistory.map((entry) => entry.close);
  const latestPrice = getLatestPrice(stock.priceHistory) || 0;
  const ma3 = calculateMovingAverage(closes, 3);
  const ma5 = calculateMovingAverage(closes, 5);
  const direction = getDirection(ma3, ma5);

  // Use the recent average daily change to estimate one step ahead.
  const recentChanges = closes.slice(-6);
  const avgRecentChange = getAverageRecentChange(recentChanges);
  const predictedNextPrice = Number((latestPrice + avgRecentChange).toFixed(2));
  const confidence = getConfidence(direction, ma3, ma5, closes.length);

  return {
    movingAverage3: Number(ma3.toFixed(2)),
    movingAverage5: Number(ma5.toFixed(2)),
    latestPrice: Number(latestPrice.toFixed(2)),
    predictedNextPrice,
    direction,
    confidence,
    explanation: buildExplanation({
      direction,
      ma3,
      ma5,
      latestPrice,
      predictedNextPrice
    })
  };
}

app.get("/api/stocks", (req, res) => {
  const stocks = readStocksFromFile();
  const summaries = stocks.map((stock) => {
    const prediction = buildPrediction(stock);
    return {
      symbol: stock.symbol,
      companyName: stock.companyName,
      sector: stock.sector,
      latestPrice: prediction.latestPrice,
      predictedNextPrice: prediction.predictedNextPrice,
      direction: prediction.direction,
      confidence: prediction.confidence
    };
  });
  res.json(summaries);
});

app.get("/api/stocks/:symbol", (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const stocks = readStocksFromFile();
  const stock = stocks.find((item) => item.symbol === symbol);

  if (!stock) {
    return res.status(404).json({ error: `Stock ${symbol} not found.` });
  }

  const prediction = buildPrediction(stock);
  return res.json({
    ...stock,
    prediction
  });
});

app.post("/api/stocks", (req, res) => {
  const { symbol, companyName, sector, date, close, volume } = req.body;

  if (!symbol || !companyName || !sector || !date || close === undefined || volume === undefined) {
    return res.status(400).json({
      error: "Missing required fields. Please provide symbol, companyName, sector, date, close, and volume."
    });
  }

  const closeNumber = Number(close);
  const volumeNumber = Number(volume);
  if (Number.isNaN(closeNumber) || Number.isNaN(volumeNumber)) {
    return res.status(400).json({ error: "close and volume must be valid numbers." });
  }

  const normalizedSymbol = symbol.toUpperCase().trim();
  const stocks = readStocksFromFile();
  let stock = stocks.find((item) => item.symbol === normalizedSymbol);

  if (!stock) {
    stock = {
      symbol: normalizedSymbol,
      companyName: companyName.trim(),
      sector: sector.trim(),
      priceHistory: []
    };
    stocks.push(stock);
  } else {
    stock.companyName = companyName.trim();
    stock.sector = sector.trim();
  }

  const existingEntryIndex = stock.priceHistory.findIndex((entry) => entry.date === date);
  const newEntry = {
    date,
    close: closeNumber,
    volume: volumeNumber
  };

  if (existingEntryIndex >= 0) {
    stock.priceHistory[existingEntryIndex] = newEntry;
  } else {
    stock.priceHistory.push(newEntry);
  }

  stock.priceHistory.sort((a, b) => new Date(a.date) - new Date(b.date));

  if (!writeStocksToFile(stocks)) {
    return res.status(500).json({ error: "Failed to save stock data." });
  }

  return res.status(201).json({
    message: `Stock ${normalizedSymbol} saved successfully.`,
    stock
  });
});

app.get("/api/predict/:symbol", (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const stocks = readStocksFromFile();
  const stock = stocks.find((item) => item.symbol === symbol);

  if (!stock) {
    return res.status(404).json({ error: `Stock ${symbol} not found.` });
  }

  return res.json({
    symbol: stock.symbol,
    companyName: stock.companyName,
    prediction: buildPrediction(stock)
  });
});

app.listen(PORT, () => {
  console.log(`StockSense AI server running at http://localhost:${PORT}`);
});
