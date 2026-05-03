"use client";
import React from "react";

import Image from "next/image";
import { useTranslations } from "next-intl";

const HeroFeature = () => {
  const t = useTranslations("HeroFeature");

  const featureData = [
    {
      img: "/images/icons/icon-01.svg",
      title: t("freeShippingTitle"),
      description: t("freeShippingDesc"),
    },
    {
      img: "/images/icons/icon-02.svg",
      title: t("returnTitle"),
      description: t("returnDesc"),
    },
    {
      img: "/images/icons/icon-03.svg",
      title: t("securePaymentTitle"),
      description: t("securePaymentDesc"),
    },
    {
      img: "/images/icons/icon-04.svg",
      title: t("supportTitle"),
      description: t("supportDesc"),
    },
  ];

  return (
    <div className="max-w-[1060px] w-full mx-auto px-4 sm:px-8 xl:px-0">
      <div className="flex flex-wrap items-center gap-7.5 xl:gap-12.5 mt-10">
        {featureData.map((item, key) => (
          <div className="flex items-center gap-4" key={key}>
            <Image src={item.img} alt="icons" width={40} height={41} />

            <div>
              <h3 className="font-medium text-lg text-dark whitespace-nowrap">{item.title}</h3>
              <p className="text-sm whitespace-nowrap">{item.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HeroFeature;
