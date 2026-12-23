# Mine Change

When did the frequency of major coal-mine explosions change, and did that knowledge improve prediction?

[Showcase](https://prashant-ambati.github.io/Prashant-ambati/showcases/mine-change/) · **[Open live app](https://prashant-ambati.github.io/mine-change/)** · [Model](model.mjs) · [Tests](model.test.mjs) · [Reference CSV](reference.csv)

**[Try the decision analysis](https://prashant-ambati.github.io/mine-change/#research)** · [C++ reference](kernel.hpp) · [Benchmark](bench.csv)

## Can a simpler model forecast better?

On 1947–1961, the ten-year window achieves **1.117 nats** mean negative log predictive probability versus **1.223** for the change model and **1.729** for the constant model. This changes the interpretation of the initial two-model comparison. A recent baseline is competitive once forecasts can adapt each year.

### Rolling forecast design

The original test scores an entire future block without updating. Here the forecast origin advances one calendar year after each observation. All three models use the same Gamma prior. The constant model uses all past years, the window model uses only the most recent W, and the one-change model averages over eligible splits with weights recalculated at each origin. The change model assumes exactly one change in the training prefix. Scores include the log-factorial term. Average negative log probability rewards calibrated probability on observed counts and is minimized.

The candidate window is a sensitivity parameter. Selecting it after seeing scores is exploratory. Fifteen test years do not establish a winner across periods. Exposure and production changes remain unobserved.

JS uses differences of integrated log likelihoods. C++ independently evaluates the negative binomial mass by recurrence. The comparison covers all 28 windows from three to thirty years at the default holdout, minimum segment and prior, producing 420 forecast rows.

![Decision analysis at the default settings](analysis.png)

## Validation

Run `make test` with a C++20 compiler, Make and Node 20+. The parity check compares 3,780 numeric output cells against a separate native implementation at absolute tolerance 1e−9. This checks numerical consistency, not field validity. Run `make bench` for the native sweep.

On an Apple M2 with Apple Clang 17 and -O3, the median was 1,982.69 microseconds for a complete 420-row sweep. The benchmark reads the inputs once and discards one warm-up batch. It times eleven batches of 100 sweeps, including result allocation and a checksum. Each batch is divided by 100. Input parsing, network access and browser rendering are excluded. Times are machine-specific.

![Interactive dashboard](preview.png)

Independent educational project aligned with [SE61202 · Occupational Safety Engineering / IM61212 · Safety and Risk Analytics](https://erp.iitkgp.ac.in/ERPWebServices/curricula/CurriculaSubjectsList.jsp?curr_type=NEW&splCode=SE&stuType=PG) at IIT Kharagpur. No institutional endorsement.

The [R boot dataset](https://stat.ethz.ch/R-manual/R-devel/library/boot/html/coal.html) lists 191 explosions with ten or more fatalities. [CSV mirror](https://vincentarelbundock.github.io/Rdatasets/csv/boot/coal.csv). Exclude incomplete 1851 and 1962, leaving 186 events across 110 full calendar years including zero-count years. A test pins the source digest.

## Forecast protocol

Hold out the final H years before fitting. Compare one constant Poisson intensity against exactly one change with a uniform prior over eligible split years. Each segment has an independent Gamma prior with shape 2w and rate w, equivalent to w years at two events per year. Both segments must meet the selected minimum length within training.

For count K and duration T, integrate the Poisson likelihood analytically. With a = 2w and b = w the log marginal contribution is

`log Γ(a+K) − log Γ(a) + a log b − (a+K) log(b+T)`

Yearly log factorials cancel in all comparisons. Normalize candidate weights via log-sum-exp. Predict the test block jointly by integrating the post-change rate and averaging over training split weights. The log gain compares the joint predictive probability against a constant-rate model. The interval is equal-tailed and conditional on one change.

The default split uses training through 1946. The posterior mode is 1892 with a 90% interval of 1887–1894. Test log gain is +7.598 nats, yet both models overpredict the 1947–1961 rate (1.085 and 1.887 versus 0.467 observed). Changing settings after inspecting the holdout makes comparisons exploratory. The model ignores further changes, overdispersion and exposure trends.

Export candidate dates, posterior masses and segment means. The test score is common to the entire mixture.

## Reproduce

Run with Node 20+ and Python 3. No npm dependencies or API keys.

```sh
node --test
node report.mjs > reproduced.csv
diff -u reference.csv reproduced.csv
python3 -m http.server 8000
```

Open http://localhost:8000. The browser and command line use the same analysis module. Floating-point results can vary in the last digits.

## Browser workspace

Use the run library to save up to 12 reports in this browser and compare them side by side. Export a current run as CSV or JSON, or import a JSON report from this app. Reports include entered text and results. Review them before sharing. Uploaded image pixels are excluded.
