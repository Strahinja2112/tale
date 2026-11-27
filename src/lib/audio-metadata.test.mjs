import assert from "node:assert/strict";
import test from "node:test";
import { readAudioMetadata } from "./audio-metadata.ts";

test("reads embedded MP3 title, author, and cover", async () => {
  const frame = (name, data) => {
    const header = Buffer.alloc(10);
    header.write(name);
    header.writeUInt32BE(data.length, 4);
    return Buffer.concat([header, data]);
  };
  const text = (value) => Buffer.concat([Buffer.from([0]), Buffer.from(value)]);
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9WlC0WQAAAAASUVORK5CYII=",
    "base64",
  );
  const body = Buffer.concat([
    frame("TALB", text("Sample Book")),
    frame("TPE1", text("Sample Author")),
    frame(
      "APIC",
      Buffer.concat([
        Buffer.from([0]),
        Buffer.from("image/png\0"),
        Buffer.from([3, 0]),
        png,
      ]),
    ),
  ]);
  const header = Buffer.from([
    0x49,
    0x44,
    0x33,
    3,
    0,
    0,
    (body.length >> 21) & 0x7f,
    (body.length >> 14) & 0x7f,
    (body.length >> 7) & 0x7f,
    body.length & 0x7f,
  ]);
  const result = await readAudioMetadata(
    new Blob([header, body], { type: "audio/mpeg" }),
  );

  assert.equal(result.title, "Sample Book");
  assert.equal(result.author, "Sample Author");
  assert.equal(result.cover?.type, "image/png");
  assert.equal(result.cover?.size, png.length);
});
