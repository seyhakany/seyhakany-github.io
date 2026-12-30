import qrcode from "qrcode-generator";

/** Draws a QR code as one path, one unit per module. Used while building, so visitors never load the encoder. */
export function qrPath(text: string) {
  // Level M survives about 15% damage, enough for a card that lives in a wallet.
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const size = code.getModuleCount();
  let d = "";
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (!code.isDark(y, x)) continue;
      const start = x;
      while (x + 1 < size && code.isDark(y, x + 1)) x += 1;
      const width = x + 1 - start;
      d += `M${start} ${y}h${width}v1h-${width}z`;
    }
  }
  return { d, size };
}
