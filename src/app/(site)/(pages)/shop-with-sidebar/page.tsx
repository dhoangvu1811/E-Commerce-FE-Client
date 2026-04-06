import React, { Suspense } from "react";

import type { Metadata } from "next";

import ShopWithSidebar from "@/components/ShopWithSidebar";

export const metadata: Metadata = {
  title: "Shop Page | NextCommerce Nextjs E-commerce template",
  description: "This is Shop Page for NextCommerce Template",

  // other metadata
};

const ShopWithSidebarPage = () => {
  return (
    <main>
      <Suspense fallback={<div className='py-20 text-center'>Loading...</div>}>
        <ShopWithSidebar />
      </Suspense>
    </main>
  );
};

export default ShopWithSidebarPage;
