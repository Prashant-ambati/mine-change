CXXFLAGS=-std=c++20 -O3 -Wall -Wextra -Werror
verify: verify.cpp kernel.hpp
	$(CXX) $(CXXFLAGS) verify.cpp -o verify
test: verify
	node --test
	node parity.mjs
bench: verify
	./verify bench
.PHONY: test bench
