import { useEffect, useRef } from "react";
import type { SceneName } from "../scenes/names";
import type { ScenePlayer } from "../scenes/player";

const WITHOUT_SKY = "The page goes on without its moving sky.";

interface SkySceneProps {
  /** Undefined until the visitor's hour is known. */
  name: SceneName | undefined;
  dark: boolean;
  paused: boolean;
}

/** The moving picture behind the page. Pure decoration: without it the page keeps a plain sky. */
export function SkyScene({ name, dark, paused }: SkySceneProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const playerRef = useRef<ScenePlayer | undefined>(undefined);
  const wanted = useRef({ name, dark, paused });

  useEffect(() => {
    wanted.current = { name, dark, paused };
    void apply(playerRef.current, wanted.current);
  }, [name, dark, paused]);

  useEffect(() => {
    let gone = false;
    // Downloaded apart, so the drawings never delay the search box.
    import("../scenes/player")
      .then(({ ScenePlayer }) => {
        if (gone || !canvasRef.current) return;
        playerRef.current = ScenePlayer.on(canvasRef.current);
        return apply(playerRef.current, wanted.current);
      })
      .catch((error: unknown) => console.warn(WITHOUT_SKY, error));
    return () => {
      gone = true;
      playerRef.current?.stop();
      playerRef.current = undefined;
    };
  }, []);

  return <canvas ref={canvasRef} className="scene" aria-hidden="true" />;
}

async function apply(player: ScenePlayer | undefined, { name, dark, paused }: SkySceneProps) {
  if (!player || !name) return;
  try {
    const { SCENES } = await import("../scenes/scenes");
    player.pause(paused);
    player.show(SCENES[name], dark);
  } catch (error) {
    console.warn(WITHOUT_SKY, error);
  }
}
