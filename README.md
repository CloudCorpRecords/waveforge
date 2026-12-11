# waveforge

Audio toolkit: trim, convert, normalize, separate stems, transcribe and measure audio files. waveforge is a local forwarding client for the hosted MCP service at ihateaudio.com: it answers `tools/list` on your own machine from the captured tool definitions and forwards every call to the service, returning the answers exactly as they come back.

## The tools

- **`audio_trimmer`** — Cuts an audio file down to a start and end time, or removes that section. Required: `files`.
- **`audio_joiner`** — Joins several audio files into one, in the order given, with an optional gap. Required: `files`.
- **`audio_splitter`** — Splits a recording into parts: a set number, a set length, or at silences. Required: `files`.
- **`silence_remover`** — Shortens long silences in speech recordings. Required: `files`.
- **`fade_in_out`** — Adds a fade-in at the start and a fade-out at the end. Required: `files`.
- **`audio_reverser`** — Reverses audio so it plays from end to start. Required: `files`.
- **`audio_looper`** — Repeats a clip a set number of times, with an optional gap. Required: `files`.
- **`crossfade_joiner`** — Joins several files with a crossfade between each pair. Required: `files`.
- **`audio_converter`** — Converts audio between MP3, WAV, M4A, OGG, FLAC and other formats. Required: `files`.
- **`mp3_converter`** — Converts an audio or video file to MP3. Required: `files`.
- **`wav_converter`** — Converts audio to WAV at 16, 24 or 32-bit. Required: `files`.
- **`m4a_converter`** — Converts audio to M4A (AAC). Required: `files`.
- **`ogg_converter`** — Converts audio to OGG Vorbis. Required: `files`.
- **`flac_converter`** — Converts audio to lossless FLAC. Required: `files`.
- **`video_to_audio`** — Extracts the audio track from a video file such as MP4, MOV or MKV. Required: `files`.
- **`audio_compressor`** — Makes an audio file smaller by lowering its bitrate, sample rate or channel count. Required: `files`.
- **`sample_rate_converter`** — Resamples audio to a different sample rate. Required: `files`.
- **`send_audio_on_whatsapp`** — Prepares audio to fit WhatsApp's 16 MB limit by recompressing it or splitting it at pauses. Required: `files`.
- **`send_audio_on_discord`** — Prepares audio to fit Discord's upload limit by recompressing it or splitting it. Required: `files`.
- **`send_audio_by_email`** — Prepares audio to fit common email attachment limits by recompressing it or splitting it. Required: `files`.
- **`volume_booster`** — Raises the volume by a gain in dB or up to a target peak. Required: `files`.
- **`audio_normalizer`** — Normalizes loudness to a LUFS target, such as -14 for Spotify or -16 for podcasts, with a true-peak ceiling. Required: `files`.
- **`bass_booster`** — Boosts the low frequencies. Required: `files`.
- **`dynamic_compressor`** — Applies dynamic range compression to even out levels. Required: `files`.
- **`stereo_to_mono`** — Converts between stereo and mono, or keeps one channel. Required: `files`.
- **`speed_changer`** — Changes playback speed, with or without changing pitch. Required: `files`.
- **`pitch_shifter`** — Shifts pitch by semitones and cents without changing length. Required: `files`.
- **`tempo_changer`** — Changes tempo without changing pitch. Required: `files`.
- **`slowed_reverb`** — Slows a track down and adds reverb (the "slowed + reverb" edit). Required: `files`.
- **`nightcore_maker`** — Speeds a track up and raises its pitch (the "nightcore" edit). Required: `files`.
- **`voice_changer`** — Applies a voice effect preset or a pitch shift to a recorded voice. Required: `files`.
- **`reverb_adder`** — Adds convolution reverb. Required: `files`.
- **`echo_adder`** — Adds an echo or delay effect. Required: `files`.
- **`8d_audio_maker`** — Pans the audio in a circle around the listener (the "8D audio" effect). Required: `files`.
- **`equalizer`** — Applies an equalizer preset. Required: `files`.
- **`stereo_widener`** — Widens or narrows the stereo image. Required: `files`.
- **`ringtone_maker`** — Cuts a section of a song into an M4R ringtone for iPhone. Required: `files`.
- **`android_ringtone_maker`** — Cuts a section of a song into an MP3 ringtone for Android. Required: `files`.
- **`bpm_detector`** — Measures the tempo of a track in BPM. Required: `files`.
- **`key_finder`** — Detects the musical key of a track and its Camelot code. Required: `files`.
- **`loudness_meter`** — Measures integrated loudness (LUFS), loudness range and true peak to ITU-R BS.1770. Required: `files`.
- **`waveform_generator`** — Draws a PNG image of the waveform. Required: `files`.
- **`vocal_remover`** — Removes the vocals from a song by source separation and returns the instrumental. Required: `files`.
- **`acapella_extractor`** — Isolates the vocals from a song by source separation and returns the vocal track. Required: `files`.
- **`stem_splitter`** — Separates a song into stems (vocals, drums, bass, other) by source separation. Required: `files`.
- **`audio_transcriber`** — Transcribes the speech in a recording to text with the Whisper speech recognition model. Required: `files`.
- **`subtitle_generator`** — Transcribes speech and returns an SRT or VTT subtitle file. Required: `files`.
- **`noise_remover`** — Reduces background noise such as hiss, hum and room noise in a recording. Required: `files`.

