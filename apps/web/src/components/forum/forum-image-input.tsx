"use client";

import { useEffect, useRef, useState } from "react";
import { Button, FieldError } from "@prashnex/ui";
import type { Dictionary } from "@/i18n";
import {
  FORUM_IMAGE_ACCEPT,
  ForumImageError,
  compressForumImage,
  type ForumImageErrorCode,
} from "@/lib/image-compress";

const errorKeyByCode: Record<ForumImageErrorCode, keyof Dictionary["forum"]> = {
  type: "imageTypeError",
  size: "imageSizeError",
  read: "imageReadError",
  encode: "imageEncodeError",
};

export function ForumImageInput({
  id,
  labels,
  value,
  onChange,
}: {
  id: string;
  labels: Dictionary["forum"];
  value: File | null;
  onChange: (file: File | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!value) {
      setPreviewUrl(null);
      setError(null);
    }
  }, [value]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setBusy(true);
    setError(null);
    try {
      const compressed = await compressForumImage(file);
      const nextUrl = URL.createObjectURL(compressed);
      setPreviewUrl(nextUrl);
      onChange(compressed);
    } catch (caught) {
      const code = caught instanceof ForumImageError ? caught.code : "encode";
      setError(labels[errorKeyByCode[code]]);
      setPreviewUrl(null);
      onChange(null);
    } finally {
      setBusy(false);
    }
  }

  function removeImage() {
    setPreviewUrl(null);
    setError(null);
    onChange(null);
  }

  return (
    <div>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={FORUM_IMAGE_ACCEPT}
        className="sr-only"
        onChange={handleFile}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? labels.imageCompress : value ? labels.imageChange : labels.imageChoose}
        </Button>
        {value ? (
          <>
            <Button type="button" variant="ghost" size="sm" onClick={removeImage}>
              {labels.imageRemove}
            </Button>
            <span className="text-xs text-ink-muted">{Math.max(1, Math.round(value.size / 1024))} KB</span>
          </>
        ) : null}
      </div>
      <p className="mt-2 text-xs leading-5 text-ink-muted">{labels.imageHint}</p>
      {previewUrl ? (
        <img
          src={previewUrl}
          alt={labels.imageAlt}
          className="mt-3 max-h-64 w-auto max-w-full rounded-md border border-line"
        />
      ) : null}
      <FieldError>{error}</FieldError>
    </div>
  );
}
