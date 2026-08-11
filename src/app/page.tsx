"use client";

import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Check,
  Clock3,
  Leaf,
  Sparkles,
  Target,
  UtensilsCrossed,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function HomePage() {
  const t = useTranslations("product");

  return (
    <div className="min-h-screen overflow-hidden bg-[#f6f6f0] text-[#19352c] selection:bg-[#d6f2a6]">
      <header className="relative z-20 mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link
          href="/"
          className="font-poppins flex items-center gap-2.5 text-xl font-semibold"
        >
          <span className="grid size-9 place-items-center rounded-lg bg-[#1e4b3a] text-[#d9f28a]">
            <Leaf className="size-5" />
          </span>
          Verdant
        </Link>
        <Link href="/kitchen">
          <Button
            variant="outline"
            className="rounded-lg border-[#1e4b3a]/20 bg-transparent text-[#1e4b3a] hover:bg-[#e7f3d2]"
          >
            {t("landing.openKitchen")}
            <ArrowRight />
          </Button>
        </Link>
      </header>
      <main>
        <section className="relative mx-auto grid max-w-7xl gap-10 px-5 pt-10 pb-18 sm:px-8 lg:grid-cols-[1fr_0.92fr] lg:items-center lg:pt-20">
          <div className="relative z-10">
            <p className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#4d7d55]">
              <Sparkles className="size-4 text-[#d86d3f]" />
              {t("landing.eyebrow")}
            </p>
            <h1 className="font-poppins max-w-3xl text-5xl leading-[1.05] font-semibold sm:text-6xl lg:text-7xl">
              {t("landing.title")}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#587066]">
              {t("landing.subtitle")}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/kitchen">
                <Button
                  size="lg"
                  className="h-12 rounded-lg bg-[#d86d3f] px-5 text-white hover:bg-[#c65c32]"
                >
                  <Sparkles />
                  {t("landing.primaryCta")}
                </Button>
              </Link>
              <div className="flex items-center gap-2 px-3 text-sm text-[#587066]">
                <Check className="size-4 text-[#397143]" />
                {t("landing.noSetup")}
              </div>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm text-[#587066]">
              <span className="flex items-center gap-2">
                <Clock3 className="size-4 text-[#d86d3f]" />
                {t("landing.benefitOne")}
              </span>
              <span className="flex items-center gap-2">
                <Target className="size-4 text-[#397143]" />
                {t("landing.benefitTwo")}
              </span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-xl pb-7 lg:pb-0">
            <div className="absolute -top-10 -right-10 size-40 rounded-full bg-[#d6f2a6]" />
            <div className="absolute -bottom-10 -left-10 size-36 rounded-full bg-[#f3c8a5]" />
            <div className="relative overflow-hidden border border-[#19352c]/10 bg-white p-4 shadow-[16px_16px_0_#d9e7c8] sm:p-5">
              <div className="overflow-hidden bg-[#dce8ce]">
                <Image
                  src="https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1100&q=85"
                  alt={t("recipe.imageAlt")}
                  width={1100}
                  height={860}
                  sizes="(max-width: 640px) 100vw, 512px"
                  className="h-[355px] w-full object-cover sm:h-[430px]"
                  priority
                />
              </div>
              <div className="absolute right-0 bottom-0 left-0 m-4 bg-white/95 p-4 backdrop-blur sm:m-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-[#4d7d55] uppercase">
                      {t("landing.previewLabel")}
                    </p>
                    <p className="font-poppins mt-1 text-lg font-semibold">
                      {t("recipe.title")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-poppins text-xl font-semibold text-[#d86d3f]">
                      418
                    </p>
                    <p className="text-xs text-[#668176]">kcal</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="border-y border-[#19352c]/10 bg-white">
          <div className="mx-auto grid max-w-7xl gap-px bg-[#19352c]/10 sm:grid-cols-3">
            <Feature
              icon={UtensilsCrossed}
              title={t("landing.featureOneTitle")}
              detail={t("landing.featureOneDetail")}
            />
            <Feature
              icon={Sparkles}
              title={t("landing.featureTwoTitle")}
              detail={t("landing.featureTwoDetail")}
            />
            <Feature
              icon={Target}
              title={t("landing.featureThreeTitle")}
              detail={t("landing.featureThreeDetail")}
            />
          </div>
        </section>
      </main>
    </div>
  );
}

function Feature({
  icon: Icon,
  title,
  detail,
}: {
  icon: typeof Leaf;
  title: string;
  detail: string;
}) {
  return (
    <div className="bg-[#f6f6f0] p-7 sm:p-9">
      <Icon className="mb-5 size-6 text-[#397143]" />
      <h2 className="font-poppins text-xl font-semibold">{title}</h2>
      <p className="mt-2 max-w-sm leading-relaxed text-[#587066]">{detail}</p>
    </div>
  );
}
