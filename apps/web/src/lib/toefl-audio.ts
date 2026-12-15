/**
 * TOEFL Listening and Speaking audio is pre-generated as small AAC files named by each
 * question's public id. Keep the id whitelist strict so a bad id can never escape the folder.
 */
export function toeflAudioSrc(
  kind: "listening" | "speaking",
  publicId: string,
): string | null {
  if (!/^[A-Za-z0-9-]+$/.test(publicId)) return null;
  return `/audio/toefl/${kind}/${publicId}.m4a`;
}
