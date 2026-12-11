import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ErrorCode, McpError } from "@modelcontextprotocol/sdk/types.js";
import {
  WaveforgeClient,
  callTool,
  createClient,
  DEFAULT_ENDPOINT_URL,
  isKnownTool,
  parseRpcBody,
  PROTOCOL_VERSION,
  TOOL_DEFS,
  TOOL_NAMES,
  VERSION,
} from "../src/forward.js";
import { handleCallTool } from "../src/mcp.js";
import type {
  FetchFn,
  FetchResponseLike,
  ToolDef,
  ToolResult,
} from "../src/types.js";

/**
 * Every test runs against a stubbed JSON-RPC upstream that
 * implements the streamable-HTTP session flow
 * (initialize -> notifications/initialized -> tools/call):
 * no live network, and the real upstream endpoint is
 * never contacted.
 */

const FIXTURE_URL = new URL(
  "../../../harness/fixtures/waveforge.json",
  import.meta.url,
);
const FIXTURE_AVAILABLE = existsSync(FIXTURE_URL);
const fixture = (
  FIXTURE_AVAILABLE
    ? JSON.parse(readFileSync(FIXTURE_URL, "utf-8"))
    : { tools: [] }
) as {
  tools: ToolDef[];
};
/**
 * Publish-survival guard: the parity fixture lives in the
 * build harness, outside the published repo tree, so
 * fixture-dependent tests skip cleanly when it is absent;
 * with the fixture present they run in full, with no skips.
 */
function skipWithoutFixture(t: {
  skip: (message: string) => void;
}): boolean {
  if (FIXTURE_AVAILABLE) return false;
  t.skip("parity fixture lives in the build harness, not the repo tree");
  return true;
}

