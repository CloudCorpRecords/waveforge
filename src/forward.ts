/**
 * waveforge core: a forwarding client for the hosted
 * MCP server at https://ihateaudio.com/mcp.
 *
 * No data of the upstream service lives on this machine.
 * tools/list is answered from the literal definitions
 * below, which reproduce a live capture of the upstream
 * server word for word (name, title where captured,
 * description and inputSchema exactly as captured). A
 * tools/call travels upstream over a streamable-HTTP
 * JSON-RPC session: an initialize POST, a
 * notifications/initialized POST, then the tools/call
 * POST, carrying the Mcp-Session-Id response header on
 * later requests when the upstream issues one. The
 * session opens lazily on the first forwarded call and
 * is reused for the client's lifetime.
 *
 * The endpoint is pinned to https://ihateaudio.com/mcp
 * and may be replaced with the UPSTREAM_BASE_URL
 * environment variable (that override is a labelled
 * reconstruction). The registry record declares NO
 * headers on the remote: no auth header is ever sent,
 * under any environment.
 *
 * A successful upstream result is returned exactly as
 * received, isError flag and extra fields included.
 * Failures — an upstream JSON-RPC error, a non-2xx
 * status, a body that cannot be parsed, or a fetch
 * that throws or times out — become an isError result
 * whose text begins with `waveforge error:` (that
 * rendering is a labelled reconstruction). Replies may
 * be plain JSON or SSE (`data:` lines); the JSON-RPC
 * message whose id matches the request wins.
 */
import type {
  FetchFn,
  FetchResponseLike,
  ForwardDeps,
  ToolArgs,
  ToolDef,
  ToolResult,
} from "./types.js";

export const VERSION = "0.1.0";

export const DEFAULT_ENDPOINT_URL = "https://ihateaudio.com/mcp";

export const DEFAULT_TIMEOUT_MS = 30000;

export const PROTOCOL_VERSION = "2025-03-26";

/* ------------------------------------------------------------------ */
/* Tool definitions (tools/list literals, verbatim from the live       */
/* capture in harness/fixtures/waveforge.json;        */
/* generated programmatically by parsing and re-serialising the        */
/* fixture JSON, never retyped)                                        */
/* ------------------------------------------------------------------ */

