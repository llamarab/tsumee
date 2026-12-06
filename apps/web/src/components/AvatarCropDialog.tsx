"use client";

import { useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/** 送る画像の大きさ(縦横 px)。サーバーで 256px に縮めるので、その倍あれば十分 */
const OUTPUT_SIZE = 512;
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

/**
 * 選んだ写真を、丸い枠の中で動かしたり拡大したりして、アイコンに使う部分を決める画面。
 * 「保存」を押すと、枠の中を正方形の JPEG にして onSave に渡す。
 * imageUrl があるあいだ開く(閉じるときは onClose)
 */
export default function AvatarCropDialog({
  imageUrl,
  onClose,
  onSave,
}: {
  imageUrl: string | null;
  onClose: () => void;
  /** 保存できたら true を返す(閉じる)。失敗したら false(開いたままにする) */
  onSave: (image: Blob) => Promise<boolean>;
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [saving, setSaving] = useState(false);

  // 閉じたら、次に開いたときのために位置と拡大を戻す
  function close() {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    onClose();
  }

  async function save() {
    if (!imageUrl || !area) return;
    setSaving(true);
    try {
      const image = await cropToJpeg(imageUrl, area);
      if (await onSave(image)) close();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={imageUrl !== null} onOpenChange={(open) => !open && !saving && close()}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>アイコンの写真</DialogTitle>
          {/* 画面には出さないが、読み上げソフト向けに説明を付けておく */}
          <DialogDescription className="sr-only">
            写真を動かして、使う部分を決めてください。
          </DialogDescription>
        </DialogHeader>

        {imageUrl && (
          <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-muted">
            <Cropper
              image={imageUrl}
              crop={crop}
              zoom={zoom}
              minZoom={MIN_ZOOM}
              maxZoom={MAX_ZOOM}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
            />
          </div>
        )}

        <label className="flex items-center gap-3 text-sm text-muted-foreground">
          拡大
          <input
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1 accent-primary"
          />
        </label>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={close} disabled={saving}>
            やめる
          </Button>
          <Button type="button" onClick={save} disabled={saving || !area}>
            {saving ? "保存中..." : "保存する"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** 写真の area の部分を切り出して、OUTPUT_SIZE の正方形の JPEG にする */
async function cropToJpeg(imageUrl: string, area: Area): Promise<Blob> {
  const image = new Image();
  image.src = imageUrl;
  await image.decode();

  const canvas = document.createElement("canvas");
  canvas.width = OUTPUT_SIZE;
  canvas.height = OUTPUT_SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("画像を作れませんでした");
  // 透明な部分(PNG)は、JPEG では黒くなってしまうので、先に白で塗っておく
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
  ctx.drawImage(image, area.x, area.y, area.width, area.height, 0, 0, OUTPUT_SIZE, OUTPUT_SIZE);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("画像を作れませんでした"))),
      "image/jpeg",
      0.9,
    );
  });
}
