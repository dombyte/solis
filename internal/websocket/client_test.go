package websocket

import (
	"testing"
	"time"

	"github.com/stretchr/testify/assert"

	"github.com/dombyte/solis/internal/util/clocktest"
)

// A wall-clock jump must not make an active client look stale.
func TestClient_LastActivityKeepsMonotonicClock(t *testing.T) {
	c := &Client{clock: clocktest.New(time.Now())}
	c.touch()
	assert.Contains(t, c.lastActivity().String(), "m=")
}
