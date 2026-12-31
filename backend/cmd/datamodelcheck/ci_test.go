package main

import (
	"os"
	"testing"
)

// TestCheckerCIEntryPoint is the CI entry point of the data-model checker.
//
// The "Test" workflow's "Unit Tests" job runs `go test ./...` in backend on
// pull_request and on push to main, so this test produces the checker's
// verdict for every PR and every default-branch commit — the C9 contract
// ("PR과 기본 브랜치에서 돈다"). The checker's exit codes are mapped onto the
// test result as they are: violations (exit code 1) fail the test, and an
// undecidable judgment (exit code 2) fails it too, so an undecidable run
// shows up as a failure whatever the CI mode is.
func TestCheckerCIEntryPoint(t *testing.T) {
	rep, err := run("../../..")
	if err != nil {
		t.Fatalf("checker undecidable (checker exit code 2): %v", err)
	}
	if len(rep.Violations) > 0 {
		printReport(os.Stdout, rep)
		for _, v := range rep.Violations {
			t.Errorf("invariant %d violated: %s %s (expected %s)", v.Invariant, v.Kind, v.Item, v.Expected)
		}
	}
	if rep.Tables == 0 {
		t.Fatal("checker observed no table")
	}
}
