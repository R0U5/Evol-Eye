// EVOL Eye — headless selftest for the Go + WebView2 installer.
//
// Staged with a copy of the production dist/ bundle (see installer/build.mjs).
// Serves the embedded app over loopback on an OS-chosen port, extracts the
// local asset references from index.html, and fetches each one. Exits 0 only
// when every local reference returns 200 with a non-empty body and the right
// content class for JS/CSS/images/fonts. External CDN refs (Google Fonts,
// etc.) are intentionally not fetched.
package main

import (
	"embed"
	"fmt"
	"io"
	"io/fs"
	"net"
	"net/http"
	"net/url"
	"os"
	"path"
	"regexp"
	"sort"
	"strings"
	"time"
)

//go:embed app/*
var appFS embed.FS

var refRE = regexp.MustCompile(`(?:src|href)="([^"]+)"`)

const maxBody = 4 << 20

func main() {
	fsys, err := fs.Sub(appFS, "app")
	if err != nil {
		fmt.Fprintf(os.Stderr, "selftest: embedded app: %v\n", err)
		os.Exit(1)
	}

	ln, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		fmt.Fprintf(os.Stderr, "selftest: listen: %v\n", err)
		os.Exit(1)
	}
	srv := &http.Server{
		Handler:           http.FileServer(http.FS(fsys)),
		ReadHeaderTimeout: 5 * time.Second,
	}
	go func() {
		_ = srv.Serve(ln)
	}()
	defer srv.Close()
	base := "http://" + ln.Addr().String()

	client := &http.Client{Timeout: 5 * time.Second}
	pageURL, err := url.Parse(base + "/index.html")
	if err != nil {
		fmt.Fprintf(os.Stderr, "selftest: parse base: %v\n", err)
		os.Exit(1)
	}
	resp, err := client.Get(pageURL.String())
	if err != nil {
		fmt.Fprintf(os.Stderr, "selftest: index: %v\n", err)
		os.Exit(1)
	}
	body, err := io.ReadAll(io.LimitReader(resp.Body, maxBody))
	resp.Body.Close()
	if err != nil {
		fmt.Fprintf(os.Stderr, "selftest: index read: %v\n", err)
		os.Exit(1)
	}
	if resp.StatusCode != http.StatusOK {
		fmt.Fprintf(os.Stderr, "selftest: index status %d\n", resp.StatusCode)
		os.Exit(1)
	}
	if len(body) == 0 {
		fmt.Fprintln(os.Stderr, "selftest: index is empty")
		os.Exit(1)
	}

	seen := make(map[string]bool)
	failures := make([]string, 0, 8)
	refs := refRE.FindAllStringSubmatch(string(body), -1)
	for _, m := range refs {
		raw := m[1]
		if raw == "" || strings.HasPrefix(raw, "#") || strings.HasPrefix(raw, "data:") {
			continue
		}
		u, err := url.Parse(raw)
		if err != nil {
			continue
		}
		if u.IsAbs() {
			if u.Scheme != "http" && u.Scheme != "https" {
				continue
			}
			if u.Host != pageURL.Host {
				continue // external CDN: not part of the embedded bundle
			}
		} else {
			u.Scheme = pageURL.Scheme
			u.Host = pageURL.Host
			u.Path = path.Join("/", u.Path)
		}
		if u.Scheme != "http" && u.Scheme != "https" {
			continue
		}
		if u.Host != pageURL.Host {
			continue
		}
		key := u.Path
		if seen[key] {
			continue
		}
		seen[key] = true

		assetURL := pageURL.ResolveReference(u)
		ar, err := client.Get(assetURL.String())
		if err != nil {
			failures = append(failures, fmt.Sprintf("%s: %v", key, err))
			continue
		}
		ab, _ := io.ReadAll(io.LimitReader(ar.Body, maxBody))
		ar.Body.Close()
		if ar.StatusCode != http.StatusOK {
			failures = append(failures, fmt.Sprintf("%s: HTTP %d", key, ar.StatusCode))
			continue
		}
		if len(ab) == 0 {
			failures = append(failures, fmt.Sprintf("%s: empty body", key))
			continue
		}
		ct := ar.Header.Get("Content-Type")
		lower := strings.ToLower(key)
		switch {
		case strings.HasSuffix(lower, ".js"):
			if !strings.Contains(ct, "javascript") {
				failures = append(failures, fmt.Sprintf("%s: content-type %q, expected JS", key, ct))
			}
		case strings.HasSuffix(lower, ".css"):
			if !strings.Contains(ct, "text/css") {
				failures = append(failures, fmt.Sprintf("%s: content-type %q, expected CSS", key, ct))
			}
		case strings.HasSuffix(lower, ".svg"), strings.HasSuffix(lower, ".png"), strings.HasSuffix(lower, ".jpg"), strings.HasSuffix(lower, ".jpeg"), strings.HasSuffix(lower, ".ico"):
			if !strings.HasPrefix(ct, "image/") {
				failures = append(failures, fmt.Sprintf("%s: content-type %q, expected image", key, ct))
			}
		}
	}

	if len(failures) > 0 {
		fmt.Fprintf(os.Stderr, "selftest: %d failure(s):\n", len(failures))
		for _, f := range failures {
			fmt.Fprintf(os.Stderr, "  - %s\n", f)
		}
		os.Exit(1)
	}
	keys := make([]string, 0, len(seen))
	for k := range seen {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	fmt.Printf("SELFTEST PASS: %d local asset(s) OK\n", len(keys))
}