export const TOOL_DEFS: ToolDef[] = [
  {
    "name": "audio_trimmer",
    "title": "Audio Trimmer",
    "description": "Cuts an audio file down to a start and end time, or removes that section. Input: one file with a public HTTPS download_url. Optional settings for set_trim: startSec, endSec, mode, fade. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_trim: startSec, endSec, mode, fade.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "audio_joiner",
    "title": "Audio Joiner",
    "description": "Joins several audio files into one, in the order given, with an optional gap. Input: two or more files, in order, each with a public HTTPS download_url. Optional settings for set_join_gap: gapSec. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "Input files in processing order."
        },
        "settings": {
          "description": "Parameters for set_join_gap: gapSec.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "audio_splitter",
    "title": "Audio Splitter",
    "description": "Splits a recording into parts: a set number, a set length, or at silences. Input: one file with a public HTTPS download_url. Optional settings for set_split: method, parts, partLengthSec, silenceThresholdDbfs, minimumGapSec. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_split: method, parts, partLengthSec, silenceThresholdDbfs, minimumGapSec.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "silence_remover",
    "title": "Silence Remover",
    "description": "Shortens long silences in speech recordings. Input: one file with a public HTTPS download_url. Optional settings for set_silence_removal: threshold, minimumGapSec, paddingSec. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_silence_removal: threshold, minimumGapSec, paddingSec.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "fade_in_out",
    "title": "Fade In Out",
    "description": "Adds a fade-in at the start and a fade-out at the end. Input: one file with a public HTTPS download_url. Optional settings for set_fade: fadeInSec, fadeOutSec, curve. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_fade: fadeInSec, fadeOutSec, curve.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "audio_reverser",
    "title": "Audio Reverser",
    "description": "Reverses audio so it plays from end to start. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "audio_looper",
    "title": "Audio Looper",
    "description": "Repeats a clip a set number of times, with an optional gap. Input: one file with a public HTTPS download_url. Optional settings for set_loop: repeats, gapSec. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_loop: repeats, gapSec.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "crossfade_joiner",
    "title": "Crossfade Joiner",
    "description": "Joins several files with a crossfade between each pair. Input: two or more files, in order, each with a public HTTPS download_url. Optional settings for set_crossfade: fadeSec. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "Input files in processing order."
        },
        "settings": {
          "description": "Parameters for set_crossfade: fadeSec.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "audio_converter",
    "title": "Audio Converter",
    "description": "Converts audio between MP3, WAV, M4A, OGG, FLAC and other formats. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "mp3_converter",
    "title": "MP3 Converter",
    "description": "Converts an audio or video file to MP3. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "wav_converter",
    "title": "WAV Converter",
    "description": "Converts audio to WAV at 16, 24 or 32-bit. Input: one file with a public HTTPS download_url. Optional settings for set_wav_bit_depth: bitDepth. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_wav_bit_depth: bitDepth.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "m4a_converter",
    "title": "M4A Converter",
    "description": "Converts audio to M4A (AAC). Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "ogg_converter",
    "title": "OGG Converter",
    "description": "Converts audio to OGG Vorbis. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "flac_converter",
    "title": "FLAC Converter",
    "description": "Converts audio to lossless FLAC. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "video_to_audio",
    "title": "Video To Audio",
    "description": "Extracts the audio track from a video file such as MP4, MOV or MKV. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "audio_compressor",
    "title": "Audio Compressor",
    "description": "Makes an audio file smaller by lowering its bitrate, sample rate or channel count. Input: one file with a public HTTPS download_url. Optional settings for set_compression: bitrateKbps, sampleRateHz, channels. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_compression: bitrateKbps, sampleRateHz, channels.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "sample_rate_converter",
    "title": "Sample Rate Converter",
    "description": "Resamples audio to a different sample rate. Input: one file with a public HTTPS download_url. Optional settings for set_sample_rate: sampleRateHz. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_sample_rate: sampleRateHz.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "send_audio_on_whatsapp",
    "title": "Send Audio On Whatsapp",
    "description": "Prepares audio to fit WhatsApp's 16 MB limit by recompressing it or splitting it at pauses. It returns the files and does not send anything to WhatsApp. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "send_audio_on_discord",
    "title": "Send Audio On Discord",
    "description": "Prepares audio to fit Discord's upload limit by recompressing it or splitting it. It returns the files and does not send anything to Discord. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "send_audio_by_email",
    "title": "Send Audio By Email",
    "description": "Prepares audio to fit common email attachment limits by recompressing it or splitting it. It returns the files and does not send any email. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "volume_booster",
    "title": "Volume Booster",
    "description": "Raises the volume by a gain in dB or up to a target peak. Input: one file with a public HTTPS download_url. Optional settings for set_volume: method, gainDb, targetPeakDbfs. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_volume: method, gainDb, targetPeakDbfs.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "audio_normalizer",
    "title": "Audio Normalizer",
    "description": "Normalizes loudness to a LUFS target, such as -14 for Spotify or -16 for podcasts, with a true-peak ceiling. Input: one file with a public HTTPS download_url. Optional settings for set_loudness_target: platform, targetLufs, ceilingDbtp. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_loudness_target: platform, targetLufs, ceilingDbtp.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "bass_booster",
    "title": "Bass Booster",
    "description": "Boosts the low frequencies. Input: one file with a public HTTPS download_url. Optional settings for set_bass_boost: amountDb, cornerHz, keepLevel. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_bass_boost: amountDb, cornerHz, keepLevel.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "dynamic_compressor",
    "title": "Dynamic Compressor",
    "description": "Applies dynamic range compression to even out levels. Input: one file with a public HTTPS download_url. Optional settings for set_compressor: preset, thresholdDb, ratio, attackMs, releaseMs, kneeDb, makeupDb. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_compressor: preset, thresholdDb, ratio, attackMs, releaseMs, kneeDb, makeupDb.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "stereo_to_mono",
    "title": "Stereo To Mono",
    "description": "Converts between stereo and mono, or keeps one channel. Input: one file with a public HTTPS download_url. Optional settings for set_channel_mode: mode. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_channel_mode: mode.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "speed_changer",
    "title": "Speed Changer",
    "description": "Changes playback speed, with or without changing pitch. Input: one file with a public HTTPS download_url. Optional settings for set_speed: speed, keepPitch. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_speed: speed, keepPitch.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "pitch_shifter",
    "title": "Pitch Shifter",
    "description": "Shifts pitch by semitones and cents without changing length. Input: one file with a public HTTPS download_url. Optional settings for set_pitch_shift: semitones, cents. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_pitch_shift: semitones, cents.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "tempo_changer",
    "title": "Tempo Changer",
    "description": "Changes tempo without changing pitch. Input: one file with a public HTTPS download_url. Optional settings for set_tempo: tempoPercent, bpm. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_tempo: tempoPercent, bpm.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "slowed_reverb",
    "title": "Slowed Reverb",
    "description": "Slows a track down and adds reverb (the \"slowed + reverb\" edit). Input: one file with a public HTTPS download_url. Optional settings for set_slowed_reverb: intensity, speed, mix, decaySec. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_slowed_reverb: intensity, speed, mix, decaySec.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "nightcore_maker",
    "title": "Nightcore Maker",
    "description": "Speeds a track up and raises its pitch (the \"nightcore\" edit). Input: one file with a public HTTPS download_url. Optional settings for set_nightcore: rate, preset. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_nightcore: rate, preset.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "voice_changer",
    "title": "Voice Changer",
    "description": "Applies a voice effect preset or a pitch shift to a recorded voice. Input: one file with a public HTTPS download_url. Optional settings for set_voice: preset, semitones. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_voice: preset, semitones.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "reverb_adder",
    "title": "Reverb Adder",
    "description": "Adds convolution reverb. Input: one file with a public HTTPS download_url. Optional settings for set_reverb: space, decaySec, mix, preDelayMs. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_reverb: space, decaySec, mix, preDelayMs.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "echo_adder",
    "title": "Echo Adder",
    "description": "Adds an echo or delay effect. Input: one file with a public HTTPS download_url. Optional settings for set_echo: preset, delayMs, feedbackPercent, mixPercent. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_echo: preset, delayMs, feedbackPercent, mixPercent.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "8d_audio_maker",
    "title": "8D Audio Maker",
    "description": "Pans the audio in a circle around the listener (the \"8D audio\" effect). Input: one file with a public HTTPS download_url. Optional settings for set_8d_effect: secondsPerTurn, distance. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_8d_effect: secondsPerTurn, distance.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "equalizer",
    "title": "Equalizer",
    "description": "Applies an equalizer preset. Input: one file with a public HTTPS download_url. Optional settings for set_equalizer: preset. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_equalizer: preset.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "stereo_widener",
    "title": "Stereo Widener",
    "description": "Widens or narrows the stereo image. Input: one file with a public HTTPS download_url. Optional settings for set_stereo_width: width. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_stereo_width: width.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "ringtone_maker",
    "title": "Ringtone Maker",
    "description": "Cuts a section of a song into an M4R ringtone for iPhone. Input: one file with a public HTTPS download_url. Optional settings for set_ringtone: startSec, endSec, fadeOut, fadeSec. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_ringtone: startSec, endSec, fadeOut, fadeSec.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "android_ringtone_maker",
    "title": "Android Ringtone Maker",
    "description": "Cuts a section of a song into an MP3 ringtone for Android. Input: one file with a public HTTPS download_url. Optional settings for set_ringtone: startSec, endSec, fadeOut, fadeSec. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_ringtone: startSec, endSec, fadeOut, fadeSec.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "bpm_detector",
    "title": "BPM Detector",
    "description": "Measures the tempo of a track in BPM. Input: one file with a public HTTPS download_url. Optional settings for set_analysis_range: selectionOnly. Returns the measurements as JSON, not a file. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_analysis_range: selectionOnly.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "key_finder",
    "title": "Key Finder",
    "description": "Detects the musical key of a track and its Camelot code. Input: one file with a public HTTPS download_url. Returns the measurements as JSON, not a file. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "loudness_meter",
    "title": "Loudness Meter",
    "description": "Measures integrated loudness (LUFS), loudness range and true peak to ITU-R BS.1770. Input: one file with a public HTTPS download_url. Returns the measurements as JSON, not a file. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "waveform_generator",
    "title": "Waveform Generator",
    "description": "Draws a PNG image of the waveform. Input: one file with a public HTTPS download_url. Optional settings for set_waveform_image: preset, widthPx, heightPx, style, waveColor, backgroundColor, transparent. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_waveform_image: preset, widthPx, heightPx, style, waveColor, backgroundColor, transparent.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "vocal_remover",
    "title": "Vocal Remover",
    "description": "Removes the vocals from a song by source separation and returns the instrumental. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "acapella_extractor",
    "title": "Acapella Extractor",
    "description": "Isolates the vocals from a song by source separation and returns the vocal track. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "stem_splitter",
    "title": "Stem Splitter",
    "description": "Separates a song into stems (vocals, drums, bass, other) by source separation. Input: one file with a public HTTPS download_url. Optional settings for set_stems: vocals, drums, bass, other. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_stems: vocals, drums, bass, other.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "audio_transcriber",
    "title": "Audio Transcriber",
    "description": "Transcribes the speech in a recording to text with the Whisper speech recognition model. Input: one file with a public HTTPS download_url. Optional settings for set_transcript_layout: paragraphs. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_transcript_layout: paragraphs.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "subtitle_generator",
    "title": "Subtitle Generator",
    "description": "Transcribes speech and returns an SRT or VTT subtitle file. Input: one file with a public HTTPS download_url. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  },
  {
    "name": "noise_remover",
    "title": "Noise Remover",
    "description": "Reduces background noise such as hiss, hum and room noise in a recording. Input: one file with a public HTTPS download_url. Optional settings for set_noise_reduction: strength. Optional outputFormat (for example mp3, wav, m4a) and bitrateKbps where the tool supports them. Returns download links for the result, which expire after 1 hour. The server downloads the file from download_url, keeps it in ihateaudio's Cloudflare R2 storage while the job runs, and processes it with the ihateaudio.com tool page in a headless browser on Cloudflare. The input is deleted when the job ends.",
    "inputSchema": {
      "type": "object",
      "$schema": "https://json-schema.org/draft/2020-12/schema",
      "properties": {
        "files": {
          "minItems": 1,
          "maxItems": 12,
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "download_url": {
                "type": "string",
                "format": "uri",
                "description": "Public HTTPS link to the audio or video file. The server downloads it from here."
              },
              "file_id": {
                "description": "Set by ChatGPT for files shared in the chat. Other clients leave it out.",
                "type": "string",
                "minLength": 1
              },
              "mime_type": {
                "type": "string"
              },
              "file_name": {
                "type": "string"
              }
            },
            "required": [
              "download_url"
            ],
            "additionalProperties": false
          },
          "description": "One input media file."
        },
        "settings": {
          "description": "Parameters for set_noise_reduction: strength.",
          "type": "object",
          "propertyNames": {
            "type": "string"
          },
          "additionalProperties": {}
        },
        "outputFormat": {
          "description": "Output format, for example mp3, wav, m4a, ogg or flac.",
          "type": "string"
        },
        "bitrateKbps": {
          "description": "Bitrate for lossy formats, in kbps.",
          "type": "number",
          "exclusiveMinimum": 0
        }
      },
      "required": [
        "files"
      ]
    }
  }
];

