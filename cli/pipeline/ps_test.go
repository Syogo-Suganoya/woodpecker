// Copyright 2026 Woodpecker Authors
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

package pipeline

import (
	"bytes"
	"io"
	"net/http"
	"net/http/httptest"
	"testing"

	"charm.land/lipgloss/v2"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"github.com/urfave/cli/v3"
)

func TestPipelinePsNoColorWithoutTerminal(t *testing.T) {
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_, _ = io.WriteString(w, `{"number":1,"workflows":[{"name":"build","children":[{"pid":2,"name":"test","state":"success"}]}]}`)
	}))
	defer server.Close()

	var out bytes.Buffer
	orig := lipgloss.Writer
	defer func() { lipgloss.Writer = orig }()
	writer := *orig
	writer.Forward = &out
	writer.Profile = 0 // same handling as an output that is not a terminal
	lipgloss.Writer = &writer

	cmd := &cli.Command{
		Flags: []cli.Flag{
			&cli.StringFlag{Name: "server", Value: server.URL},
			&cli.StringFlag{Name: "token", Value: "token"},
		},
		Commands: []*cli.Command{pipelinePsCmd},
	}
	require.NoError(t, cmd.Run(t.Context(), []string{"woodpecker-cli", "ps", "1", "1"}))

	assert.Contains(t, out.String(), "build > test (#2):\nStep: test\n")
	assert.NotContains(t, out.String(), "\x1b")
}
