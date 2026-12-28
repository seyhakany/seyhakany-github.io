"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { HalfFloatType, Vector2, WebGLRenderTarget } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

/**
 * The only post-processing in the scene. The threshold keeps it to the glowing
 * window buttons and the brightest highlights. Pale backgrounds would wash out, so the
 * light theme does without it.
 */
export function Bloom({ enabled }: { enabled: boolean }) {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const dpr = useThree((state) => state.viewport.dpr);

  const effect = useMemo(() => {
    const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 });
    const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.2, 0.5, 1);
    const composer = new EffectComposer(gl, target);
    const passes = [new RenderPass(scene, camera), bloom, new OutputPass()];
    for (const pass of passes) composer.addPass(pass);
    return {
      composer,
      setBloom(on: boolean) {
        bloom.enabled = on;
      },
      dispose() {
        for (const pass of passes) pass.dispose();
        composer.dispose();
      },
    };
  }, [gl, scene, camera]);

  useEffect(() => () => effect.dispose(), [effect]);
  useEffect(() => {
    effect.composer.setPixelRatio(dpr);
    effect.composer.setSize(size.width, size.height);
  }, [effect, size, dpr]);

  useEffect(() => effect.setBloom(enabled), [effect, enabled]);

  // A positive priority hands rendering over to the composer.
  useFrame((_, delta) => effect.composer.render(delta), 1);
  return null;
}
