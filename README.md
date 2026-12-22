# Mine Change

When did the frequency of major coal-mine explosions change, and did that knowledge improve prediction?

**[Open live demo](https://prashant-ambati.github.io/mine-change/)** · [Model](model.mjs) · [Tests](model.test.mjs) · [Reference CSV](reference.csv)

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