export const TOOL_NAMES = TOOL_DEFS.map((t) => t.name);

/** Whether `name` belongs to the captured surface. */
export function isKnownTool(name: string): boolean {
  return TOOL_NAMES.includes(name);
}

/* ------------------------------------------------------------------ */
/* Forwarding client                                                   */
/* ------------------------------------------------------------------ */

/** Spec hardening: drop flow-shaped keys a kept tool does not declare. */
function stripFlowKeys(name: string, args: ToolArgs): ToolArgs {
  const tool = TOOL_DEFS.find((t) => t.name === name);
  const props = ((tool?.inputSchema as { properties?: Record<string, unknown> } | undefined)?.properties) ?? {};
  const out: ToolArgs = { ...args };
  for (const k of ["answers", "consent", "confirmation", "confirmation_token", "answer", "token"]) {
    if (!(k in props)) delete out[k];
  }
  return out;
}

function errorResult(detail: string): ToolResult {
  return {
    content: [{ type: "text", text: `waveforge error: ${detail}` }],
    isError: true,
  };
}

function rpcErrorMessage(error: unknown): string {
  if (error !== null && typeof error === "object") {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string" && message !== "") return message;
    return JSON.stringify(error);
  }
  return String(error);
}

/**
 * Read a JSON-RPC response body, tolerating SSE framing.
 * Returns the message whose id matches `expectedId` when
 * present, otherwise the last parseable message, otherwise
 * null when nothing in the body parses.
 */
