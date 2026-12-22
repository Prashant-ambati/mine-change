vector<int> load() {
  vector<int> years(110);
  ifstream f("coal.csv");
  string line;
  getline(f, line);
  while (getline(f, line)) {
    int y = int(stod(line.substr(line.find(',') + 1)));
    if (y >= 1852 && y <= 1961)
      years[y - 1852]++;
  }
  if (accumulate(years.begin(), years.end(), 0) != 186)
    throw runtime_error("Unexpected event count");
  return years;
}
// Conjugate predictive distribution using a negative binomial recurrence.
double probability(int count, int years, int observed) {
  const double a = 4 + count, b = 2 + years;
  double p = pow(b / (b + 1), a);
  for (int k = 0; k < observed; k++)
    p *= (a + k) / (k + 1) / (b + 1);
  return p;
}
double logIntegral(int count, int years) {
  return lgamma(4 + count) - (4 + count) * log(2. + years);
}
Table run(const vector<int> &years) {
  vector<int> prefix(111);
  partial_sum(years.begin(), years.end(), prefix.begin() + 1);
  Table out;
  for (int w = 3; w <= 30; w++)
    for (int i = 95; i < 110; i++) {
      const int k = years[i], all = prefix[i], recent = all - prefix[i - w];
      double total = 0, mean = 0, mix = 0;
      // Anchor at the no-change integral for numerical scaling.
      for (int split = 10; split <= i - 10; split++) {
        int right = all - prefix[split], n = i - split;
        double weight = exp(logIntegral(prefix[split], split) +
                            logIntegral(right, n) - logIntegral(all, i));
        total += weight;
        mean += weight * (right + 4) / (n + 2);
        mix += weight * probability(right, n, k);
      }
      out.push_back({double(w), double(i + 1852), double(k),
                     (4. + all) / (i + 2), mean / total,
                     (4. + recent) / (w + 2), -log(probability(all, i, k)),
                     -log(mix / total), -log(probability(recent, w, k))});
    }
  return out;
}
