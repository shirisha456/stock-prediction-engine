# StockSense AI - Stock Market Prediction Engine (Prototype)

This project is an educational full-stack prototype that demonstrates how a basic stock prediction engine can work using historical stock prices and moving averages.

## Educational disclaimer

**This is a demo prediction engine for learning purposes only and should not be used for real investment decisions.**

## Tech stack

- Frontend: HTML, CSS, JavaScript
- Backend: Node.js + Express
- Data storage: Local JSON file (`data/stocks.json`)

## What data is stored

The prototype stores **5 sample stocks**:

- AAPL
- MSFT
- TSLA
- AMZN
- NVDA

Each stock stores:

- `symbol`
- `companyName`
- `sector`
- `priceHistory` array with:
  - `date`
  - `close`
  - `volume`

The prototype stores **about 30 days of historical data** per stock.

## Read-only or read/write

Data is **read/write** in this prototype because users can add new stock records or update existing stock price entries using the form in the UI.

## Prediction engine logic

The prediction engine uses a simple moving-average approach:

1. Calculate 3-day moving average (MA3)
2. Calculate 5-day moving average (MA5)
3. Direction rule:
   - If MA3 > MA5 -> **Up**
   - If MA3 < MA5 -> **Down**
   - If they are very close -> **Stable**
4. Predicted next price is estimated using average recent daily price change.
5. Confidence level:
   - **High** if trend spread is strong
   - **Medium** if trend spread is moderate
   - **Low** when data is limited or trend is weak

## API endpoints

- `GET /api/stocks`
  - Returns all stored stocks with latest price and prediction summary.
- `GET /api/stocks/:symbol`
  - Returns complete details for one stock.
- `POST /api/stocks`
  - Adds a new stock or updates an existing stock with new price data.
- `GET /api/predict/:symbol`
  - Returns prediction details for one stock.

## Project structure

```text
stock-prediction-engine/
  package.json
  server.js
  README.md
  data/
    stocks.json
  public/
    index.html
    style.css
    app.js
```

## How to run locally

1. Open terminal in `stock-prediction-engine`
2. Install dependencies:

   ```bash
   npm install
   ```

3. Start the server:

   ```bash
   npm start
   ```

4. Open:

   [http://localhost:3000](http://localhost:3000)

## What would improve in a real-world version

A production-grade stock prediction engine would include:

- Live market data APIs
- Proper database storage (SQL/NoSQL) instead of local JSON
- More stocks and much longer history (e.g., 5-10 years of daily prices)
- Additional technical indicators (RSI, MACD, Bollinger Bands, etc.)
- News sentiment and macroeconomic signals
- Machine learning / deep learning models with backtesting and model monitoring
- Authentication, role-based access, and audit logs
- Better charting and portfolio-level analytics
