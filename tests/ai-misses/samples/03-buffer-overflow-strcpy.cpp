/**
 * AI miss #03 — Unchecked copy into stack buffer.
 *
 * Symptom: strcpy from network-sized input into char[64].
 * Fix: strncpy + explicit bounds, or std::string / std::span.
 */
#include <iostream>
#include <cstring>

void process_user_input(const char* network_input) {
    char local_buffer[64];

    strcpy(local_buffer, network_input);  // BUG: CPP1 no bounds check

    std::cout << "Processing: " << local_buffer << std::endl;
}

int main() {
    process_user_input("A very long malicious input payload...");
    return 0;
}
