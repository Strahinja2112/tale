import assert from "node:assert/strict";
import test from "node:test";
import {
  audioChapterTimeline,
  readAudioChapters,
  readAudioMetadata,
} from "./audio-metadata.ts";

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

test("reads MP3 chapter titles and start times", async () => {
  const frame = (name, data) => {
    const header = Buffer.alloc(10);
    header.write(name);
    header.writeUInt32BE(data.length, 4);
    return Buffer.concat([header, data]);
  };
  const chapter = (name, milliseconds) => {
    const timing = Buffer.alloc(16, 0xff);
    timing.writeUInt32BE(milliseconds, 0);
    timing.writeUInt32BE(milliseconds + 30_000, 4);
    return frame(
      "CHAP",
      Buffer.concat([
        Buffer.from(`${name}\0`),
        timing,
        frame("TIT2", Buffer.from(`\0${name}`)),
      ]),
    );
  };
  const body = Buffer.concat([
    chapter("Second chapter", 30_000),
    chapter("First chapter", 0),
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

  assert.deepEqual(
    await readAudioChapters(new Blob([header, body], { type: "audio/mpeg" })),
    [
      { title: "First chapter", start: 0 },
      { title: "Second chapter", start: 30 },
    ],
  );
});

test("chapter timeline follows playback and falls back to the whole book", () => {
  const chapters = [
    { title: "First", start: 10 },
    { title: "Second", start: 40 },
  ];
  assert.deepEqual(audioChapterTimeline(chapters, 25, 100), {
    title: "First",
    start: 10,
    end: 40,
  });
  assert.deepEqual(audioChapterTimeline(chapters, 40, 100), {
    title: "Second",
    start: 40,
    end: 100,
  });
  assert.deepEqual(audioChapterTimeline(chapters, 5, 100), {
    title: undefined,
    start: 0,
    end: 10,
  });
  assert.deepEqual(audioChapterTimeline([], 25, 100), {
    title: undefined,
    start: 0,
    end: 100,
  });
});
