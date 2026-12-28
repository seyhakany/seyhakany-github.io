"use client";
import { useFrame, useThree } from "@react-three/fiber";
import type { StaticImageData } from "next/image";
import { useEffect, useMemo, useState } from "react";
import { SRGBColorSpace, TextureLoader } from "three";
import { openPicture } from "@/components/picture/pictureStore";
import { projects } from "@/content/portfolio";
import { useGrab } from "../interaction/useGrab";
import type { Runtime } from "../runtime";
import { PhoneModel, PhoneParts } from "./PhoneModel";

type Props = {
  id: string;
  picture: StaticImageData;
  index: number;
  runtime: Runtime;
  parts: PhoneParts;
  still: boolean;
};

function ProjectPhone({ id, picture, index, runtime, parts, still }: Props) {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const [wanted, setWanted] = useState(false);
  const phone = useMemo(() => new PhoneModel(index, parts), [index, parts]);
  useEffect(() => () => phone.dispose(), [phone]);

  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    const texture = new TextureLoader().load(picture.src, () => {
      if (cancelled) return;
      phone.setTexture(texture);
      invalidate();
    });
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return () => {
      cancelled = true;
      phone.setTexture(null);
      texture.dispose();
    };
  }, [gl, invalidate, phone, picture, wanted]);

  useFrame(() => {
    if (!wanted && runtime.nearStages[phone.stage]) setWanted(true);
    phone.update(runtime, still);
  });

  const handlers = useGrab({
    isReady: () => Math.abs(runtime.stage - phone.stage) < 0.5,
    onDrag: (dx, dy) => {
      phone.hold(dx, dy);
      invalidate();
    },
    onDrop: () => {
      phone.letGo();
      invalidate();
    },
    onTap: () => openPicture(id, "phone"),
  });
  return <primitive object={phone.group} {...handlers} />;
}

export function ProjectPhones({ runtime, still }: { runtime: Runtime; still: boolean }) {
  const parts = useMemo(() => new PhoneParts(), []);
  useEffect(() => () => parts.dispose(), [parts]);
  return projects.map(
    ({ id, phoneScreenshot }, index) =>
      phoneScreenshot && (
        <ProjectPhone
          key={id}
          id={id}
          picture={phoneScreenshot}
          index={index}
          runtime={runtime}
          parts={parts}
          still={still}
        />
      ),
  );
}
