export function strictUtf8(text: string): Uint8Array<ArrayBuffer> {
  if (Array.from(text).some(character => {
    const point = character.codePointAt(0)!;
    return point >= 0xd800 && point <= 0xdfff;
  })) throw new Error('Input contains a lone UTF-16 surrogate; choose its intended Unicode replacement explicitly.');
  return new TextEncoder().encode(text);
}