## Install and run

As an MCP server via npm:

```bash
npx -y @reneturcios/waveforge mcp
```

MCP client configuration:

```json
{
  "mcpServers": {
    "waveforge": {
      "command": "npx",
      "args": ["-y", "@reneturcios/waveforge", "mcp"]
    }
  }
}
```

As a container:

```bash
docker run -i ghcr.io/cloudcorprecords/waveforge
docker run --rm ghcr.io/cloudcorprecords/waveforge audio_trimmer '<json-args>'
```

## CLI

One binary serves both the command line and the MCP server. Each tool is a subcommand taking a single JSON string with that tool's arguments:

```bash
waveforge audio_trimmer '{"files":["a","b"]}'
waveforge audio_joiner '{"files":["a","b"]}'
waveforge --version
```

Exit codes: `0` when the forwarded call succeeds, `1` when the upstream result is an error, and `2` for usage problems such as an unknown subcommand or a malformed JSON argument.

## Configuration

- `UPSTREAM_BASE_URL` — Overrides the upstream endpoint. The default is the pinned hosted endpoint, `https://ihateaudio.com/mcp`. (The override variable is a reconstruction added by this rebuild.)

The upstream registry record declares no headers on its remote, so waveforge sends no authentication header of any kind — the calls are keyless.

Upstream failures — a JSON-RPC error from the service, a non-2xx response, an unreadable body, or a request that fails outright — are reported to the caller as an error result whose text starts with `waveforge error:`.

## How forwarding works

The first forwarded call opens a session: an `initialize` request (protocol version `2025-03-26`), followed by a `notifications/initialized` notification, then the `tools/call` itself. If the service answers the initialize request with an `Mcp-Session-Id` header, that value is carried on every later request, and the open session is reused for the rest of the process. Replies are accepted either as plain JSON or as server-sent events. Successful results pass through verbatim, including any `isError` flag and any extra fields the service includes. The kept captured surface is 48 tools.

## Development

```bash
npm install
npm run build   # tsc -> dist/ (dist/cli.js is the bin)
npm test        # tsx --test test/*.test.ts — stubbed upstream, no network
npm run dev     # run the CLI from source
```

The test suite checks the served tool list against the captured fixture, exercises the session handshake and its reuse, asserts that no `Authorization` header is sent under any environment, and verifies that arguments go upstream untouched and results come back untouched.

## License

MIT — see `LICENSE`. Copyright (c) 2026 Rene Turcios.
