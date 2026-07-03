# Secure Image & Audio Steganography

A full-stack tool for hiding encrypted messages inside images and audio files, built as a Design and Analysis of Algorithms (DAA) experiential learning project. The core idea: don't just hide bits sequentially — hide them along a **password-seeded Breadth-First Search path** over the pixel/sample grid, so the embedding order itself is part of the secret.

**Live demo:** _add your deployed URL here_
**Backend:** Flask (Python) &nbsp;|&nbsp; **Frontend:** React + TypeScript + Vite + Tailwind

## How it works

1. **Key derivation** — a password and a user-chosen prime number are hashed with SHA-256 to derive both a 32-byte AES key and a deterministic PRNG seed. Same password + prime always reproduce the same path; anything else doesn't.
2. **Message encryption** — the payload is encrypted with AES-256-GCM (via a marker-tagged plaintext) before a single bit of it touches the cover file, so even if the embedding order were guessed, the extracted bits are still ciphertext.
3. **BFS traversal for embedding order** — starting from one or more user-chosen root coordinates, a multi-source BFS walks the grid (image pixels or audio samples), shuffling its neighbor-visit order at each step using the password-seeded PRNG. The traversal sequence is where LSBs actually get written, replacing the naive top-left-to-bottom-right scan most LSB steganography demos use.
4. **LSB embedding** — the least significant bit of each RGB channel (images) or each sample (audio, 16-bit PCM WAV) is overwritten along the BFS path, with the first 32 bits reserved for payload length.
5. **Steganalysis / quality reporting** — after embedding, the tool computes MSE, PSNR (images) or SNR (audio), and runs a histogram/chi-square comparison against the original file to quantify how statistically detectable the hidden payload is.

## Features

- Image steganography: hide/reveal text inside PNG images, 3 configurable BFS root points
- Audio steganography: hide/reveal text inside WAV files using the same BFS + AES pipeline
- Live BFS grid visualizer so the traversal path is inspectable, not a black box
- Steganalysis dashboard: histogram difference, chi-square score, PSNR/SNR, capacity usage
- Streaming embed endpoint (`/api/hide-stream`, Server-Sent Events) for progress feedback on larger images

## Project structure

```
backend/
  app.py              Flask API (hide/reveal endpoints for image + audio, BFS demo endpoint)
  bfs_graph.py         Password-seeded multi-source BFS traversal + visualization data
  encryption.py         AES-256-GCM encrypt/decrypt, SHA-256 key derivation
  steganography.py       LSB embed/extract for images, capacity/MSE/PSNR calculations
  audio_embed.py         LSB embed/extract for WAV audio, capacity/MSE/SNR calculations
  steganalysis.py         Histogram, chi-square, and statistical detectability metrics

frontend/
  src/components/       Hide/Reveal tabs (image + audio), BFS visualizer, stats dashboards
```

## Running locally

**Backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows; use `source venv/bin/activate` on macOS/Linux
pip install -r requirements.txt
python app.py                # runs on http://localhost:5000
```

**Frontend**
```bash
cd frontend
npm install
npm run dev                  # runs on http://localhost:5173
```

## Algorithmic notes (DAA relevance)

- BFS traversal: O(V + E) over the pixel/sample grid, where V is the number of pixels/samples and E is the grid adjacency (4-directional).
- Multi-source BFS from user-selected roots, rather than single-source, to distribute the embedding path and avoid clustering payload bits near one corner.
- The neighbor-shuffle at each BFS step is seeded by `SHA256(password + prime)`, making the traversal a keyed pseudo-random permutation of the standard BFS order rather than the deterministic default — this is the mechanism that ties the algorithm design to the security property (an attacker without the password/prime sees a valid BFS tree shape but not the actual bit-write order).

## Known limitations

- Audio support currently targets uncompressed WAV (PCM); lossy formats (MP3) are not supported because LSB embedding doesn't survive lossy re-encoding.
- Capacity is bounded by cover file size (`width * height * 3` bits for images, `num_samples` bits for audio) — oversized payloads are rejected with a capacity error rather than silently truncated.
- No brute-force/guessing rate limiting on the reveal endpoints; this is a proof-of-concept, not a hardened production security tool.

## Tech stack

Python, Flask, NumPy, Pillow, SciPy, `cryptography` (AES-256-GCM) · React, TypeScript, Vite, Tailwind CSS, Recharts, Framer Motion