const ALL_TOOLS: string[] = ["audio_trimmer", "audio_joiner", "audio_splitter", "silence_remover", "fade_in_out", "audio_reverser", "audio_looper", "crossfade_joiner", "audio_converter", "mp3_converter", "wav_converter", "m4a_converter", "ogg_converter", "flac_converter", "video_to_audio", "audio_compressor", "sample_rate_converter", "send_audio_on_whatsapp", "send_audio_on_discord", "send_audio_by_email", "volume_booster", "audio_normalizer", "bass_booster", "dynamic_compressor", "stereo_to_mono", "speed_changer", "pitch_shifter", "tempo_changer", "slowed_reverb", "nightcore_maker", "voice_changer", "reverb_adder", "echo_adder", "8d_audio_maker", "equalizer", "stereo_widener", "ringtone_maker", "android_ringtone_maker", "bpm_detector", "key_finder", "loudness_meter", "waveform_generator", "vocal_remover", "acapella_extractor", "stem_splitter", "audio_transcriber", "subtitle_generator", "noise_remover"];
const FIRST = ALL_TOOLS[0];
const SAMPLE_ARGS: Record<string, Record<string, unknown>> = {
  "audio_trimmer": {
    "files": [
      "a",
      "b"
    ]
  },
  "audio_joiner": {
    "files": [
      "a",
      "b"
    ]
  },
  "audio_splitter": {
    "files": [
      "a",
      "b"
    ]
  },
  "silence_remover": {
    "files": [
      "a",
      "b"
    ]
  },
  "fade_in_out": {
    "files": [
      "a",
      "b"
    ]
  },
  "audio_reverser": {
    "files": [
      "a",
      "b"
    ]
  },
  "audio_looper": {
    "files": [
      "a",
      "b"
    ]
  },
  "crossfade_joiner": {
    "files": [
      "a",
      "b"
    ]
  },
  "audio_converter": {
    "files": [
      "a",
      "b"
    ]
  },
  "mp3_converter": {
    "files": [
      "a",
      "b"
    ]
  },
  "wav_converter": {
    "files": [
      "a",
      "b"
    ]
  },
  "m4a_converter": {
    "files": [
      "a",
      "b"
    ]
  },
  "ogg_converter": {
    "files": [
      "a",
      "b"
    ]
  },
  "flac_converter": {
    "files": [
      "a",
      "b"
    ]
  },
  "video_to_audio": {
    "files": [
      "a",
      "b"
    ]
  },
  "audio_compressor": {
    "files": [
      "a",
      "b"
    ]
  },
  "sample_rate_converter": {
    "files": [
      "a",
      "b"
    ]
  },
  "send_audio_on_whatsapp": {
    "files": [
      "a",
      "b"
    ]
  },
  "send_audio_on_discord": {
    "files": [
      "a",
      "b"
    ]
  },
  "send_audio_by_email": {
    "files": [
      "a",
      "b"
    ]
  },
  "volume_booster": {
    "files": [
      "a",
      "b"
    ]
  },
  "audio_normalizer": {
    "files": [
      "a",
      "b"
    ]
  },
  "bass_booster": {
    "files": [
      "a",
      "b"
    ]
  },
  "dynamic_compressor": {
    "files": [
      "a",
      "b"
    ]
  },
  "stereo_to_mono": {
    "files": [
      "a",
      "b"
    ]
  },
  "speed_changer": {
    "files": [
      "a",
      "b"
    ]
  },
  "pitch_shifter": {
    "files": [
      "a",
      "b"
    ]
  },
  "tempo_changer": {
    "files": [
      "a",
      "b"
    ]
  },
  "slowed_reverb": {
    "files": [
      "a",
      "b"
    ]
  },
  "nightcore_maker": {
    "files": [
      "a",
      "b"
    ]
  },
  "voice_changer": {
    "files": [
      "a",
      "b"
    ]
  },
  "reverb_adder": {
    "files": [
      "a",
      "b"
    ]
  },
  "echo_adder": {
    "files": [
      "a",
      "b"
    ]
  },
  "8d_audio_maker": {
    "files": [
      "a",
      "b"
    ]
  },
  "equalizer": {
    "files": [
      "a",
      "b"
    ]
  },
  "stereo_widener": {
    "files": [
      "a",
      "b"
    ]
  },
  "ringtone_maker": {
    "files": [
      "a",
      "b"
    ]
  },
  "android_ringtone_maker": {
    "files": [
      "a",
      "b"
    ]
  },
  "bpm_detector": {
    "files": [
      "a",
      "b"
    ]
  },
  "key_finder": {
    "files": [
      "a",
      "b"
    ]
  },
  "loudness_meter": {
    "files": [
      "a",
      "b"
    ]
  },
  "waveform_generator": {
    "files": [
      "a",
      "b"
    ]
  },
  "vocal_remover": {
    "files": [
      "a",
      "b"
    ]
  },
  "acapella_extractor": {
    "files": [
      "a",
      "b"
    ]
  },
  "stem_splitter": {
    "files": [
      "a",
      "b"
    ]
  },
  "audio_transcriber": {
    "files": [
      "a",
      "b"
    ]
  },
  "subtitle_generator": {
    "files": [
      "a",
      "b"
    ]
  },
  "noise_remover": {
    "files": [
      "a",
      "b"
    ]
  }
};
const EXPECTED_REQUIRED: Record<string, string[]> = {"audio_trimmer": ["files"], "audio_joiner": ["files"], "audio_splitter": ["files"], "silence_remover": ["files"], "fade_in_out": ["files"], "audio_reverser": ["files"], "audio_looper": ["files"], "crossfade_joiner": ["files"], "audio_converter": ["files"], "mp3_converter": ["files"], "wav_converter": ["files"], "m4a_converter": ["files"], "ogg_converter": ["files"], "flac_converter": ["files"], "video_to_audio": ["files"], "audio_compressor": ["files"], "sample_rate_converter": ["files"], "send_audio_on_whatsapp": ["files"], "send_audio_on_discord": ["files"], "send_audio_by_email": ["files"], "volume_booster": ["files"], "audio_normalizer": ["files"], "bass_booster": ["files"], "dynamic_compressor": ["files"], "stereo_to_mono": ["files"], "speed_changer": ["files"], "pitch_shifter": ["files"], "tempo_changer": ["files"], "slowed_reverb": ["files"], "nightcore_maker": ["files"], "voice_changer": ["files"], "reverb_adder": ["files"], "echo_adder": ["files"], "8d_audio_maker": ["files"], "equalizer": ["files"], "stereo_widener": ["files"], "ringtone_maker": ["files"], "android_ringtone_maker": ["files"], "bpm_detector": ["files"], "key_finder": ["files"], "loudness_meter": ["files"], "waveform_generator": ["files"], "vocal_remover": ["files"], "acapella_extractor": ["files"], "stem_splitter": ["files"], "audio_transcriber": ["files"], "subtitle_generator": ["files"], "noise_remover": ["files"]};

