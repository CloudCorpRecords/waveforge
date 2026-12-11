# BUILD REPORT — waveforge

Clean-room rebuild of `com.ihateaudio/ihateaudio` v0.3.0
(remote-only MCP server at `https://ihateaudio.com/mcp`), regenerated
2026-12-10 as a forwarding client for Publish Wave 38 (the
original build tree was deleted by the 2026-11-27 storage
cleanup; this tree was regenerated from the surviving spec
and parity fixture). Package: `@reneturcios/waveforge`
0.1.0, registry name `io.github.CloudCorpRecords/waveforge`.

## Surface built

Kept captured surface: **48 tools built** (the fixture authority; any spec-omitted tools are absent).

| Tool | Required fields as served |
|------|---------------------------|
| `audio_trimmer` | files |
| `audio_joiner` | files |
| `audio_splitter` | files |
| `silence_remover` | files |
| `fade_in_out` | files |
| `audio_reverser` | files |
| `audio_looper` | files |
| `crossfade_joiner` | files |
| `audio_converter` | files |
| `mp3_converter` | files |
| `wav_converter` | files |
| `m4a_converter` | files |
| `ogg_converter` | files |
| `flac_converter` | files |
| `video_to_audio` | files |
| `audio_compressor` | files |
| `sample_rate_converter` | files |
| `send_audio_on_whatsapp` | files |
| `send_audio_on_discord` | files |
| `send_audio_by_email` | files |
| `volume_booster` | files |
| `audio_normalizer` | files |
| `bass_booster` | files |
| `dynamic_compressor` | files |
| `stereo_to_mono` | files |
| `speed_changer` | files |
| `pitch_shifter` | files |
| `tempo_changer` | files |
| `slowed_reverb` | files |
| `nightcore_maker` | files |
| `voice_changer` | files |
| `reverb_adder` | files |
| `echo_adder` | files |
| `8d_audio_maker` | files |
| `equalizer` | files |
| `stereo_widener` | files |
| `ringtone_maker` | files |
| `android_ringtone_maker` | files |
| `bpm_detector` | files |
| `key_finder` | files |
| `loudness_meter` | files |
| `waveform_generator` | files |
| `vocal_remover` | files |
| `acapella_extractor` | files |
| `stem_splitter` | files |
| `audio_transcriber` | files |
| `subtitle_generator` | files |
| `noise_remover` | files |

Each served tool carries exactly the keys
`description, inputSchema, name, title`, exactly as captured. The tool literals
were generated programmatically from
`harness/fixtures/waveforge.json` by
`publish/wave38-work/gen_wave38.py` (parse + re-serialise,
template substitution into `src/forward.ts`) — never
retyped — and a post-generation check (the
registration-integrity test suite, plus the parity
harness) confirmed the served literals deep-equal the
fixture's 48 tool objects, in order. Tools are
registered via the MCP SDK low-level Server API
(`ListToolsRequestSchema` / `CallToolRequestSchema`
handlers), not McpServer+zod.

## Fixture conflicts

**None.** The spec and the fixture agree on the tools'
names, descriptions, required fields and property shapes.

## Labelled reconstructions (from the spec's Wire section)

- Upstream endpoint pinned: `https://ihateaudio.com/mcp`.
- Env override `UPSTREAM_BASE_URL` — labelled reconstruction.
- The registry record declares NO headers on the remote:
  no auth header is ever sent, under any environment.
  Tests assert that no `Authorization` header (and no
  `X-API-Key` header) is sent with an empty environment,
  with a key-style variable present, and with
  `AUTHORIZATION` / `API_KEY` variables present.
- Error rendering `waveforge error:` text for upstream
  failures — labelled reconstruction.
- Upstream results pass through verbatim, including
  `isError` and extra fields. tools/call is forwarded as
  streamable-HTTP JSON-RPC: initialize (protocolVersion
  `2025-03-26`) → notifications/initialized → tools/call,
  honouring `Mcp-Session-Id` when issued; plain-JSON and
  SSE replies are both parsed. The forwarding core takes
  an injectable fetch; tests stub the upstream — no live
  network calls in tests.

## Deviations

None beyond the regeneration itself: this tree was rebuilt from the surviving spec + fixture after the 2026-11-27 storage cleanup deleted the original build.

## Lockfile

- Route: generated clean from birth in the build dir with no
  `node_modules` and no pre-existing lockfile:
  `npm install --package-lock-only --ignore-scripts --offline`
  (Route 3), then node_modules populated with `npm ci`.
- Parses as JSON; `name` == `@reneturcios/waveforge`.
- Package entries: **128**.
- sha256: `5c8dc1a637a25175dff93ea293c72977eaded9257146c36b4d70fb2b61a8ae32`.

## server.json

- Description exactly: "Audio toolkit: trim, convert, normalize, separate stems, transcribe and measure audio files." — **92 characters**.
- npm package entry carries `"version": "0.1.0"`; the OCI entry
  (`ghcr.io/cloudcorprecords/waveforge:0.1.0`) carries **no**
  `version` field. Both entries carry packageArguments
  `[(type: positional, value: mcp)]` and transport stdio.
  Dockerfile (node:20-alpine, both stages) carries the label
  `io.modelcontextprotocol.server.name="io.github.CloudCorpRecords/waveforge"`.
  Container workflow `IMAGE` is `ghcr.io/cloudcorprecords/waveforge`
  and its smoke test asserts the server name `waveforge`.

## Verification (all run 2026-12-10, Publish Wave 38 prep + gates)

1. `npx tsc --noEmit` → exit 0.
2. `npm run build` → exit 0; real `dist/` produced (cli, forward,
   index, mcp, types — .js, .d.ts, .js.map each).
3. `node dist/cli.js --version` → `0.1.0` (covered by the CLI test suite).
4. `npm test` (fixture present) → **53 tests, 53 pass,
   0 fail, 0 skipped** (registration-integrity suite deep-equals the
   served tools/list against the fixture's 48 tools; plus session
   handling/reuse, env override, the no-Authorization-header assertions
   under every environment, verbatim argument forwarding and result
   pass-through including upstream isError, SSE parsing, error
   rendering, MCP-layer validation, and CLI behaviour).
5. In-tree repro (the exact 20 publish files in a scratch tree,
   fixture absent) → 49 pass, 0 fail, exactly
   4 fixture-guard skips.
6. Parity: `python3 harness/parity.py --original harness/fixtures/waveforge.json --rebuild "stdio:node builds/waveforge/dist/cli.js mcp" --out builds/waveforge/parity-out` -> **verdict PASS, parity 100.0** (48/48 identical, 0 missing, 0 extra). Output in `parity-out/`.
7. Fresh gates: mcpaudit PASS 100/100 grade
   A issues={} (info-only where present);
   mcpvet REVIEW risk 50
   findings ['CAP-ENV-NET', 'CAP-FS-NET'] — the standard pair
   ACCEPTED-WITH-RATIONALE under GATE-POLICY.md (network-API class:
   env evidence is the documented endpoint configuration read in
   src; filesystem and shell evidence solely in test files; network
   is workflow plumbing plus the src fetch to the documented
   upstream).

