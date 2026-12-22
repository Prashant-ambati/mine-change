#include <algorithm>
#include <array>
#include <chrono>
#include <cmath>
#include <fstream>
#include <iomanip>
#include <iostream>
#include <numeric>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>
using Row = std::vector<double>;
using Table = std::vector<Row>;
using namespace std;
#include "kernel.hpp"
int main(int argc, char **argv) {
  auto input = load();
  cout << setprecision(15);
  if (argc == 1) {
    for (const auto &row : run(input)) {
      for (size_t i = 0; i < row.size(); i++)
        cout << (i ? "," : "") << row[i];
      cout << '\n';
    }
    return 0;
  }
  if (string(argv[1]) != "bench")
    return 2;
  using Clock = chrono::steady_clock;
  vector<double> samples;
  double checksum = 0;
  const int repeats = 100;
  for (int round = 0; round < 12; round++) {
    auto start = Clock::now();
    for (int i = 0; i < repeats; i++) {
      auto rows = run(input);
      for (const auto &row : rows)
        checksum = accumulate(row.begin(), row.end(), checksum);
    }
    double micros =
        chrono::duration<double, micro>(Clock::now() - start).count() / repeats;
    if (round)
      samples.push_back(micros);
  }
  sort(samples.begin(), samples.end());
  cout << "rows_per_run,batch_size,fastest_us,median_us,slowest_us,checksum\n"
       << run(input).size() << ',' << repeats << ',' << samples.front() << ','
       << samples[5] << ',' << samples.back() << ',' << checksum << '\n';
}