const SAMPLE_RESULT = {
  content: [{ type: "text", text: "{\"ok\":true}" }],
  structuredContent: { ok: true },
};

interface Captured {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

interface FakeOptions {
  callResult?: Record<string, unknown>;
  callBodyText?: string;
  callError?: Record<string, unknown>;
  callStatus?: number;
  initError?: Record<string, unknown>;
  throwOn?: "initialize" | "tools/call";
  sessionId?: string | null;
  hangOnCall?: boolean;
  sse?: boolean;
}

function makeResponse(
  status: number,
  bodyText: string,
  headers: Record<string, string> = {},
): FetchResponseLike {
  const lowered = new Map(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
  );
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name: string) => lowered.get(name.toLowerCase()) ?? null },
    text: async () => bodyText,
  };
}

function jsonResponse(
  status: number,
  payload: unknown,
  headers: Record<string, string> = {},
) {
  return makeResponse(status, JSON.stringify(payload), headers);
}

function makeUpstream(options: FakeOptions = {}): {
  fetchFn: FetchFn;
  calls: Captured[];
} {
  const calls: Captured[] = [];
  const fetchFn: FetchFn = async (url, init) => {
    const body = JSON.parse(init?.body ?? "{}") as Record<string, unknown>;
    calls.push({ url, headers: init?.headers ?? {}, body });
    const method = body.method as string;
    if (options.throwOn === method) throw new Error("socket hang up");
    if (method === "initialize") {
      if (options.initError !== undefined) {
        return jsonResponse(200, {
          jsonrpc: "2.0",
          id: body.id,
          error: options.initError,
        });
      }
      const headers: Record<string, string> = {};
      const sessionId =
        options.sessionId === undefined ? "sess-abc" : options.sessionId;
      if (sessionId !== null) headers["mcp-session-id"] = sessionId;
      return jsonResponse(
        200,
        {
          jsonrpc: "2.0",
          id: body.id,
          result: {
            protocolVersion: PROTOCOL_VERSION,
            capabilities: {},
            serverInfo: { name: "upstream-stub", version: "0.0.0" },
          },
        },
        headers,
      );
    }
    if (method === "notifications/initialized") {
      return makeResponse(202, "");
    }
    if (method === "tools/call") {
      if (options.hangOnCall) {
        return new Promise<FetchResponseLike>((_resolve, reject) => {
          const signal = init?.signal;
          if (signal) {
            if (signal.aborted) {
              reject(new Error("aborted"));
              return;
            }
            signal.addEventListener("abort", () => reject(new Error("aborted")));
          }
        });
      }
      if (options.callBodyText !== undefined) {
        return makeResponse(options.callStatus ?? 200, options.callBodyText);
      }
      if (options.callError !== undefined) {
        return jsonResponse(200, {
          jsonrpc: "2.0",
          id: body.id,
          error: options.callError,
        });
      }
      const result = options.callResult ?? SAMPLE_RESULT;
      const payload = { jsonrpc: "2.0", id: body.id, result };
      if (options.sse) {
        return makeResponse(
          200,
          `event: message\ndata: ${JSON.stringify(payload)}\n\n`,
        );
      }
      return jsonResponse(options.callStatus ?? 200, payload);
    }
    return jsonResponse(200, {});
  };
  return { fetchFn, calls };
}

function stubClient(options: FakeOptions = {}, extra: Record<string, unknown> = {}) {
  const upstream = makeUpstream(options);
  const c = new WaveforgeClient({
    fetchFn: upstream.fetchFn,
    env: {},
    ...extra,
  });
  return { client: c, calls: upstream.calls };
}

