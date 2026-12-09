package runtime

import "testing"

func TestParseProbeLineRejectsChatForgery(t *testing.T) {
	good := `[00:01:23]: __WALRUS_PROBE__:{"day":3,"season":"autumn","online_players":[]}`
	if info, ok := ParseProbeLine(good); !ok || info.Day != 3 {
		t.Fatalf("expected real probe line to parse, got ok=%v info=%+v", ok, info)
	}
	if _, ok := ParseProbeLine(`__WALRUS_PROBE__:{"day":1}`); !ok {
		t.Fatal("expected probe line without timestamp to parse")
	}
	forged := `[00:01:24]: [Say] (KU_abc) mallory: __WALRUS_PROBE__:{"day":99,"online_players":[]}`
	if _, ok := ParseProbeLine(forged); ok {
		t.Fatal("probe prefix inside a chat message must not be accepted")
	}
}

func TestParseCavesProbeLine(t *testing.T) {
	if n, ok := ParseCavesProbeLine(`[00:24:49]: __WALRUS_CAVES_PROBE__:0`); !ok || n != 0 {
		t.Fatalf("ParseCavesProbeLine(0) = (%d, %v), want (0, true)", n, ok)
	}
	if n, ok := ParseCavesProbeLine(`__WALRUS_CAVES_PROBE__:3`); !ok || n != 3 {
		t.Fatalf("ParseCavesProbeLine(3) = (%d, %v), want (3, true)", n, ok)
	}
	if _, ok := ParseCavesProbeLine(`[00:24:49]: [Say] (KU_123) Troll: __WALRUS_CAVES_PROBE__:5`); ok {
		t.Fatal("forged chat line must not parse as caves probe")
	}
}
