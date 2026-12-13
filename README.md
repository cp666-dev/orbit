# Orbit

Paint a beat around a planet. Each ring plays a different voice, each revolution lasts one bar, and the harmony moves over four bars.

**[Download Orbit for LUNA](https://github.com/cp666-dev/orbit/releases/latest/download/Orbit.lunaaddon)**

Open the downloaded file in LUNA and choose **Add Ons → Apps → Orbit**. Press **Space** or tap the planet to start. Orbit works without a subscription.

![Orbit with its four rhythm rings, voice mixer and Space FX pad](screenshot.png)

## Make a loop

- **Paint** across the rings to add steps. Start on a lit step to erase. From the outside in, the voices are kick, snare, bass and pluck. Press **1–4** to hear them.
- **Play** the Space FX pad. Move right to brighten the mix and up to add echo. Pressure pushes the mix into compression.
- **Remix** writes a new rhythm in the same key. Undo brings back the previous one.
- **Trade grooves** with the two arrows in the header. Copy a code or paste one from another player. Orbit saves your latest pattern locally.
- **Export** prints a four-bar stereo track at the start of the current LUNA session. If there is no session, Orbit creates one. Match your project tempo to Orbit to keep the bars aligned. The web version downloads a 44.1 kHz, 16-bit WAV or auditions the loop through LUNA WASM.

## Spark Finish

Compare Original and Warmth while the groove plays. Warmth uses Orbit’s own EQ and compression for a live preview. Browser exports keep the original mix. If desktop LUNA reports both Pultec EQP-1A and LA-2A Silver installed and authorized, printing with Warmth selected adds those two real plug-ins as editable inserts. Individual licenses work too.

The Spark Monthly button opens the UA cart through an affiliate link. The publisher may earn a commission if you subscribe. The browser cannot check desktop plug-in licenses.

## Build and test

Use Node 22, Chrome, Python 3 and LUNA Builder SDK 3.1.3.93. Adjust the SDK location if installed elsewhere. Run these commands from the repo root.

```sh
npm ci
npm install --no-save "$HOME/Library/Application Support/LUNA Builder SDK"
mkdir -p vendor
cp node_modules/@uaudio/luna-builder-sdk/dist/luna.global.js vendor/
npx ua-builder pack --out ../Orbit.lunaaddon
npx ua-builder eject-wasm --out ../orbit-local
python3 ../orbit-local/serve.py --port 8804 --no-browser
```

Run `npm test` in another terminal. Set `ORBIT_URL` if the server picked a different port. The tests exercise playback, sharing, checkout routing with an intercepted link, WAV rendering and the WASM transport.

For Universe, run `npx ua-builder eject-wasm --link-engine --out ../orbit-site`. Upload the generated ZIP to a host serving the matching LUNA engine path with cross-origin isolation. For local playback use the self-contained build above.

## Credits

Orbit synthesizes its voices locally. Archivo and Azeret Mono are distributed under the included SIL Open Font Licenses. The release bundles the LUNA Builder SDK browser runtime. See SDK-LICENSE.txt and SDK-NOTICE.txt for its license and attribution.