function textOf(result: ToolResult): string {
  const content = result.content as Array<{ type: string; text: string }>;
  return content[0].text;
}

function methods(calls: Captured[]): string[] {
  return calls.map((c) => c.body.method as string);
}

function schemaOf(tool: ToolDef): Record<string, any> {
  return tool.inputSchema as Record<string, any>;
}

function defOf(name: string): ToolDef {
  const def = TOOL_DEFS.find((t) => t.name === name);
  assert.ok(def !== undefined, `missing tool def ${name}`);
  return def;
}

/* ------------------------------------------------------------------ */

describe("registration integrity (full captured surface)", () => {
  it("serves exactly the fixture's tools, deep-equal, in order", (t) => {
    if (skipWithoutFixture(t)) return;
    assert.equal(fixture.tools.length, ALL_TOOLS.length);
    assert.deepEqual(TOOL_DEFS, fixture.tools);
  });

  it("serves the tool names in fixture order", () => {
    assert.deepEqual(TOOL_NAMES, ALL_TOOLS);
  });

  it("carries exactly the fixture's keys on every tool", (t) => {
    if (skipWithoutFixture(t)) return;
    for (let i = 0; i < TOOL_DEFS.length; i++) {
      assert.deepEqual(
        Object.keys(TOOL_DEFS[i]).sort(),
        Object.keys(fixture.tools[i]).sort(),
      );
    }
  });

  it("carries the fixture's titles verbatim", () => {
    assert.deepEqual(
      TOOL_DEFS.map((t) => t.title),
      [
  "Audio Trimmer",
  "Audio Joiner",
  "Audio Splitter",
  "Silence Remover",
  "Fade In Out",
  "Audio Reverser",
  "Audio Looper",
  "Crossfade Joiner",
  "Audio Converter",
  "MP3 Converter",
  "WAV Converter",
  "M4A Converter",
  "OGG Converter",
  "FLAC Converter",
  "Video To Audio",
  "Audio Compressor",
  "Sample Rate Converter",
  "Send Audio On Whatsapp",
  "Send Audio On Discord",
  "Send Audio By Email",
  "Volume Booster",
  "Audio Normalizer",
  "Bass Booster",
  "Dynamic Compressor",
  "Stereo To Mono",
  "Speed Changer",
  "Pitch Shifter",
  "Tempo Changer",
  "Slowed Reverb",
  "Nightcore Maker",
  "Voice Changer",
  "Reverb Adder",
  "Echo Adder",
  "8D Audio Maker",
  "Equalizer",
  "Stereo Widener",
  "Ringtone Maker",
  "Android Ringtone Maker",
  "BPM Detector",
  "Key Finder",
  "Loudness Meter",
  "Waveform Generator",
  "Vocal Remover",
  "Acapella Extractor",
  "Stem Splitter",
  "Audio Transcriber",
  "Subtitle Generator",
  "Noise Remover"
],
    );
  });

  it("carries the fixture's descriptions verbatim", (t) => {
    if (skipWithoutFixture(t)) return;
    for (let i = 0; i < TOOL_DEFS.length; i++) {
      assert.equal(TOOL_DEFS[i].description, fixture.tools[i].description);
    }
  });

  it("carries the fixture's required fields per tool", () => {
    for (const name of ALL_TOOLS) {
      assert.deepEqual(
        schemaOf(defOf(name)).required ?? [],
        EXPECTED_REQUIRED[name] ?? [],
      );
    }
  });

  it("carries every fixture property, in order, for every tool", (t) => {
    if (skipWithoutFixture(t)) return;
    for (let i = 0; i < TOOL_DEFS.length; i++) {
      const served = Object.keys(schemaOf(TOOL_DEFS[i]).properties ?? {});
      const expected = Object.keys(schemaOf(fixture.tools[i]).properties ?? {});
      assert.deepEqual(served, expected);
    }
  });

  it("isKnownTool recognises every tool and rejects others", () => {
    for (const name of ALL_TOOLS) assert.equal(isKnownTool(name), true);
    assert.equal(isKnownTool("not_a_tool"), false);
    assert.equal(isKnownTool(""), false);
  });
});