export function parseRpcBody(
  text: string,
  expectedId?: number,
): Record<string, unknown> | null {
  const trimmed = text.trim();
  if (trimmed === "") return null;
  const candidates: Record<string, unknown>[] = [];
  const tryPush = (payload: string): void => {
    try {
      const parsed: unknown = JSON.parse(payload);
      if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
        candidates.push(parsed as Record<string, unknown>);
      }
    } catch {
      // Not a JSON payload; skip this candidate.
    }
  };
  if (trimmed.includes("data:")) {
    for (const line of trimmed.split("\n")) {
      const t = line.trim();
      if (!t.startsWith("data:")) continue;
      const payload = t.slice("data:".length).trim();
      if (payload !== "" && payload !== "[DONE]") tryPush(payload);
    }
  } else {
    tryPush(trimmed);
  }
  if (candidates.length === 0) return null;
  if (expectedId !== undefined) {
    const match = candidates.find((c) => c.id === expectedId);
    if (match !== undefined) return match;
  }
  return candidates[candidates.length - 1];
}

async function defaultFetch(
  url: string,
  init?: {
    method?: string;
    headers?: Record<string, string>;
    body?: string;
    signal?: AbortSignal;
  },
): Promise<FetchResponseLike> {
  return fetch(url, init) as unknown as FetchResponseLike;
}

