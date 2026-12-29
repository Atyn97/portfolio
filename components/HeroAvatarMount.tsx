"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

const VoxelHeroScene = dynamic(
  () => import("@/components/hero/VoxelHeroScene"),
  {
    ssr: false,
    loading: () => null,
  },
);

export default function HeroAvatarMount() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (!isDesktop) {
    return null;
  }

  return <VoxelHeroScene />;
}