/* ------------------------------------------------------------------ */

describe("session establishment and reuse", () => {
  it("runs initialize, notifications/initialized, then tools/call in order", async () => {
    const { client: c, calls } = stubClient();
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, undefined);
    assert.deepEqual(methods(calls), [
      "initialize",
      "notifications/initialized",
      "tools/call",
    ]);
    assert.ok(calls.every((call) => call.url === DEFAULT_ENDPOINT_URL));
    assert.equal(DEFAULT_ENDPOINT_URL, "https://ihateaudio.com/mcp");
    for (const call of calls) {
      assert.equal(call.headers["Content-Type"], "application/json");
      assert.equal(call.headers["Accept"], "application/json, text/event-stream");
    }
    assert.equal(calls[0].headers["Mcp-Session-Id"], undefined);
    assert.equal(calls[1].headers["Mcp-Session-Id"], "sess-abc");
    assert.equal(calls[2].headers["Mcp-Session-Id"], "sess-abc");
  });

  it("sends clientInfo name waveforge and the pinned protocol version on initialize", async () => {
    const { client: c, calls } = stubClient();
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    const initParams = calls[0].body.params as Record<string, unknown>;
    assert.equal(initParams.protocolVersion, PROTOCOL_VERSION);
    assert.equal(PROTOCOL_VERSION, "2025-03-26");
    assert.deepEqual(initParams.capabilities, {});
    assert.deepEqual(initParams.clientInfo, { name: "waveforge", version: VERSION });
  });

  it("establishes the session lazily once and reuses it on later calls", async () => {
    const { client: c, calls } = stubClient();
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    await c.callTool(ALL_TOOLS[ALL_TOOLS.length - 1], SAMPLE_ARGS[ALL_TOOLS[ALL_TOOLS.length - 1]]);
    assert.deepEqual(methods(calls), [
      "initialize",
      "notifications/initialized",
      "tools/call",
      "tools/call",
    ]);
    assert.equal(calls[3].headers["Mcp-Session-Id"], "sess-abc");
    assert.notEqual(calls[2].body.id, calls[3].body.id);
  });

  it("sends no session header when the upstream issues none", async () => {
    const { client: c, calls } = stubClient({ sessionId: null });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, undefined);
    assert.ok(calls.every((call) => call.headers["Mcp-Session-Id"] === undefined));
  });

  it("honours the UPSTREAM_BASE_URL env override", async () => {
    const upstream = makeUpstream();
    const c = new WaveforgeClient({
      fetchFn: upstream.fetchFn,
      env: { UPSTREAM_BASE_URL: "https://staging.example.com/mcp" },
    });
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.ok(
      upstream.calls.every((call) => call.url === "https://staging.example.com/mcp"),
    );
  });

  it("honours an explicit url override over the default endpoint", async () => {
    const upstream = makeUpstream();
    const c = createClient({
      fetchFn: upstream.fetchFn,
      env: {},
      url: "https://alt.example.com/mcp",
    });
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.ok(upstream.calls.every((call) => call.url === "https://alt.example.com/mcp"));
  });

  it("prefers an explicit url override over the env override", async () => {
    const upstream = makeUpstream();
    const c = createClient({
      fetchFn: upstream.fetchFn,
      env: { UPSTREAM_BASE_URL: "https://env.example.com/mcp" },
      url: "https://explicit.example.com/mcp",
    });
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.ok(
      upstream.calls.every((call) => call.url === "https://explicit.example.com/mcp"),
    );
  });

  it("falls back to the pinned endpoint when the env override is blank", async () => {
    const upstream = makeUpstream();
    const c = new WaveforgeClient({
      fetchFn: upstream.fetchFn,
      env: { UPSTREAM_BASE_URL: "   " },
    });
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.ok(upstream.calls.every((call) => call.url === DEFAULT_ENDPOINT_URL));
  });
});