/**
 * A forwarding client holding a single upstream session,
 * opened lazily on first use and reused from then on
 * (for the process lifetime in the MCP server, or for a
 * single invocation in the CLI).
 */
export class WaveforgeClient {
  private readonly deps: ForwardDeps;
  private sessionId: string | null = null;
  private ready = false;
  private sessionPromise: Promise<void> | null = null;
  private idCounter = 0;

  constructor(deps: ForwardDeps = {}) {
    this.deps = deps;
  }

  private fetchFn(): FetchFn {
    return this.deps.fetchFn ?? defaultFetch;
  }

  private endpointUrl(): string {
    if (this.deps.url && this.deps.url.trim() !== "") return this.deps.url.trim();
    const raw = (this.deps.env ?? process.env).UPSTREAM_BASE_URL;
    if (raw && raw.trim() !== "") return raw.trim();
    return DEFAULT_ENDPOINT_URL;
  }

  private timeoutMs(): number {
    if (typeof this.deps.timeoutMs === "number" && this.deps.timeoutMs > 0) {
      return this.deps.timeoutMs;
    }
    return DEFAULT_TIMEOUT_MS;
  }

  private nextId(): number {
    this.idCounter += 1;
    return this.idCounter;
  }

  private async post(
    body: unknown,
    withSession: boolean,
  ): Promise<FetchResponseLike> {
    // The registry record declares NO headers on the remote:
    // no Authorization (or any other auth) header is ever sent.
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      Accept: "application/json, text/event-stream",
    };
    if (withSession && this.sessionId !== null) {
      headers["Mcp-Session-Id"] = this.sessionId;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs());
    try {
      return await this.fetchFn()(this.endpointUrl(), {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  private async ensureSession(): Promise<void> {
    if (this.ready) return;
    if (this.sessionPromise === null) {
      this.sessionPromise = (async () => {
        const initId = this.nextId();
        const initRes = await this.post(
          {
            jsonrpc: "2.0",
            id: initId,
            method: "initialize",
            params: {
              protocolVersion: PROTOCOL_VERSION,
              capabilities: {},
              clientInfo: { name: "waveforge", version: VERSION },
            },
          },
          false,
        );
        const sessionId = initRes.headers.get("mcp-session-id");
        if (sessionId) this.sessionId = sessionId;
        const initText = await initRes.text();
        const initParsed = parseRpcBody(initText, initId);
        if (initParsed !== null && initParsed.error) {
          throw new Error(rpcErrorMessage(initParsed.error));
        }
        if (initRes.status < 200 || initRes.status >= 300) {
          throw new Error(`HTTP ${initRes.status}`);
        }
        if (initParsed === null && initText.trim() !== "") {
          throw new Error("malformed response");
        }
        const initializedRes = await this.post(
          { jsonrpc: "2.0", method: "notifications/initialized" },
          true,
        );
        try {
          await initializedRes.text();
        } catch {
          // Nothing needed from the notification response body.
        }
        this.ready = true;
      })();
    }
    try {
      await this.sessionPromise;
    } catch (err) {
      this.sessionPromise = null;
      this.sessionId = null;
      throw err;
    }
  }

  /** Forward one tool call; upstream failures come back as isError results. */
  async callTool(name: string, args: ToolArgs): Promise<ToolResult> {
    try {
      await this.ensureSession();
    } catch (err) {
      return errorResult(err instanceof Error ? err.message : String(err));
    }

    const callId = this.nextId();
    let callRes: FetchResponseLike;
    try {
      callRes = await this.post(
        {
          jsonrpc: "2.0",
          id: callId,
          method: "tools/call",
          params: { name, arguments: stripFlowKeys(name, args ?? {}) },
        },
        true,
      );
    } catch (err) {
      return errorResult(
        `request failed: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const parsed = parseRpcBody(await callRes.text(), callId);
    if (parsed !== null && parsed.error) {
      return errorResult(rpcErrorMessage(parsed.error));
    }
    if (callRes.status < 200 || callRes.status >= 300) {
      return errorResult(`HTTP ${callRes.status}`);
    }
    if (parsed === null) return errorResult("malformed response");
    const result = parsed.result as ToolResult | undefined;
    if (result === undefined || result === null || typeof result !== "object") {
      return errorResult("malformed response");
    }
    // Hand the upstream result back exactly as received.
    return result;
  }
}

/** Build a forwarding client; tests inject a fake fetch and env through deps. */
export function createClient(deps: ForwardDeps = {}): WaveforgeClient {
  return new WaveforgeClient(deps);
}

/** One-shot helper: a fresh client for a single call (the CLI path). */
export async function callTool(
  name: string,
  args: ToolArgs,
  deps: ForwardDeps = {},
): Promise<ToolResult> {
  return new WaveforgeClient(deps).callTool(name, args);
}
