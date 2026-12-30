"use client";

import dynamic from "next/dynamic";

const ToyLiveHero = dynamic(() => import("./ToyLiveHero"), { ssr: false });

export default function ToyLiveHeroMount() {
  return <ToyLiveHero />;
}