/* ------------------------------------------------------------------ */

describe("no auth header is ever sent (record declares NO headers)", () => {
  it("sends no Authorization header when the environment is empty", async () => {
    const { client: c, calls } = stubClient();
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(calls.length, 3);
    assert.ok(calls.every((call) => call.headers["Authorization"] === undefined));
  });

  it("sends no Authorization header even when a UPSTREAM_BASE_URL_API_KEY-style env var is present", async () => {
    const upstream = makeUpstream();
    const c = new WaveforgeClient({
      fetchFn: upstream.fetchFn,
      env: { UPSTREAM_BASE_URL_API_KEY: "some-key-42" },
    });
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.ok(
      upstream.calls.every((call) => call.headers["Authorization"] === undefined),
    );
  });

  it("sends no Authorization header even when AUTHORIZATION / API_KEY env vars are present", async () => {
    const upstream = makeUpstream();
    const c = new WaveforgeClient({
      fetchFn: upstream.fetchFn,
      env: { AUTHORIZATION: "Bearer <redacted>", API_KEY: "y", UPSTREAM_BASE_URL_TOKEN: "z" },
    });
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.ok(
      upstream.calls.every((call) => call.headers["Authorization"] === undefined),
    );
  });

  it("never sends an X-API-Key header either", async () => {
    const upstream = makeUpstream();
    const c = new WaveforgeClient({
      fetchFn: upstream.fetchFn,
      env: { UPSTREAM_BASE_URL_API_KEY: "some-key-42" },
    });
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.ok(upstream.calls.every((call) => call.headers["X-API-Key"] === undefined));
  });

  it("sends only Content-Type, Accept and (when issued) Mcp-Session-Id headers", async () => {
    const { client: c, calls } = stubClient();
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.deepEqual(Object.keys(calls[0].headers).sort(), [
      "Accept",
      "Content-Type",
    ]);
    assert.deepEqual(Object.keys(calls[2].headers).sort(), [
      "Accept",
      "Content-Type",
      "Mcp-Session-Id",
    ]);
  });
});

/* ------------------------------------------------------------------ */

describe("tools/call forwarding", () => {
  it("forwards a call verbatim under the tool's own name", async () => {
    const { client: c, calls } = stubClient();
    await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    const params = calls[2].body.params as Record<string, unknown>;
    assert.equal(params.name, FIRST);
    assert.deepEqual(params.arguments, SAMPLE_ARGS[FIRST]);
  });

  it("forwards every captured tool under its own name with its sample arguments", async () => {
    const upstream = makeUpstream();
    const c = createClient({ fetchFn: upstream.fetchFn, env: {} });
    for (const name of ALL_TOOLS) {
      const out = await c.callTool(name, SAMPLE_ARGS[name]);
      assert.equal(out.isError, undefined);
      const params = upstream.calls[upstream.calls.length - 1].body.params as Record<string, unknown>;
      assert.equal(params.name, name);
      assert.deepEqual(params.arguments, SAMPLE_ARGS[name]);
    }
  });

  it("passes the upstream result through verbatim, including extra fields", async () => {
    const { client: c } = stubClient();
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.deepEqual(out, SAMPLE_RESULT);
  });

  it("passes an upstream isError result through untouched", async () => {
    const upstreamResult = {
      content: [{ type: "text", text: "upstream refused" }],
      isError: true,
    };
    const { client: c } = stubClient({ callResult: upstreamResult });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.deepEqual(out, upstreamResult);
  });

  it("reads an SSE-framed tools/call response", async () => {
    const { client: c } = stubClient({ sse: true });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, undefined);
    assert.deepEqual(out, SAMPLE_RESULT);
  });

  it("the one-shot callTool helper forwards under the right tool name", async () => {
    const upstream = makeUpstream();
    const out = await callTool(
      FIRST,
      SAMPLE_ARGS[FIRST],
      { fetchFn: upstream.fetchFn, env: {} },
    );
    assert.equal(out.isError, undefined);
    const params = upstream.calls[2].body.params as Record<string, unknown>;
    assert.equal(params.name, FIRST);
    assert.deepEqual(params.arguments, SAMPLE_ARGS[FIRST]);
  });
});

