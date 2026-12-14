# GridLab | v2.0 development

[Stable v1.0](https://github.com/calfer007/QuantumPowerGrid/tree/a16f64082e335676cf6d6bcb28cd701319edfa0b) · [Day planner](day.html) · [Single-hour lab](index.html)

## Day-ahead demand forecasting

Open **day.html** and select **ML · Synthetic history** under Demand source. The chart compares the next 24 hours with the previous day. The planner rounds predictions up to 10 MW blocks and reports the added energy under hourly details. The original scenario remains the default.

For local data select **ML · My CSV**. Use an unquoted CSV up to 1.5 MB with 28–730 consecutive complete days. Use the header `date,hour,demand_mw` followed by rows such as `2026-01-01,0,72.5`. Include hours 0–23 in ascending order for each date, with nonnegative MW values. Choose a consistent time basis without missing or repeated hours. Processing stays in the browser. Supply and battery limits remain synthetic and can make a forecast infeasible.

**Model.** forecast.js fits 24 ridge regressions, one per hour. Inputs are the same hour yesterday and one week earlier, yesterday’s mean load and a weekend flag. The first seven days supply lagged features. Each fit standardizes inputs using training data and uses a penalty of 1 on slopes only. Negative predictions are clipped to zero.

**Evaluation.** Each of the last seven days is predicted from earlier observations only. Mean absolute error covers 168 unrounded hourly forecasts. The model then refits on all available history. On the 84-day synthetic example the errors were 2.63 MW for ridge, 4.63 MW for repeating yesterday and 4.56 MW for repeating last week. Real-world accuracy is unknown. The model omits weather, holidays and uncertainty intervals.

Run `node forecast-test.js` to check time ordering, CSV validation, model output and planner integration. For static deployment keep both HTML pages and solver.js, schedule.js, forecast.js and forecast-view.js together.

## Daily scheduling

Open day.html to compare a synthetic day with and without ideal battery storage. The day planner uses classical dynamic programming. QAOA remains a separate single-hour experiment.

| Component | Implementation | Verification |
|---|---|---|
| Single-hour dispatch | index.html and solver.js | test.js and dashboard-test.js |
| Battery scheduling | day.html and schedule.js | schedule-test.js |
| Load forecasting | forecast.js and forecast-view.js | forecast-test.js |
| Sampling study | benchmark.js | Results below |

For each hour and possible ending charge, keep the least expensive path to that charge. Generation equals demand plus the increase in stored energy. Each transition respects the power limit and obtains the cheapest generation mix from the hourly solver. This works because future costs depend only on time and remaining energy. Start and finish at zero charge. The model assumes perfect efficiency and no degradation. It is a scheduling baseline, not a full unit commitment model.

Run `node schedule-test.js` to verify energy balance, capacity, power, costs, infeasibility and terminal charge.

### Carbon pricing

Choose ₹0, ₹3,000 or ₹10,000 per tonne in the day planner. For each 10 MWh block the model assigns 9 tonnes of CO₂ to coal, 4 to gas and zero to solar and wind. These are synthetic operating assumptions. The solver minimizes generation cost plus the emissions charge across all 24 hours. Emissions are counted once, when power is generated.

Storage savings compare combined costs at the same carbon price. Avoided emissions compare against zero carbon pricing with the same storage capacity and power limit. The hourly cost column excludes the carbon charge. Run `node schedule-test.js` for the 36 dashboard combinations and a two-hour case where pricing reverses the charging decision.

## Single-hour model

GridLab compares a minimum-cost electricity allocation with results from a one-layer Quantum Approximate Optimization Algorithm (QAOA) statevector simulator. The browser runs both methods locally using JavaScript.

## Run

Open index.html in a browser. Keep solver.js beside it. No dependencies, build step or account are required. For static hosting, publish the repository root.

Set the hourly demand, source capacities and prices, then choose a sample count and seed. Select **Run comparison** to compare generation, total cost, runtime and demand satisfaction. Export the result as CSV.

## Model

Four sources supply a single hour of demand in 10 MW blocks. The exact solver buys the cheapest available blocks first. QAOA uses bounded binary variables and a squared penalty for supply imbalance. The dashboard reports the least expensive balanced sample observed. It flags insufficient capacity and runs without balanced samples separately.

For the default 100 MW scenario, the exact dispatch uses 30 MW solar, 40 MW wind and 30 MW coal for ₹3,30,000. At seed 42 and 256 samples the simulator returns ₹3,40,000.

This educational model uses synthetic prices and ignores network constraints, losses and generator startup costs. Simulation times measure local computation and cannot establish a quantum speedup.

## Verification

Run these commands from the project directory with Node.js 24.

    node test.js
    node dashboard-test.js
    node benchmark.js

The tests check the greedy solution against enumeration, circuit probabilities, binary encoding, sampling and dashboard behavior.

## Repeated sampling experiment

Run `node benchmark.js` to reproduce 90 trials with the default 100 MW scenario. Each budget uses the same 30 seeds (42 + 7919 × i for i from 0 through 29). The optimizer is deterministic. Only the sampled strings change between seeds.

| Samples per run | Runs with a balanced answer | Runs at the optimum | Mean gap among balanced runs |
|---|---:|---:|---:|
| 32 | 30/30 | 0/30 | 14.242% |
| 256 | 30/30 | 15/30 | 3.131% |
| 1024 | 30/30 | 29/30 | 0.101% |

A balanced answer meets demand. An optimal answer also achieves the minimum cost. In these trials a larger sample budget improved the best observed solution on average. With the same seed, longer runs keep all earlier draws, so their best cost cannot worsen once a feasible answer appears. These results cover one synthetic scenario and do not establish an advantage over other sampling strategies.