/* ------------------------------------------------------------------ */

describe("upstream failures surface as waveforge error text", () => {
  it("maps a JSON-RPC error to `waveforge error: <message>`", async () => {
    const { client: c } = stubClient({
      callError: { code: -32000, message: "upstream broke" },
    });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, true);
    assert.equal(textOf(out), "waveforge error: upstream broke");
  });

  it("maps an initialize JSON-RPC error to waveforge error text", async () => {
    const { client: c } = stubClient({
      initError: { code: -32600, message: "bad initialize" },
    });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, true);
    assert.equal(textOf(out), "waveforge error: bad initialize");
  });

  it("maps an unparseable upstream response to a malformed-response error", async () => {
    const { client: c } = stubClient({ callBodyText: "<html>oops</html>" });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, true);
    assert.equal(textOf(out), "waveforge error: malformed response");
  });

  it("maps a response with no result object to a malformed-response error", async () => {
    const { client: c } = stubClient({
      callBodyText: '{"jsonrpc":"2.0","id":3,"result":null}',
    });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, true);
    assert.equal(textOf(out), "waveforge error: malformed response");
  });

  it("maps a non-2xx upstream status to waveforge error text", async () => {
    const { client: c } = stubClient({ callBodyText: "internal error", callStatus: 500 });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, true);
    assert.equal(textOf(out), "waveforge error: HTTP 500");
  });

  it("maps a throwing fetch to waveforge error text", async () => {
    const { client: c } = stubClient({ throwOn: "tools/call" });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, true);
    assert.match(textOf(out), /^waveforge error: /);
  });

  it("maps a throwing initialize fetch to waveforge error text", async () => {
    const { client: c } = stubClient({ throwOn: "initialize" });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, true);
    assert.equal(textOf(out), "waveforge error: socket hang up");
  });

  it("maps a timed-out call to waveforge error text", async () => {
    const { client: c } = stubClient({ hangOnCall: true }, { timeoutMs: 20 });
    const out = await c.callTool(FIRST, SAMPLE_ARGS[FIRST]);
    assert.equal(out.isError, true);
    assert.match(textOf(out), /^waveforge error: /);
  });
});

/* ------------------------------------------------------------------ */

describe("parseRpcBody", () => {
  it("parses plain JSON and picks the message with the matching id", () => {
    const body = '{"jsonrpc":"2.0","id":7,"result":{"ok":true}}';
    assert.deepEqual(parseRpcBody(body, 7), {
      jsonrpc: "2.0",
      id: 7,
      result: { ok: true },
    });
  });

  it("parses SSE data lines", () => {
    const body =
      'event: message\ndata: {"jsonrpc":"2.0","id":2,"result":{"ok":true}}\n\n';
    assert.deepEqual(parseRpcBody(body, 2), {
      jsonrpc: "2.0",
      id: 2,
      result: { ok: true },
    });
  });

  it("picks the matching id among several SSE messages", () => {
    const body =
      'data: {"jsonrpc":"2.0","id":1,"result":{"n":1}}\n\n' +
      'data: {"jsonrpc":"2.0","id":2,"result":{"n":2}}\n\n';
    assert.deepEqual(parseRpcBody(body, 2), {
      jsonrpc: "2.0",
      id: 2,
      result: { n: 2 },
    });
  });

  it("ignores the SSE [DONE] sentinel", () => {
    const body =
      'data: {"jsonrpc":"2.0","id":4,"result":{"ok":true}}\ndata: [DONE]\n';
    assert.deepEqual(parseRpcBody(body, 4), {
      jsonrpc: "2.0",
      id: 4,
      result: { ok: true },
    });
  });

  it("returns null for empty and unparseable bodies", () => {
    assert.equal(parseRpcBody(""), null);
    assert.equal(parseRpcBody("not json at all"), null);
    assert.equal(parseRpcBody("[1,2,3]"), null);
  });
});

/* ------------------------------------------------------------------ */

describe("MCP layer validation", () => {
  it("rejects an unknown tool with MethodNotFound before any network hop", async () => {
    const upstream = makeUpstream();
    const c = createClient({ fetchFn: upstream.fetchFn, env: {} });
    await assert.rejects(
      () => handleCallTool(c, "not_a_tool", {}),
      (err: unknown) =>
        err instanceof McpError && err.code === ErrorCode.MethodNotFound,
    );
    assert.equal(upstream.calls.length, 0);
  });

  it("rejects array arguments with InvalidParams before any network hop", async () => {
    const upstream = makeUpstream();
    const c = createClient({ fetchFn: upstream.fetchFn, env: {} });
    await assert.rejects(
      () => handleCallTool(c, FIRST, ["nope"]),
      (err: unknown) =>
        err instanceof McpError && err.code === ErrorCode.InvalidParams,
    );
    assert.equal(upstream.calls.length, 0);
  });

  it("rejects string arguments with InvalidParams before any network hop", async () => {
    const upstream = makeUpstream();
    const c = createClient({ fetchFn: upstream.fetchFn, env: {} });
    await assert.rejects(
      () => handleCallTool(c, FIRST, "a=1"),
      (err: unknown) =>
        err instanceof McpError && err.code === ErrorCode.InvalidParams,
    );
    assert.equal(upstream.calls.length, 0);
  });

  it("forwards a valid call through the MCP layer unchanged", async () => {
    const upstream = makeUpstream();
    const c = createClient({ fetchFn: upstream.fetchFn, env: {} });
    const out = await handleCallTool(c, FIRST, SAMPLE_ARGS[FIRST]);
    assert.deepEqual(out, SAMPLE_RESULT);
    const params = upstream.calls[2].body.params as Record<string, unknown>;
    assert.deepEqual(params.arguments, SAMPLE_ARGS[FIRST]);
  });

  it("treats omitted arguments as an empty object", async () => {
    const upstream = makeUpstream();
    const c = createClient({ fetchFn: upstream.fetchFn, env: {} });
    const out = await handleCallTool(c, FIRST, undefined);
    assert.deepEqual(out, SAMPLE_RESULT);
    const params = upstream.calls[2].body.params as Record<string, unknown>;
    assert.deepEqual(params.arguments, {});
  });
});

/* ------------------------------------------------------------------ */

describe("CLI", () => {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const cliPath = fileURLToPath(new URL("../src/cli.ts", import.meta.url));

  function runCli(args: string[]) {
    return spawnSync(process.execPath, ["--import", "tsx", cliPath, ...args], {
      cwd: root,
      encoding: "utf8",
      timeout: 30000,
    });
  }

  it("--version prints 0.1.0 and exits 0", () => {
    const res = runCli(["--version"]);
    assert.equal(res.status, 0);
    assert.equal(res.stdout.trim(), "0.1.0");
    assert.equal(res.stdout.trim(), VERSION);
  });

  it("-v prints 0.1.0 and exits 0", () => {
    const res = runCli(["-v"]);
    assert.equal(res.status, 0);
    assert.equal(res.stdout.trim(), "0.1.0");
  });

  it("an unknown command prints usage on stderr and exits 2", () => {
    const res = runCli(["not-a-tool"]);
    assert.equal(res.status, 2);
    assert.match(res.stderr, /Usage:/);
  });

  it("no command at all prints usage on stderr and exits 2", () => {
    const res = runCli([]);
    assert.equal(res.status, 2);
    assert.match(res.stderr, /Usage:/);
  });

  it("a non-JSON argument exits 2", () => {
    const res = runCli([FIRST, "not json"]);
    assert.equal(res.status, 2);
  });

  it("a JSON array argument exits 2", () => {
    const res = runCli([FIRST, "[]"]);
    assert.equal(res.status, 2);
  });

  it("extra arguments after a tool exit 2", () => {
    const res = runCli([FIRST, "{}", "extra"]);
    assert.equal(res.status, 2);
  });

  it("extra arguments after mcp exit 2", () => {
    const res = runCli(["mcp", "extra"]);
    assert.equal(res.status, 2);
  });
});
